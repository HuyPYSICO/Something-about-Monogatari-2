import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { Episode, SubtitleTrack } from '../data/monogatari-catalog';

export interface R2ConfigStatus {
  configured: boolean;
  accountIdMasked: string | null;
  bucketName: string;
  publicDomain: string | null;
  streamMode: 'signed' | 'public';
}

export interface SignedSubtitleUrl {
  lang: 'vi' | 'en' | 'ja';
  label: string;
  format: 'ass';
  url: string;
  r2Key: string;
}

export interface EpisodeStreamPayload {
  episodeId: string;
  deliveryMode: 'r2-signed' | 'r2-public' | 'r2-direct-url' | 'demo-local';
  preferredTransport: 'hls' | 'mp4';
  hlsUrl: string;
  mp4Url: string;
  subtitles: SignedSubtitleUrl[];
  expiresAt: string | null;
  r2Bucket: string | null;
}

const SIGNED_GET_TTL_SECONDS = 4 * 60 * 60; // 4 hours
const SIGNED_PUT_TTL_SECONDS = 15 * 60; // 15 minutes

function getEnvConfig() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim() || '';
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim() || '';
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim() || '';
  const bucketName = process.env.R2_BUCKET_NAME?.trim() || 'monogatari-archive';
  const publicDomain =
    process.env.R2_PUBLIC_DOMAIN?.trim().replace(/^https?:\/\//, '').replace(/\/+$/, '') || '';
  const streamMode: 'signed' | 'public' =
    process.env.R2_STREAM_MODE?.trim().toLowerCase() === 'public' && publicDomain ? 'public' : 'signed';

  return {
    accountId,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicDomain,
    streamMode,
  };
}

export function isR2Configured(): boolean {
  const cfg = getEnvConfig();
  return Boolean(cfg.accountId && cfg.accessKeyId && cfg.secretAccessKey && cfg.bucketName);
}

export function getR2PublicStatus(): R2ConfigStatus {
  const cfg = getEnvConfig();
  const configured = isR2Configured();
  const masked =
    cfg.accountId.length > 6
      ? `${cfg.accountId.slice(0, 4)}••••${cfg.accountId.slice(-4)}`
      : cfg.accountId
        ? '••••••'
        : null;

  return {
    configured,
    accountIdMasked: masked,
    bucketName: cfg.bucketName,
    publicDomain: cfg.publicDomain || null,
    streamMode: cfg.streamMode,
  };
}

let cachedClient: S3Client | null = null;
let cachedAccountKey = '';

export function getR2Client(): S3Client {
  const cfg = getEnvConfig();
  if (!cfg.accountId || !cfg.accessKeyId || !cfg.secretAccessKey) {
    throw new Error('Cloudflare R2 credentials are not configured in environment variables.');
  }

  const fingerprint = `${cfg.accountId}:${cfg.accessKeyId}`;
  if (!cachedClient || cachedAccountKey !== fingerprint) {
    cachedClient = new S3Client({
      region: 'auto',
      endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
    cachedAccountKey = fingerprint;
  }
  return cachedClient;
}

export function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value.trim());
}

export function isAssSubtitleLocation(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;

  let subtitlePath: string;
  if (isHttpUrl(trimmed)) {
    try {
      subtitlePath = new URL(trimmed).pathname;
    } catch {
      return false;
    }
  } else {
    subtitlePath = trimmed.split(/[?#]/, 1)[0];
  }

  try {
    subtitlePath = decodeURIComponent(subtitlePath);
  } catch {
    return false;
  }
  return subtitlePath.toLowerCase().endsWith('.ass');
}

export function sanitizeMediaLocation(rawValue: string): string {
  const trimmed = rawValue.trim();
  if (!trimmed) return '';
  if (/[\x00-\x1f\x7f]/.test(trimmed)) {
    throw new Error('Media URL or key contains invalid control characters.');
  }
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    throw new Error('Unsupported URI scheme.');
  }

  if (isHttpUrl(trimmed)) {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Only HTTP(S) media URLs are supported.');
    }
    return parsed.toString();
  }

  // Local workspace asset path (e.g. /assets/covers/..., /src/assets/images/... or /uploads/...)
  if (
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/demo/')
  ) {
    if (trimmed.includes('..') || trimmed.includes('\\')) {
      throw new Error('Invalid local asset path.');
    }
    return trimmed;
  }

  return sanitizeR2Key(trimmed);
}

