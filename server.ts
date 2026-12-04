import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import {
  HEROINES,
  INSTALLMENTS,
  SAGAS,
  STORY_ARCS,
  WATCH_ORDERS,
  type Episode,
  type HeroineName,
  type StoryArc,
  type WatchOrderId,
} from './src/data/monogatari-catalog';
import { hasEpisodeStream } from './src/lib/watch-order';
import {
  abortMultipartUpload,
  completeMultipartUpload,
  createSignedPutUrl,
  getR2PublicStatus,
  initMultipartUpload,
  isAssSubtitleLocation,
  isR2Configured,
  resolveEpisodeStream,
  sanitizeMediaLocation,
  sanitizeR2Key,
  signMultipartPart,
} from './src/lib/r2';
import {
  loadStore,
  saveStore,
  deletePersistedEpisode,
  upsertArcOverride,
  upsertEpisodeOverride,
  upsertCustomEpisode,
  upsertWatchProgress,
} from './src/lib/store';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SIGNING_KEY = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

// In-memory brute-force protection for admin login
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkLoginRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || rec.resetAt <= now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (rec.count >= 12) {
    return false;
  }
  rec.count += 1;
  return true;
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptHash(passcode: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function verifyEnvPasscode(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function issueAdminToken(): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ role: 'admin', exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SIGNING_KEY).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SIGNING_KEY).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdminAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({ error: 'Yêu cầu xác thực quản trị viên hợp lệ.' });
    return;
  }
  next();
}

function getMergedCatalog(store = loadStore()) {
  const deleted = new Set(store.deletedEpisodeIds ?? []);
  const arcs = STORY_ARCS.map((arc) => {
    const customEpisodes = Object.values(store.customEpisodes ?? {}).filter(
      (episode) => episode.arcId === arc.id
    );
    return {
      ...arc,
      episodes: [
        ...arc.episodes.filter((episode) => !deleted.has(episode.id)),
        ...customEpisodes.filter((episode) => !deleted.has(episode.id)),
      ],
    };
  });

  return { arcs, customEpisodes: store.customEpisodes ?? {}, deletedEpisodeIds: deleted };
}

function findMergedEpisode(
  episodeId: string,
  store = loadStore()
): { arc: StoryArc; episode: Episode } | null {
  const merged = getMergedCatalog(store);
  for (const arc of merged.arcs) {
    const episode = arc.episodes.find((entry) => entry.id === episodeId);
    if (episode) return { arc, episode };
  }
  return null;
}

function listWorkspaceImageAssets(): string[] {
  const results: string[] = [];
  const allowedExts = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif']);

  const scanDir = (dirPath: string, urlPrefix: string) => {
    if (!fs.existsSync(dirPath)) return;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (allowedExts.has(ext)) {
        results.push(`${urlPrefix}/${entry.name}`);
      }
    }
  };

  scanDir(path.resolve(process.cwd(), 'src/assets/images'), '/src/assets/images');
  scanDir(path.resolve(process.cwd(), 'public/uploads'), '/uploads');
  return results;
}