export function sanitizeR2Key(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (isHttpUrl(trimmed)) {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Invalid R2 HTTP URL.');
    }
    return parsed.toString();
  }

  const normalized = trimmed.replace(/^\/+/, '');
  if (
    !normalized ||
    normalized.includes('..') ||
    normalized.includes('\\') ||
    /[\x00-\x1f\x7f]/.test(normalized)
  ) {
    throw new Error('Invalid R2 object key.');
  }
  if (!/^[a-zA-Z0-9._\-\/%+ ]+$/.test(normalized)) {
    throw new Error('R2 object key contains unsupported characters.');
  }
  return normalized;
}

export async function createSignedGetUrl(key: string, expiresIn = SIGNED_GET_TTL_SECONDS): Promise<string> {
  if (isHttpUrl(key)) return key.trim();
  const safeKey = sanitizeR2Key(key);
  const cfg = getEnvConfig();
  const client = getR2Client();
  const command = new GetObjectCommand({
    Bucket: cfg.bucketName,
    Key: safeKey,
  });
  return getSignedUrl(client, command, { expiresIn });
}

export function buildPublicCdnUrl(key: string): string {
  if (isHttpUrl(key)) return key.trim();
  const safeKey = sanitizeR2Key(key);
  const cfg = getEnvConfig();
  if (!cfg.publicDomain) {
    throw new Error('R2_PUBLIC_DOMAIN is not configured.');
  }
  return `https://${cfg.publicDomain}/${safeKey}`;
}

export async function resolveEpisodeStream(
  episode: Episode,
  override?: { r2VideoKey?: string; r2HlsKey?: string; r2Subtitles?: SubtitleTrack[] }
): Promise<EpisodeStreamPayload> {
  const videoKey =
    override?.r2VideoKey !== undefined ? override.r2VideoKey : episode.r2VideoKey ?? '';
  const hlsKey = override?.r2HlsKey !== undefined ? override.r2HlsKey : episode.r2HlsKey ?? '';
  const subtitleTracks = override?.r2Subtitles?.length ? override.r2Subtitles : episode.r2Subtitles;

  if (!videoKey.trim() && !hlsKey.trim()) {
    throw new Error('No video source is configured for this episode. Add an MP4 or HLS link in Admin Studio.');
  }

  const hasDirectVideoUrl = Boolean(videoKey && isHttpUrl(videoKey));
  const hasDirectHlsUrl = Boolean(hlsKey && isHttpUrl(hlsKey));

  // If the admin pasted a direct public R2 URL (https://pub-xxx.r2.dev/...), serve it directly even without R2 S3 credentials
  if (!isR2Configured()) {
    if (hasDirectVideoUrl || hasDirectHlsUrl) {
      return {
        episodeId: episode.id,
        deliveryMode: 'r2-direct-url',
        preferredTransport: hasDirectHlsUrl ? 'hls' : 'mp4',
        hlsUrl: hasDirectHlsUrl ? hlsKey : '/demo/hls/master.m3u8',
        mp4Url: hasDirectVideoUrl ? videoKey : '/demo/sample.mp4',
        subtitles: subtitleTracks.map((sub) => ({
          lang: sub.lang,
          label: sub.label,
          format: sub.format,
          r2Key: sub.r2Key,
          url: isHttpUrl(sub.r2Key)
            ? sub.r2Key
            : `/api/demo-media/subtitles/${encodeURIComponent(episode.id)}/${sub.lang}`,
        })),
        expiresAt: null,
        r2Bucket: null,
      };
    }

    return {
      episodeId: episode.id,
      deliveryMode: 'demo-local',
      preferredTransport: 'hls',
      hlsUrl: '/demo/hls/master.m3u8',
      mp4Url: '/demo/sample.mp4',
      subtitles: subtitleTracks.map((sub) => ({
        lang: sub.lang,
        label: sub.label,
        format: sub.format,
        r2Key: sub.r2Key,
        url: `/api/demo-media/subtitles/${encodeURIComponent(episode.id)}/${sub.lang}`,
      })),
      expiresAt: null,
      r2Bucket: null,
    };
  }

  const cfg = getEnvConfig();

  if (cfg.streamMode === 'public' && cfg.publicDomain) {
    return {
      episodeId: episode.id,
      deliveryMode: 'r2-public',
      preferredTransport: hlsKey ? 'hls' : 'mp4',
      hlsUrl: hlsKey ? buildPublicCdnUrl(hlsKey) : '',
      mp4Url: videoKey ? buildPublicCdnUrl(videoKey) : '',
      subtitles: subtitleTracks.map((sub) => ({
        lang: sub.lang,
        label: sub.label,
        format: sub.format,
        r2Key: sub.r2Key,
        url: buildPublicCdnUrl(sub.r2Key),
      })),
      expiresAt: null,
      r2Bucket: cfg.bucketName,
    };
  }

  const [hlsUrl, mp4Url, ...subUrls] = await Promise.all([
    hlsKey ? createSignedGetUrl(hlsKey) : Promise.resolve(''),
    videoKey ? createSignedGetUrl(videoKey) : Promise.resolve(''),
    ...subtitleTracks.map((sub) => createSignedGetUrl(sub.r2Key)),
  ]);

  const expiresAt = new Date(Date.now() + SIGNED_GET_TTL_SECONDS * 1000).toISOString();

  return {
    episodeId: episode.id,
    deliveryMode: 'r2-signed',
    preferredTransport: hasDirectVideoUrl && !hasDirectHlsUrl ? 'mp4' : 'hls',
    hlsUrl,
    mp4Url,
    subtitles: subtitleTracks.map((sub, idx) => ({
      lang: sub.lang,
      label: sub.label,
      format: sub.format,
      r2Key: sub.r2Key,
      url: subUrls[idx],
    })),
    expiresAt,
    r2Bucket: cfg.bucketName,
  };
}

export async function createSignedPutUrl(key: string, contentType: string): Promise<string> {
  const safeKey = sanitizeR2Key(key);
  const cfg = getEnvConfig();
  const client = getR2Client();
  const command = new PutObjectCommand({
    Bucket: cfg.bucketName,
    Key: safeKey,
    ContentType: contentType || 'application/octet-stream',
  });
  return getSignedUrl(client, command, { expiresIn: SIGNED_PUT_TTL_SECONDS });
}

export async function initMultipartUpload(key: string, contentType: string): Promise<{ uploadId: string; key: string }> {
  const safeKey = sanitizeR2Key(key);
  const cfg = getEnvConfig();
  const client = getR2Client();
  const response = await client.send(
    new CreateMultipartUploadCommand({
      Bucket: cfg.bucketName,
      Key: safeKey,
      ContentType: contentType || 'application/octet-stream',
    })
  );
  if (!response.UploadId) {
    throw new Error('Failed to initialize R2 multipart upload.');
  }
  return { uploadId: response.UploadId, key: safeKey };
}

export async function signMultipartPart(
  key: string,
  uploadId: string,
  partNumber: number
): Promise<string> {
  const safeKey = sanitizeR2Key(key);
  const cfg = getEnvConfig();
  const client = getR2Client();
  const command = new UploadPartCommand({
    Bucket: cfg.bucketName,
    Key: safeKey,
    UploadId: uploadId,
    PartNumber: partNumber,
  });
  return getSignedUrl(client, command, { expiresIn: SIGNED_PUT_TTL_SECONDS });
}

export async function completeMultipartUpload(
  key: string,
  uploadId: string,
  parts: Array<{ PartNumber: number; ETag: string }>
): Promise<void> {
  const safeKey = sanitizeR2Key(key);
  const cfg = getEnvConfig();
  const client = getR2Client();
  const sorted = [...parts].sort((a, b) => a.PartNumber - b.PartNumber);
  await client.send(
    new CompleteMultipartUploadCommand({
      Bucket: cfg.bucketName,
      Key: safeKey,
      UploadId: uploadId,
      MultipartUpload: {
        Parts: sorted,
      },
    })
  );
}

export async function abortMultipartUpload(key: string, uploadId: string): Promise<void> {
  const safeKey = sanitizeR2Key(key);
  const cfg = getEnvConfig();
  const client = getR2Client();
  await client.send(
    new AbortMultipartUploadCommand({
      Bucket: cfg.bucketName,
      Key: safeKey,
      UploadId: uploadId,
    })
  );
}

export const RECOMMENDED_R2_CORS_POLICY = [
  {
    AllowedOrigins: ['http://localhost:3000', 'https://your-production-domain.com'],
    AllowedMethods: ['GET', 'HEAD', 'PUT'],
    AllowedHeaders: [
      'Range',
      'Content-Type',
      'Content-Length',
      'x-amz-date',
      'x-amz-content-sha256',
      'Authorization',
    ],
    ExposeHeaders: ['ETag', 'Accept-Ranges', 'Content-Range', 'Content-Length'],
    MaxAgeSeconds: 3600,
  },
];