function buildDemoSubtitleContent(
  _episodeId: string,
  lang: 'vi' | 'en' | 'ja',
  title: string
): string {
  if (lang === 'vi') {
    return `[Script Info]
Title: ${title} - Something about Monogatari
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Liberation Sans,42,&H00F5F5F0,&H000000FF,&H000A0A0A,&H800A0A0A,-1,0,0,0,100,100,0,0,1,2.2,1,2,48,48,36,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:00.20,0:00:03.80,Default,Araragi,0,0,0,,{\\fad(150,150)}Đó là khoảnh khắc tôi nhận ra — cô ấy hoàn toàn không có trọng lượng.
Dialogue: 0,0:00:04.20,0:00:08.50,Default,Senjougahara,0,0,0,,{\\fad(120,120)}Đừng có nhìn chằm chằm như vậy, Araragi-kun. Cậu muốn tôi ghim miệng lại không?
Dialogue: 0,0:00:09.00,0:00:13.20,Default,Oshino,0,0,0,,{\\fad(120,120)}Con người chỉ có thể tự cứu lấy chính mình. Tôi chỉ giúp đỡ một phần thôi.
Dialogue: 0,0:00:13.80,0:00:18.50,Default,Araragi,0,0,0,,{\\fad(120,120)}Phụ đề .ASS đang được giải mã phần cứng qua JASSUB (libass).
Dialogue: 0,0:00:19.00,0:00:23.60,Default,System,0,0,0,,{\\fad(120,120)}Something about Monogatari — Luồng phát đã sẵn sàng.`;
  }

  const buildAss = (dialogues: string) => `[Script Info]
Title: ${title} - Something about Monogatari
ScriptType: v4.00+
PlayResX: 1280
PlayResY: 720
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Liberation Sans,42,&H00F5F5F0,&H000000FF,&H000A0A0A,&H800A0A0A,-1,0,0,0,100,100,0,0,1,2.2,1,2,48,48,36,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
${dialogues}`;
  const lines =
    lang === 'en'
      ? [
          ['0:00:00.50', '0:00:03.80', 'Araragi', 'That was the exact second I realized — she weighed nothing at all.'],
          ['0:00:04.50', '0:00:08.50', 'Senjougahara', 'Stop staring like that, Araragi-kun. Would you prefer a stapler in your mouth?'],
          ['0:00:09.00', '0:00:13.20', 'Oshino', 'People can only save themselves. Nobody else can save anyone.'],
          ['0:00:13.80', '0:00:18.50', 'System', 'Press Left or Right arrow keys to seek 5 seconds backward or forward.'],
          ['0:00:19.00', '0:00:23.60', 'System', 'Adaptive HLS & MP4 Range stream ready.'],
        ]
      : [
          ['0:00:00.50', '0:00:03.80', 'Araragi', 'その瞬間、俺は気づいてしまった——彼女には体重がなかったのだ。'],
          ['0:00:04.50', '0:00:08.50', 'Senjougahara', 'あんまりジロジロ見ないでくれるかしら、阿良々木くん。'],
          ['0:00:09.00', '0:00:13.20', 'Oshino', '人は一人で勝手に助かるだけ。誰かが誰かを助けることなんてできない。'],
          ['0:00:13.80', '0:00:18.50', 'System', '矢印キーで5秒の早送り・巻き戻しが可能です。'],
          ['0:00:19.00', '0:00:23.60', 'System', 'Something about Monogatari ストリーミングデモ。'],
        ];
  return buildAss(
    lines
      .map(([start, end, speaker, text]) => `Dialogue: 0,${start},${end},Default,${speaker},0,0,0,,${text}`)
      .join('\n')
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  const publicDir = path.resolve(process.cwd(), 'public');
  const uploadsDir = path.resolve(publicDir, 'uploads');

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, r2Configured: isR2Configured() });
  });

  // Catalog endpoint with persisted R2 key, image, and episode info overrides
  app.get('/api/catalog', (_req, res) => {
    const store = loadStore();
    const { arcs } = getMergedCatalog(store);
    const arcsWithOverrides = arcs.map((arc) => {
      const arcOv = store.arcOverrides?.[arc.id];
      return {
        ...arc,
        coverImage: arcOv?.coverImage || arc.coverImage,
        episodes: arc.episodes.map((ep) => {
          const ov = store.episodeOverrides[ep.id];
          if (!ov) return ep;
          return {
            ...ep,
            code: ov.code ?? ep.code,
            title: ov.title ?? ep.title,
            japaneseTitle: ov.japaneseTitle ?? ep.japaneseTitle,
            heroine: ov.heroine ?? ep.heroine,
            narrator: ov.narrator ?? ep.narrator,
            synopsis: ov.synopsis ?? ep.synopsis,
            durationSec: typeof ov.durationSec === 'number' ? ov.durationSec : ep.durationSec,
            opStartSec: typeof ov.opStartSec === 'number' ? ov.opStartSec : ep.opStartSec,
            opEndSec: typeof ov.opEndSec === 'number' ? ov.opEndSec : ep.opEndSec,
            edStartSec: typeof ov.edStartSec === 'number' ? ov.edStartSec : ep.edStartSec,
            edEndSec: typeof ov.edEndSec === 'number' ? ov.edEndSec : ep.edEndSec,
            thumbnailUrl: ov.thumbnailUrl !== undefined ? ov.thumbnailUrl : ep.thumbnailUrl,
            r2VideoKey: ov.r2VideoKey !== undefined ? ov.r2VideoKey : ep.r2VideoKey,
            r2HlsKey: ov.r2HlsKey !== undefined ? ov.r2HlsKey : ep.r2HlsKey,
            r2Subtitles: ov.r2Subtitles?.length ? ov.r2Subtitles : ep.r2Subtitles,
          };
        }),
      };
    });

    res.json({
      sagas: SAGAS,
      installments: INSTALLMENTS,
      watchOrders: WATCH_ORDERS,
      arcs: arcsWithOverrides,
      r2Status: getR2PublicStatus(),
    });
  });

  // Stream resolution endpoint (Cloudflare R2 Signed/Public/Direct URL or Local Demo Stream)
  app.get('/api/stream/:episodeId', async (req, res) => {
    const { episodeId } = req.params;
    const store = loadStore();
    const match = findMergedEpisode(episodeId, store);
    if (!match) {
      res.status(404).json({ error: 'Không tìm thấy tập phim yêu cầu.' });
      return;
    }

    const override = store.episodeOverrides[episodeId];
    if (
      !hasEpisodeStream({
        r2VideoKey: override?.r2VideoKey ?? match.episode.r2VideoKey,
        r2HlsKey: override?.r2HlsKey ?? match.episode.r2HlsKey,
      })
    ) {
      res.status(409).json({
        error: 'Tập này chưa có link video. Hãy thêm link MP4 hoặc HLS trong trang quản trị.',
      });
      return;
    }

    try {
      const payload = await resolveEpisodeStream(match.episode, override);
      res.json(payload);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Không thể khởi tạo luồng phát từ Cloudflare R2.';
      res.status(500).json({ error: message });
    }
  });

  // Demo subtitle endpoint (.ass)
  app.get('/api/demo-media/subtitles/:episodeId/:lang', (req, res) => {
    const { episodeId, lang } = req.params;
    const store = loadStore();
    const match = findMergedEpisode(episodeId, store);
    if (!match) {
      res.status(404).send('Episode not found');
      return;
    }
    if (lang !== 'vi' && lang !== 'en' && lang !== 'ja') {
      res.status(400).send('Unsupported subtitle language');
      return;
    }

    const ov = store.episodeOverrides[episodeId];
    const content = buildDemoSubtitleContent(
      episodeId,
      lang,
      ov?.title || match.episode.title
    );
    res.setHeader('Content-Type', 'text/x-ssa; charset=utf-8');
    res.send(content);
  });

  // Watch progress persistence endpoints
  app.get('/api/progress', (_req, res) => {
    const store = loadStore();
    res.json({ progress: store.progress });
  });

  app.post('/api/progress', (req, res) => {
    const { episodeId, positionSec, durationSec, completed, watchOrder } = req.body as {
      episodeId?: string;
      positionSec?: number;
      durationSec?: number;
      completed?: boolean;
      watchOrder?: WatchOrderId;
    };

    if (!episodeId || !findMergedEpisode(episodeId)) {
      res.status(400).json({ error: 'Mã tập phim không hợp lệ.' });
      return;
    }

    const safeOrder: WatchOrderId =
      watchOrder === 'broadcast' || watchOrder === 'chronological' ? watchOrder : 'light-novel';

    const progressMap = upsertWatchProgress({
      episodeId,
      positionSec: Math.max(0, Number(positionSec) || 0),
      durationSec: Math.max(0, Number(durationSec) || 0),
      completed: Boolean(completed),
      watchOrder: safeOrder,
      updatedAt: new Date().toISOString(),
    });

    res.json({ ok: true, progress: progressMap });
  });

  // Admin auth endpoints (Protected; not linked from public UI)
  app.get('/api/admin/status', (_req, res) => {
    const store = loadStore();
    const envSecretSet = Boolean(process.env.ADMIN_SECRET?.trim());
    const claimed = Boolean(store.adminCredentialHash);

    res.json({
      configuredViaEnv: envSecretSet,
      setupRequired: !envSecretSet && !claimed,
      r2Status: getR2PublicStatus(),
    });
  });

  app.post('/api/admin/setup', (req, res) => {
    const envSecret = process.env.ADMIN_SECRET?.trim();
    if (envSecret) {
      res.status(403).json({ error: 'Mật khẩu quản trị đã được cấu hình qua biến môi trường máy chủ.' });
      return;
    }
    const store = loadStore();
    if (store.adminCredentialHash) {
      res.status(409).json({ error: 'Tài khoản quản trị đã được thiết lập trước đó.' });
      return;
    }
    const { passcode } = req.body as { passcode?: string };
    if (!passcode || typeof passcode !== 'string' || passcode.trim().length < 6) {
      res.status(400).json({ error: 'Mật khẩu quản trị cần tối thiểu 6 ký tự.' });
      return;
    }

    store.adminCredentialHash = hashPasscode(passcode.trim());
    saveStore(store);

    res.json({ ok: true, token: issueAdminToken() });
  });

  app.post('/api/admin/login', (req, res) => {
    const clientIp = req.ip || 'local';
    if (!checkLoginRateLimit(clientIp)) {
      res.status(429).json({ error: 'Thử quá nhiều lần. Vui lòng đợi vài phút.' });
      return;
    }

    const { passcode } = req.body as { passcode?: string };
    if (!passcode || typeof passcode !== 'string') {
      res.status(400).json({ error: 'Vui lòng nhập mật khẩu quản trị.' });
      return;
    }

    const envSecret = process.env.ADMIN_SECRET?.trim();
    const store = loadStore();

    let valid = false;
    if (envSecret) {
      valid = verifyEnvPasscode(passcode.trim(), envSecret);
    } else if (store.adminCredentialHash) {
      valid = verifyScryptHash(passcode.trim(), store.adminCredentialHash);
    } else {
      res.status(400).json({ error: 'Chưa thiết lập mật khẩu quản trị lần đầu.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'Mật khẩu quản trị không chính xác.' });
      return;
    }

    res.json({ ok: true, token: issueAdminToken() });
  });

  // Protected Admin Workspace Image Scanner & Safe Image Uploader
  app.get('/api/admin/workspace-images', requireAdminAuth, (_req, res) => {
    res.json({ images: listWorkspaceImageAssets() });
  });

  app.post('/api/admin/upload-image', requireAdminAuth, (req, res) => {
    const { filename, mimeType, dataBase64 } = req.body as {
      filename?: string;
      mimeType?: string;
      dataBase64?: string;
    };

    const mimeExtMap: Record<string, string> = {
      'image/png': '.png',
      'image/jpeg': '.jpg',
      'image/jpg': '.jpg',
      'image/webp': '.webp',
      'image/avif': '.avif',
    };

    const safeExt = mimeType ? mimeExtMap[mimeType.toLowerCase()] : undefined;
    if (!safeExt || !dataBase64 || typeof dataBase64 !== 'string') {
      res.status(400).json({ error: 'Chỉ hỗ trợ tệp ảnh PNG, JPG, WEBP hoặc AVIF.' });
      return;
    }

    try {
      const cleanedBase64 = dataBase64.replace(/^data:[^;]+;base64,/, '');
      const buffer = Buffer.from(cleanedBase64, 'base64');
      if (buffer.length === 0 || buffer.length > 8 * 1024 * 1024) {
        res.status(400).json({ error: 'Dung lượng ảnh không hợp lệ (tối đa 8MB).' });
        return;
      }

      const rawBase = path.basename(filename || 'cover', path.extname(filename || '')).replace(/[^a-zA-Z0-9_-]/g, '_');
      const safeFilename = `${rawBase.slice(0, 40) || 'image'}_${Date.now()}${safeExt}`;
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      const targetPath = path.resolve(uploadsDir, safeFilename);
      if (!targetPath.startsWith(uploadsDir + path.sep)) {
        res.status(400).json({ error: 'Đường dẫn tệp không hợp lệ.' });
        return;
      }

      fs.writeFileSync(targetPath, buffer);
      res.json({ ok: true, src: `/uploads/${safeFilename}`, images: listWorkspaceImageAssets() });
    } catch {
      res.status(500).json({ error: 'Không thể lưu tệp ảnh lên máy chủ.' });
    }
  });

  // Protected Admin R2 Upload & Episode Mapping routes
  app.post('/api/admin/r2/presign-put', requireAdminAuth, async (req, res) => {
    const { key, contentType } = req.body as { key?: string; contentType?: string };
    if (!key) {
      res.status(400).json({ error: 'Thiếu đường dẫn object key trên R2.' });
      return;
    }
    try {
      const safeKey = sanitizeR2Key(key);
      if (!isR2Configured()) {
        res.status(400).json({
          error: 'Chưa cấu hình biến môi trường R2_ACCOUNT_ID / R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY trên máy chủ.',
        });
        return;
      }
      const uploadUrl = await createSignedPutUrl(safeKey, contentType || 'application/octet-stream');
      res.json({ uploadUrl, key: safeKey });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể tạo Presigned PUT URL.' });
    }
  });

  app.post('/api/admin/r2/multipart/init', requireAdminAuth, async (req, res) => {
    const { key, contentType } = req.body as { key?: string; contentType?: string };
    if (!key) {
      res.status(400).json({ error: 'Thiếu object key.' });
      return;
    }
    try {
      if (!isR2Configured()) {
        res.status(400).json({
          error: 'Chưa cấu hình biến môi trường Cloudflare R2 trên máy chủ.',
        });
        return;
      }
      const result = await initMultipartUpload(key, contentType || 'video/mp4');
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Khởi tạo Multipart Upload thất bại.' });
    }
  });

  app.post('/api/admin/r2/multipart/sign-part', requireAdminAuth, async (req, res) => {
    const { key, uploadId, partNumber } = req.body as {
      key?: string;
      uploadId?: string;
      partNumber?: number;
    };
    if (!key || !uploadId || !partNumber || partNumber < 1) {
      res.status(400).json({ error: 'Thiếu thông tin part upload hợp lệ.' });
      return;
    }
    try {
      const uploadUrl = await signMultipartPart(key, uploadId, Number(partNumber));
      res.json({ uploadUrl, partNumber: Number(partNumber) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Không thể ký part URL.' });
    }
  });

  app.post('/api/admin/r2/multipart/complete', requireAdminAuth, async (req, res) => {
    const { key, uploadId, parts } = req.body as {
      key?: string;
      uploadId?: string;
      parts?: Array<{ PartNumber: number; ETag: string }>;
    };
    if (!key || !uploadId || !Array.isArray(parts) || parts.length === 0) {
      res.status(400).json({ error: 'Danh sách parts hoàn tất không hợp lệ.' });
      return;
    }
    try {
      await completeMultipartUpload(key, uploadId, parts);
      res.json({ ok: true, key: sanitizeR2Key(key) });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Hoàn tất Multipart Upload thất bại.' });
    }
  });

  app.post('/api/admin/r2/multipart/abort', requireAdminAuth, async (req, res) => {
    const { key, uploadId } = req.body as { key?: string; uploadId?: string };
    if (!key || !uploadId) {
      res.status(400).json({ error: 'Thiếu key hoặc uploadId.' });
      return;
    }
    try {
      await abortMultipartUpload(key, uploadId);
      res.json({ ok: true });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Hủy Multipart Upload thất bại.' });
    }
  });

  // Add and remove episodes from the catalog.
  app.post('/api/admin/episodes', requireAdminAuth, (req, res) => {
    const body = req.body as {
      id?: string;
      arcId?: string;
      episodeNumber?: number;
      code?: string;
      title?: string;
      japaneseTitle?: string;
      heroine?: HeroineName;
      narrator?: string;
      synopsis?: string;
      durationSec?: number;
      r2VideoKey?: string;
      r2HlsKey?: string;
    };

    if (!body.arcId || !body.title?.trim()) {
      res.status(400).json({ error: 'Cần chọn Story Arc và nhập tên tập.' });
      return;
    }
    const arc = STORY_ARCS.find((entry) => entry.id === body.arcId);
    if (!arc) {
      res.status(404).json({ error: 'Không tìm thấy Story Arc.' });
      return;
    }
    const episodeNumber =
      typeof body.episodeNumber === 'number' && Number.isFinite(body.episodeNumber)
        ? body.episodeNumber
        : arc.episodes.length + 1;
    const slug =
      body.id?.trim() ||
      `custom-${arc.id}-${String(episodeNumber).replace('.', '-')}-${crypto
        .randomBytes(3)
        .toString('hex')}`;
    if (!/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(slug)) {
      res.status(400).json({ error: 'ID tập chỉ được dùng chữ, số, dấu gạch ngang hoặc gạch dưới.' });
      return;
    }
    if (findMergedEpisode(slug)) {
      res.status(409).json({ error: 'ID tập này đã tồn tại.' });
      return;
    }

    try {
      const r2VideoKey = body.r2VideoKey?.trim()
        ? sanitizeR2Key(body.r2VideoKey)
        : undefined;
      const r2HlsKey = body.r2HlsKey?.trim()
        ? sanitizeR2Key(body.r2HlsKey)
        : undefined;
      const episode: Episode = {
        id: slug,
        arcId: arc.id,
        installmentId: arc.installmentId,
        episodeNumber,
        code: body.code?.trim().slice(0, 24) || `${arc.id.toUpperCase()}·${episodeNumber}`,
        title: body.title.trim().slice(0, 140),
        japaneseTitle: body.japaneseTitle?.trim().slice(0, 140) || arc.japaneseTitle,
        durationSec:
          typeof body.durationSec === 'number' && Number.isFinite(body.durationSec)
            ? Math.max(0, Math.round(body.durationSec))
            : 1440,
        opStartSec: 0,
        opEndSec: 90,
        edStartSec: 1350,
        edEndSec: 1440,
        narrator: body.narrator?.trim().slice(0, 80) || arc.narrator,
        heroine:
          body.heroine && HEROINES.includes(body.heroine) ? body.heroine : arc.heroine,
        synopsis: body.synopsis?.trim().slice(0, 1000) || 'Chưa có mô tả cho tập này.',
        r2VideoKey,
        r2HlsKey,
        r2Subtitles: [],
      };
      upsertCustomEpisode(episode);
      res.status(201).json({ ok: true, episode });
    } catch (err) {
      res.status(400).json({
        error: err instanceof Error ? err.message : 'Không thể thêm tập phim.',
      });
    }
  });

  app.delete('/api/admin/episodes/:episodeId', requireAdminAuth, (req, res) => {
    const { episodeId } = req.params;
    if (!findMergedEpisode(episodeId)) {
      res.status(404).json({ error: 'Không tìm thấy tập phim.' });
      return;
    }
    deletePersistedEpisode(episodeId);
    res.json({ ok: true, episodeId });
  });

  // Update R2 links, images, and episode metadata
  app.post('/api/admin/episodes/:episodeId/mapping', requireAdminAuth, (req, res) => {
    const { episodeId } = req.params;
    const match = findMergedEpisode(episodeId);
    if (!match) {
      res.status(404).json({ error: 'Không tìm thấy tập phim.' });
      return;
    }

    const {
      r2VideoKey,
      r2HlsKey,
      subtitleLang,
      subtitleKey,
      thumbnailUrl,
      arcCoverImage,
      code,
      title,
      japaneseTitle,
      heroine,
      narrator,
      synopsis,
      durationSec,
      opStartSec,
      opEndSec,
      edStartSec,
      edEndSec,
    } = req.body as {
      r2VideoKey?: string;
      r2HlsKey?: string;
      subtitleLang?: 'vi' | 'en' | 'ja';
      subtitleKey?: string;
      thumbnailUrl?: string;
      arcCoverImage?: string;
      code?: string;
      title?: string;
      japaneseTitle?: string;
      heroine?: HeroineName;
      narrator?: string;
      synopsis?: string;
      durationSec?: number;
      opStartSec?: number;
      opEndSec?: number;
      edStartSec?: number;
      edEndSec?: number;
    };

    try {
      const store = loadStore();
      const currentSubs = store.episodeOverrides[episodeId]?.r2Subtitles || match.episode.r2Subtitles;
      let nextSubs = [...currentSubs];

      if (subtitleLang && subtitleKey !== undefined && subtitleKey.trim()) {
        const cleanSubKey = sanitizeR2Key(subtitleKey);
        if (!isAssSubtitleLocation(cleanSubKey)) {
          res.status(400).json({ error: 'Phụ đề phải dùng tệp .ass.' });
          return;
        }
        const labelMap = {
          vi: 'Tiếng Việt (ASS)',
          en: 'English (ASS)',
          ja: '日本語 (ASS)',
        };
        nextSubs = nextSubs.filter((s) => s.lang !== subtitleLang);
        nextSubs.push({
          lang: subtitleLang,
          label: labelMap[subtitleLang],
          format: 'ass',
          r2Key: cleanSubKey,
        });
      }

      const validHeroine =
        heroine && HEROINES.includes(heroine) ? heroine : undefined;

      const overrides = upsertEpisodeOverride(episodeId, {
        r2VideoKey: r2VideoKey !== undefined ? (r2VideoKey.trim() ? sanitizeR2Key(r2VideoKey) : '') : undefined,
        r2HlsKey: r2HlsKey !== undefined ? (r2HlsKey.trim() ? sanitizeR2Key(r2HlsKey) : '') : undefined,
        r2Subtitles: nextSubs,
        thumbnailUrl: thumbnailUrl !== undefined ? sanitizeMediaLocation(thumbnailUrl) : undefined,
        code: typeof code === 'string' && code.trim() ? code.trim().slice(0, 24) : undefined,
        title: typeof title === 'string' && title.trim() ? title.trim().slice(0, 140) : undefined,
        japaneseTitle:
          typeof japaneseTitle === 'string' && japaneseTitle.trim()
            ? japaneseTitle.trim().slice(0, 140)
            : undefined,
        heroine: validHeroine,
        narrator: typeof narrator === 'string' && narrator.trim() ? narrator.trim().slice(0, 80) : undefined,
        synopsis: typeof synopsis === 'string' && synopsis.trim() ? synopsis.trim().slice(0, 1000) : undefined,
        durationSec:
          typeof durationSec === 'number' && Number.isFinite(durationSec) && durationSec >= 0
            ? Math.round(durationSec)
            : undefined,
        opStartSec:
          typeof opStartSec === 'number' && Number.isFinite(opStartSec) && opStartSec >= 0
            ? Math.round(opStartSec)
            : undefined,
        opEndSec:
          typeof opEndSec === 'number' && Number.isFinite(opEndSec) && opEndSec >= 0
            ? Math.round(opEndSec)
            : undefined,
        edStartSec:
          typeof edStartSec === 'number' && Number.isFinite(edStartSec) && edStartSec >= 0
            ? Math.round(edStartSec)
            : undefined,
        edEndSec:
          typeof edEndSec === 'number' && Number.isFinite(edEndSec) && edEndSec >= 0
            ? Math.round(edEndSec)
            : undefined,
      });

      if (arcCoverImage !== undefined && arcCoverImage.trim()) {
        const cleanCover = sanitizeMediaLocation(arcCoverImage);
        upsertArcOverride(match.arc.id, { coverImage: cleanCover });
      }

      res.json({ ok: true, override: overrides[episodeId] });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Cập nhật tập phim thất bại.' });
    }
  });

  // Serve public/demo and public/uploads assets cleanly
  app.use('/uploads', express.static(uploadsDir));
  app.use(
    '/demo',
    express.static(path.resolve(publicDir, 'demo'), {
      acceptRanges: true,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.m3u8')) {
          res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
        } else if (filePath.endsWith('.ts')) {
          res.setHeader('Content-Type', 'video/mp2t');
        } else if (filePath.endsWith('.mp4')) {
          res.setHeader('Content-Type', 'video/mp4');
        }
      },
    })
  );

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Something about Monogatari server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
