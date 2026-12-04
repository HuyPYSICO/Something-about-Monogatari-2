import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Film,
  FolderUp,
  Image as ImageIcon,
  Info,
  Link2,
  Lock,
  LogOut,
  Play,
  Plus,
  Search,
  Trash2,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  HEROINES,
  type HeroineName,
  type StoryArc,
} from '../data/monogatari-catalog';
import { formatDuration, hasEpisodeStream } from '../lib/watch-order';
import type { R2ConfigStatus } from '../lib/r2';
import { getUiText, type UiLanguage } from '../lib/i18n';

interface AdminStudioProps {
  arcs: StoryArc[];
  lang: UiLanguage;
  token: string | null;
  onTokenChange: (token: string | null) => void;
  onLangChange: (lang: UiLanguage) => void;
  onRefreshCatalog: () => void;
  onOpenEpisode: (episodeId: string) => void;
  onExitAdmin: () => void;
}

interface AdminStatusResponse {
  configuredViaEnv: boolean;
  setupRequired: boolean;
  r2Status: R2ConfigStatus;
}

type AdminTab = 'links' | 'images' | 'info';

const MULTIPART_CHUNK_SIZE = 5 * 1024 * 1024; // 5 MiB minimum part size for S3/R2

export function AdminStudio({
  arcs,
  lang,
  token,
  onTokenChange,
  onLangChange,
  onRefreshCatalog,
  onOpenEpisode,
  onExitAdmin,
}: AdminStudioProps) {
  const t = getUiText(lang);
  const a = t.admin;

  const [adminStatus, setAdminStatus] = useState<AdminStatusResponse | null>(null);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Left Sidebar filter & search
  const [arcFilter, setArcFilter] = useState<string>('all');
  const [epSearch, setEpSearch] = useState('');

  const allEpisodes = useMemo(
    () => arcs.flatMap((arc) => arc.episodes.map((ep) => ({ arc, ep }))),
    [arcs]
  );

  const filteredEpisodes = useMemo(() => {
    const q = epSearch.trim().toLowerCase();
    return allEpisodes.filter(({ arc, ep }) => {
      if (arcFilter !== 'all' && arc.id !== arcFilter) return false;
      if (q) {
        const hay = `${ep.code} ${ep.title} ${arc.title} ${ep.id}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEpisodes, arcFilter, epSearch]);

  const [selectedEpId, setSelectedEpId] = useState<string>(allEpisodes[0]?.ep.id ?? 'bake-01');
  const currentPair = useMemo(
    () => allEpisodes.find((p) => p.ep.id === selectedEpId) ?? allEpisodes[0],
    [allEpisodes, selectedEpId]
  );

  const [activeTab, setActiveTab] = useState<AdminTab>('links');
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Tab 1: R2 Video Links
  const [videoKey, setVideoKey] = useState('');
  const [hlsKey, setHlsKey] = useState('');
  const [subLang, setSubLang] = useState<'vi' | 'en' | 'ja'>('vi');
  const [subKey, setSubKey] = useState('');

  // Tab 2: Images & Cover
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [arcCoverImage, setArcCoverImage] = useState('');
  const [uploadingImgTarget, setUploadingImgTarget] = useState<'thumb' | 'cover' | null>(null);

  // Tab 3: Episode Info
  const [epCode, setEpCode] = useState('');
  const [epTitle, setEpTitle] = useState('');
  const [epJpTitle, setEpJpTitle] = useState('');
  const [epHeroine, setEpHeroine] = useState<HeroineName>('Hitagi Senjougahara');
  const [epNarrator, setEpNarrator] = useState('');
  const [epSynopsis, setEpSynopsis] = useState('');
  const [epDuration, setEpDuration] = useState(1440);
  const [epOpStart, setEpOpStart] = useState(0);
  const [epOpEnd, setEpOpEnd] = useState(90);
  const [epEdStart, setEpEdStart] = useState(1350);
  const [epEdEnd, setEpEdEnd] = useState(1440);

  const [showAddEpisode, setShowAddEpisode] = useState(false);
  const [addEpisodeBusy, setAddEpisodeBusy] = useState(false);
  const [addEpisodeError, setAddEpisodeError] = useState<string | null>(null);
  const [newEpisodeArcId, setNewEpisodeArcId] = useState('');
  const [newEpisodeNumber, setNewEpisodeNumber] = useState('');
  const [newEpisodeCode, setNewEpisodeCode] = useState('');
  const [newEpisodeTitle, setNewEpisodeTitle] = useState('');

  // R2 Multipart Upload Modal
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadPrefix, setUploadPrefix] = useState('monogatari/bakemonogatari/ep01');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStatusText, setUploadStatusText] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const fetchAdminStatus = () => {
    fetch('/api/admin/status')
      .then((res) => res.json())
      .then((data: AdminStatusResponse) => setAdminStatus(data))
      .catch(() => undefined);
  };

  useEffect(() => {
    fetchAdminStatus();
  }, []);

  useEffect(() => {
    if (!currentPair) return;
    const { ep, arc } = currentPair;
    const currentHlsKey = ep.r2HlsKey ?? '';
    setVideoKey(ep.r2VideoKey ?? '');
    setHlsKey(currentHlsKey);
    const matchingSub = ep.r2Subtitles.find((s) => s.lang === subLang);
    setSubKey(matchingSub?.r2Key ?? `monogatari/subs/${ep.id}.${subLang}.ass`);
    setUploadPrefix(
      currentHlsKey.startsWith('http')
        ? `monogatari/${arc.id}/${ep.id}`
        : currentHlsKey
          ? currentHlsKey.replace(/\/[^/]+$/, '')
          : `monogatari/${arc.id}/${ep.id}`
    );

    setThumbnailUrl(ep.thumbnailUrl || '');
    setArcCoverImage(arc.coverImage || '');

    setEpCode(ep.code);
    setEpTitle(ep.title);
    setEpJpTitle(ep.japaneseTitle);
    setEpHeroine(ep.heroine);
    setEpNarrator(ep.narrator);
    setEpSynopsis(ep.synopsis);
    setEpDuration(ep.durationSec);
    setEpOpStart(ep.opStartSec);
    setEpOpEnd(ep.opEndSec);
    setEpEdStart(ep.edStartSec);
    setEpEdEnd(ep.edEndSec);
    setSaveFeedback(null);
  }, [currentPair, subLang]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!passcode.trim()) {
      setAuthError(lang === 'en' ? 'Please enter your administrator passcode.' : 'Vui lòng nhập mật khẩu quản trị.');
      return;
    }
    if (adminStatus?.setupRequired) {
      if (passcode.trim().length < 6) {
        setAuthError(
          lang === 'en'
            ? 'Passcode must be at least 6 characters.'
            : 'Mật khẩu quản trị cần tối thiểu 6 ký tự.'
        );
        return;
      }
      if (passcode.trim() !== confirmPasscode.trim()) {
        setAuthError(lang === 'en' ? 'Passcodes do not match.' : 'Mật khẩu xác nhận không khớp.');
        return;
      }
    }

    setAuthLoading(true);
    try {
      const endpoint = adminStatus?.setupRequired ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcode.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || (lang === 'en' ? 'Authentication failed.' : 'Xác thực thất bại.'));
      }
      onTokenChange(json.token);
      setPasscode('');
      setConfirmPasscode('');
      fetchAdminStatus();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : lang === 'en' ? 'Authentication error.' : 'Lỗi xác thực.'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveEpisodeSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!token || !currentPair) return;
    setSaving(true);
    setSaveFeedback(null);
    try {
      const res = await fetch(`/api/admin/episodes/${encodeURIComponent(currentPair.ep.id)}/mapping`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          r2VideoKey: videoKey.trim(),
          r2HlsKey: hlsKey.trim(),
          subtitleLang: subLang,
          subtitleKey: subKey.trim(),
          thumbnailUrl: thumbnailUrl.trim(),
          arcCoverImage: arcCoverImage.trim(),
          code: epCode.trim(),
          title: epTitle.trim(),
          japaneseTitle: epJpTitle.trim(),
          heroine: epHeroine,
          narrator: epNarrator.trim(),
          synopsis: epSynopsis.trim(),
          durationSec: Number(epDuration),
          opStartSec: Number(epOpStart),
          opEndSec: Number(epOpEnd),
          edStartSec: Number(epEdStart),
          edEndSec: Number(epEdEnd),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || (lang === 'en' ? 'Could not save settings.' : 'Không thể lưu cấu hình.'));
      }
      setSaveFeedback({ ok: true, text: a.savedToast });
      onRefreshCatalog();
    } catch (err) {
      setSaveFeedback({
        ok: false,
        text: err instanceof Error ? err.message : lang === 'en' ? 'Save failed.' : 'Lỗi lưu cấu hình.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAddEpisode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setAddEpisodeBusy(true);
    setAddEpisodeError(null);
    try {
      const arc = arcs.find((entry) => entry.id === newEpisodeArcId);
      if (!arc) throw new Error(lang === 'en' ? 'Select a Story Arc.' : 'Hãy chọn Story Arc.');
      const episodeNumber = Number(newEpisodeNumber);
      const res = await fetch('/api/admin/episodes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          arcId: arc.id,
          episodeNumber: Number.isFinite(episodeNumber) ? episodeNumber : arc.episodes.length + 1,
          code: newEpisodeCode.trim(),
          title: newEpisodeTitle.trim(),
          japaneseTitle: '',
          heroine: arc.heroine,
          narrator: arc.narrator,
          synopsis: lang === 'en'
            ? 'Episode details have not been added yet.'
            : 'Chưa có mô tả cho tập này.',
          durationSec: 1440,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not add episode.');
      setShowAddEpisode(false);
      setNewEpisodeArcId('');
      setNewEpisodeNumber('');
      setNewEpisodeCode('');
      setNewEpisodeTitle('');
      setSelectedEpId(json.episode.id);
      onRefreshCatalog();
    } catch (err) {
      setAddEpisodeError(err instanceof Error ? err.message : 'Could not add episode.');
    } finally {
      setAddEpisodeBusy(false);
    }
  };

  const handleDeleteEpisode = async () => {
    if (!token || !currentPair) return;
    const confirmed = window.confirm(
      lang === 'en'
        ? `Delete episode "${currentPair.ep.title}"?`
        : `Xóa tập "${currentPair.ep.title}"?`
    );
    if (!confirmed) return;
    try {
      const res = await fetch(
        `/api/admin/episodes/${encodeURIComponent(currentPair.ep.id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Could not delete episode.');
      setSaveFeedback({
        ok: true,
        text: lang === 'en' ? 'Episode deleted.' : 'Đã xóa tập phim.',
      });
      onRefreshCatalog();
    } catch (err) {
      setSaveFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Could not delete episode.',
      });
    }
  };

  const handleLocalImageUpload = async (file: File, target: 'thumb' | 'cover') => {
    if (!token || !file) return;
    setUploadingImgTarget(target);
    setSaveFeedback(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file.'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/admin/upload-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          filename: file.name,
          mimeType: file.type,
          dataBase64: dataUrl,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || (lang === 'en' ? 'Image upload failed.' : 'Tải ảnh thất bại.'));
      }

      if (target === 'thumb') {
        setThumbnailUrl(json.src);
      } else {
        setArcCoverImage(json.src);
      }
      setSaveFeedback({
        ok: true,
        text:
          lang === 'en'
            ? `Uploaded image to ${json.src}. Click "${a.saveSettingsBtn}" to apply.`
            : `Đã tải ảnh lên ${json.src}. Nhấn "${a.saveSettingsBtn}" để áp dụng.`,
      });
    } catch (err) {
      setSaveFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Image upload error.',
      });
    } finally {
      setUploadingImgTarget(null);
    }
  };

  const uploadSinglePresigned = async (file: File, targetKey: string) => {
    const res = await fetch('/api/admin/r2/presign-put', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        key: targetKey,
        contentType: file.type || 'application/octet-stream',
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(
        json.error || (lang === 'en' ? 'Failed to sign Presigned PUT URL.' : 'Không thể ký Presigned PUT URL.')
      );
    }

    const putRes = await fetch(json.uploadUrl, {
      method: 'PUT',
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
      body: file,
    });
    if (!putRes.ok) {
      throw new Error(
        lang === 'en'
          ? `R2 upload failed (${putRes.status}) — check your Bucket CORS Policy.`
          : `Tải lên R2 thất bại (${putRes.status}) — kiểm tra CORS trên Bucket.`
      );
    }
  };

  const uploadMultipart = async (file: File, targetKey: string) => {
    const initRes = await fetch('/api/admin/r2/multipart/init', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        key: targetKey,
        contentType: file.type || 'video/mp4',
      }),
    });
    const initJson = await initRes.json();
    if (!initRes.ok) {
      throw new Error(
        initJson.error ||
          (lang === 'en' ? 'Failed to initialize Multipart Upload.' : 'Không thể khởi tạo Multipart Upload.')
      );
    }

    const { uploadId, key } = initJson as { uploadId: string; key: string };
    const totalParts = Math.ceil(file.size / MULTIPART_CHUNK_SIZE);
    const completedParts: Array<{ PartNumber: number; ETag: string }> = [];

    try {
      for (let partNumber = 1; partNumber <= totalParts; partNumber++) {
        const start = (partNumber - 1) * MULTIPART_CHUNK_SIZE;
        const end = Math.min(file.size, start + MULTIPART_CHUNK_SIZE);
        const chunk = file.slice(start, end);

        const signRes = await fetch('/api/admin/r2/multipart/sign-part', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ key, uploadId, partNumber }),
        });
        const signJson = await signRes.json();
        if (!signRes.ok) {
          throw new Error(signJson.error || 'Failed to sign upload part.');
        }

        const partPut = await fetch(signJson.uploadUrl, {
          method: 'PUT',
          body: chunk,
        });
        if (!partPut.ok) {
          throw new Error(`Failed uploading part ${partNumber}/${totalParts}.`);
        }

        const eTag = partPut.headers.get('ETag') || `"part-${partNumber}"`;
        completedParts.push({ PartNumber: partNumber, ETag: eTag });
        setUploadProgress(Math.round((partNumber / totalParts) * 100));
      }

      const completeRes = await fetch('/api/admin/r2/multipart/complete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key, uploadId, parts: completedParts }),
      });
      const completeJson = await completeRes.json();
      if (!completeRes.ok) {
        throw new Error(completeJson.error || 'Failed to complete Multipart Upload.');
      }
    } catch (err) {
      await fetch('/api/admin/r2/multipart/abort', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ key, uploadId }),
      }).catch(() => undefined);
      throw err;
    }
  };

  const handleUploadFiles = async () => {
    if (!token || selectedFiles.length === 0) return;
    setUploading(true);
    setUploadError(null);
    setUploadStatusText(null);
    setUploadProgress(0);

    try {
      const cleanPrefix = uploadPrefix.trim().replace(/^\/+|\/+$/g, '');
      let uploadedCount = 0;

      for (const file of selectedFiles) {
        const relativeName = file.webkitRelativePath
          ? file.webkitRelativePath.split('/').slice(1).join('/') || file.name
          : file.name;
        const targetKey = `${cleanPrefix}/${relativeName}`;

        setUploadStatusText(
          lang === 'en' ? `Uploading ${relativeName} to R2...` : `Đang tải ${relativeName} lên R2...`
        );
        if (file.size > MULTIPART_CHUNK_SIZE) {
          await uploadMultipart(file, targetKey);
        } else {
          await uploadSinglePresigned(file, targetKey);
          uploadedCount++;
          setUploadProgress(Math.round((uploadedCount / selectedFiles.length) * 100));
        }

        if (relativeName.endsWith('.m3u8')) setHlsKey(targetKey);
        if (relativeName.endsWith('.mp4')) setVideoKey(targetKey);
        if (relativeName.toLowerCase().endsWith('.ass')) {
          setSubKey(targetKey);
        }
      }

      setUploadStatusText(
        lang === 'en'
          ? `Uploaded ${selectedFiles.length} file(s) to R2.`
          : `Đã tải xong ${selectedFiles.length} tệp lên R2.`
      );
      setUploadProgress(100);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'R2 upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const LangToggle = (
    <div
      role="group"
      aria-label={t.langSwitch.label}
      className="inline-flex rounded-md overflow-hidden border border-[#F5F5F0]/20 bg-[#121212]"
    >
      <button
        type="button"
        onClick={() => onLangChange('vi')}
        className={`px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-all duration-200 ${
          lang === 'vi' ? 'bg-[#F5F5F0] text-[#0A0A0A]' : 'text-[#F5F5F0]/65 hover:text-[#F5F5F0]'
        }`}
      >
        VI
      </button>
      <button
        type="button"
        onClick={() => onLangChange('en')}
        className={`px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-all duration-200 ${
          lang === 'en' ? 'bg-[#F5F5F0] text-[#0A0A0A]' : 'text-[#F5F5F0]/65 hover:text-[#F5F5F0]'
        }`}
      >
        EN
      </button>
    </div>
  );

  // Auth Gate
  if (!token) {
    return (
      <main className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-xl border border-[#F5F5F0]/18 bg-[#121212] p-8 shadow-[0_18px_48px_rgba(0,0,0,0.65)]">
          <div className="flex items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2 font-mono text-xs text-[#E0A800]">
              <Lock className="w-4 h-4" />
              <span>{a.zoneTag}</span>
            </div>
            <div className="flex items-center gap-2">
              {LangToggle}
              <button
                type="button"
                aria-label="Close"
                onClick={onExitAdmin}
                className="p-1.5 rounded-md border border-[#F5F5F0]/20 text-[#F5F5F0]/65 hover:text-[#F5F5F0] hover:border-[#F5F5F0]/50 transition-all duration-200 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <h1 className="font-display text-3xl font-semibold text-[#F5F5F0] mb-2">
            {adminStatus?.setupRequired ? a.setupTitle : a.loginTitle}
          </h1>
          <p className="text-sm text-[#F5F5F0]/65 leading-relaxed mb-6">
            {adminStatus?.setupRequired ? a.setupDesc : a.loginDesc}
          </p>

          <form onSubmit={handleAuthSubmit} className="space-y-4">
            <div>
              <label htmlFor="admin-passcode" className="block text-xs font-mono text-[#F5F5F0]/75 mb-1.5">
                {a.passwordLabel}
              </label>
              <input
                id="admin-passcode"
                type="password"
                autoFocus
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder={a.passwordPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-sm text-[#F5F5F0] focus:outline-none focus:border-[#E0A800] transition-colors"
              />
            </div>

            {adminStatus?.setupRequired && (
              <div>
                <label htmlFor="admin-passcode-confirm" className="block text-xs font-mono text-[#F5F5F0]/75 mb-1.5">
                  {a.confirmLabel}
                </label>
                <input
                  id="admin-passcode-confirm"
                  type="password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  placeholder={a.confirmPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-sm text-[#F5F5F0] focus:outline-none focus:border-[#E0A800] transition-colors"
                />
              </div>
            )}

            {authError && (
              <p role="alert" className="text-xs text-[#D90429] font-medium">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3 rounded-md bg-[#D90429] text-[#F5F5F0] text-sm font-semibold hover:bg-[#b50322] hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(217,4,41,0.34)] active:translate-y-0 transition-all duration-200 cursor-pointer disabled:opacity-50"
            >
              {authLoading ? a.verifying : adminStatus?.setupRequired ? a.saveUnlockBtn : a.unlockBtn}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const effectiveThumbPreview = thumbnailUrl.trim() || arcCoverImage.trim() || currentPair?.arc.coverImage;
  const effectiveCoverPreview = arcCoverImage.trim() || currentPair?.arc.coverImage;

  return (
    <main className="mx-auto max-w-[1440px] px-4 sm:px-8 py-8 space-y-6">
      {/* Header matching Administrator Console */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#F5F5F0]/15 pb-5">
        <div>
          <p className="font-mono text-xs text-[#E0A800] tracking-wider mb-1.5">{a.studioTag}</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F5F0]">
            {a.studioTitle}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {LangToggle}
          <button
            type="button"
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#F5F5F0]/25 bg-[#121212] text-xs font-medium text-[#F5F5F0] hover:border-[#E0A800] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <UploadCloud className="w-3.5 h-3.5 text-[#E0A800]" />
            {a.uploadModalBtn}
          </button>
          <button
            type="button"
            onClick={() => {
              onTokenChange(null);
              onExitAdmin();
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#161616] border border-[#F5F5F0]/20 text-xs font-medium text-[#F5F5F0] hover:border-[#D90429] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {a.lockSession}
          </button>
        </div>
      </div>

      {/* 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Sidebar: Episode Picker */}
        <aside className="lg:col-span-4 rounded-lg border border-[#F5F5F0]/15 bg-[#111111] p-4 space-y-3">
          <div className="flex items-center gap-2 font-mono text-xs text-[#E0A800]">
            <Film className="w-3.5 h-3.5" />
            <span>{a.selectEpisodeLabel}</span>
          </div>

          <select
            aria-label={a.selectEpisodeLabel}
            value={arcFilter}
            onChange={(e) => setArcFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800] cursor-pointer"
          >
            <option value="all">{a.allArcsOption(allEpisodes.length)}</option>
            {arcs.map((arc) => (
              <option key={arc.id} value={arc.id}>
                {arc.title} ({arc.episodes.length})
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#F5F5F0]/45 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={epSearch}
              onChange={(e) => setEpSearch(e.target.value)}
              placeholder={a.searchEpPlaceholder}
              className="w-full pl-8 pr-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0] placeholder:text-[#F5F5F0]/40 focus:outline-none focus:border-[#E0A800]"
            />
          </div>

          <button
            type="button"
            onClick={() => {
              setShowAddEpisode((visible) => !visible);
              setAddEpisodeError(null);
              setNewEpisodeArcId(arcFilter !== 'all' ? arcFilter : arcs[0]?.id ?? '');
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#E0A800]/45 bg-[#1D1A12] text-xs font-semibold text-[#E0A800] hover:border-[#E0A800] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {lang === 'en' ? 'Add Episode' : 'Thêm tập'}
          </button>

          {showAddEpisode && (
            <form
              onSubmit={handleAddEpisode}
              className="rounded-lg border border-[#F5F5F0]/15 bg-[#0D0D0D] p-3 space-y-2.5"
            >
              <select
                value={newEpisodeArcId}
                onChange={(e) => setNewEpisodeArcId(e.target.value)}
                className="w-full px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0]"
                required
              >
                <option value="">
                  {lang === 'en' ? 'Select Story Arc' : 'Chọn Story Arc'}
                </option>
                {arcs.map((arc) => (
                  <option key={arc.id} value={arc.id}>
                    {arc.title}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min="1"
                  step="0.5"
                  value={newEpisodeNumber}
                  onChange={(e) => setNewEpisodeNumber(e.target.value)}
                  placeholder={lang === 'en' ? 'Number' : 'Số tập'}
                  className="col-span-1 px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0]"
                  required
                />
                <input
                  value={newEpisodeCode}
                  onChange={(e) => setNewEpisodeCode(e.target.value)}
                  placeholder={lang === 'en' ? 'Code' : 'Mã tập'}
                  className="col-span-2 px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0]"
                />
              </div>
              <input
                value={newEpisodeTitle}
                onChange={(e) => setNewEpisodeTitle(e.target.value)}
                placeholder={lang === 'en' ? 'Episode title' : 'Tên tập'}
                className="w-full px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0]"
                required
              />
              {addEpisodeError && (
                <p className="text-[11px] text-red-300">{addEpisodeError}</p>
              )}
              <button
                type="submit"
                disabled={addEpisodeBusy}
                className="w-full px-3 py-2 rounded-md bg-[#D90429] text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {addEpisodeBusy
                  ? lang === 'en'
                    ? 'Adding...'
                    : 'Đang thêm...'
                  : lang === 'en'
                    ? 'Create Episode'
                    : 'Tạo tập'}
              </button>
            </form>
          )}

          <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredEpisodes.map(({ arc, ep }) => {
              const active = ep.id === currentPair?.ep.id;
              const thumb = ep.thumbnailUrl || arc.coverImage;
              const hasStream = hasEpisodeStream(ep);
              return (
                <button
                  key={ep.id}
                  type="button"
                  onClick={() => setSelectedEpId(ep.id)}
                  className={`w-full text-left p-2 rounded-md border transition-all duration-200 cursor-pointer flex items-center gap-3 hover:-translate-y-0.5 ${
                    active
                      ? 'bg-[#2B0910] border-[#D90429] text-[#F5F5F0]'
                      : 'bg-[#0D0D0D] border-[#F5F5F0]/10 text-[#F5F5F0]/80 hover:border-[#F5F5F0]/30 hover:bg-[#151515]'
                  }`}
                >
                  <img
                    src={thumb}
                    alt={ep.title}
                    className="w-16 h-10 rounded object-cover shrink-0 border border-[#F5F5F0]/15 bg-black"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-[#E0A800] font-semibold">{ep.code}</span>
                      <span className="text-[#F5F5F0]/45 truncate">{arc.title}</span>
                    </div>
                    <div className="text-xs font-medium truncate mt-0.5">{ep.title}</div>
                    <div className={`text-[10px] mt-0.5 ${hasStream ? 'text-emerald-400/80' : 'text-[#E0A800]'}`}>
                      {hasStream
                        ? lang === 'en'
                          ? 'Video link configured'
                          : 'Đã có link video'
                        : lang === 'en'
                          ? 'Video link missing'
                          : 'Chưa có link video'}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Editor Panel */}
        {currentPair && (
          <section className="lg:col-span-8 rounded-lg border border-[#F5F5F0]/15 bg-[#111111] p-5 sm:p-6 space-y-6">
            {/* Selected Episode Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F5F5F0]/12 pb-5">
              <div>
                <div className="font-mono text-xs text-[#E0A800] mb-1">
                  {currentPair.arc.title} · {currentPair.ep.id}
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#F5F5F0]">
                  {epCode || currentPair.ep.code} — {epTitle || currentPair.ep.title}
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onOpenEpisode(currentPair.ep.id)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-[#F5F5F0]/25 bg-[#0A0A0A] text-xs font-medium text-[#F5F5F0] hover:border-[#F5F5F0] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  {a.openInPlayer}
                </button>
                <button
                  type="button"
                  onClick={handleDeleteEpisode}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-md border border-red-400/35 bg-red-950/30 text-xs font-medium text-red-200 hover:border-red-400 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {lang === 'en' ? 'Delete' : 'Xóa'}
                </button>
              </div>
            </div>

            {/* 3 Navigation Tabs */}
            <div className="grid grid-cols-3 rounded-lg overflow-hidden border border-[#F5F5F0]/15 bg-[#0A0A0A] divide-x divide-[#F5F5F0]/15">
              <button
                type="button"
                onClick={() => setActiveTab('links')}
                className={`flex items-center justify-center gap-2 py-3 px-3 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  activeTab === 'links'
                    ? 'bg-[#D90429] text-[#F5F5F0]'
                    : 'text-[#F5F5F0]/70 hover:text-[#F5F5F0] hover:bg-[#161616]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>{a.tabLinks}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('images')}
                className={`flex items-center justify-center gap-2 py-3 px-3 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  activeTab === 'images'
                    ? 'bg-[#D90429] text-[#F5F5F0]'
                    : 'text-[#F5F5F0]/70 hover:text-[#F5F5F0] hover:bg-[#161616]'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>{a.tabImages}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('info')}
                className={`flex items-center justify-center gap-2 py-3 px-3 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                  activeTab === 'info'
                    ? 'bg-[#D90429] text-[#F5F5F0]'
                    : 'text-[#F5F5F0]/70 hover:text-[#F5F5F0] hover:bg-[#161616]'
                }`}
              >
                <Info className="w-3.5 h-3.5" />
                <span>{a.tabInfo}</span>
              </button>
            </div>

            <form onSubmit={handleSaveEpisodeSettings} className="space-y-6">
              {/* TAB 1: R2 Video Links */}
              {activeTab === 'links' && (
                <div className="space-y-5">
                  <div>
                    <label htmlFor="r2-hls-key" className="block text-xs font-mono text-[#F5F5F0]/75 mb-1.5">
                      {a.hlsUrlLabel}
                    </label>
                    <input
                      id="r2-hls-key"
                      type="text"
                      value={hlsKey}
                      onChange={(e) => setHlsKey(e.target.value)}
                      placeholder="https://pub-xxx.r2.dev/monogatari/ep01/master.m3u8"
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                    />
                  </div>

                  <div>
                    <label htmlFor="r2-video-key" className="block text-xs font-mono text-[#F5F5F0]/75 mb-1.5">
                      {a.mp4UrlLabel}
                    </label>
                    <input
                      id="r2-video-key"
                      type="text"
                      value={videoKey}
                      onChange={(e) => setVideoKey(e.target.value)}
                      placeholder="https://pub-xxx.r2.dev/bakemonogatari/1.mp4"
                      className="w-full px-3.5 py-2.5 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                    />
                  </div>

                  <div className="border-t border-[#F5F5F0]/12 pt-4">
                    <div className="font-mono text-xs text-[#E0A800] mb-3">{a.subTrackHeading}</div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-4">
                        <label htmlFor="map-sub-lang" className="block text-xs font-mono text-[#F5F5F0]/65 mb-1.5">
                          {a.subLang}
                        </label>
                        <select
                          id="map-sub-lang"
                          value={subLang}
                          onChange={(e) => setSubLang(e.target.value as 'vi' | 'en' | 'ja')}
                          className="w-full px-3 py-2.5 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0] cursor-pointer"
                        >
                          <option value="vi">Tiếng Việt</option>
                          <option value="en">English</option>
                          <option value="ja">日本語</option>
                        </select>
                      </div>
                      <div className="sm:col-span-8">
                        <label htmlFor="map-sub-key" className="block text-xs font-mono text-[#F5F5F0]/65 mb-1.5">
                          {a.subKey}
                        </label>
                        <input
                          id="map-sub-key"
                          type="text"
                          value={subKey}
                          onChange={(e) => setSubKey(e.target.value)}
                          placeholder="https://pub-xxx.r2.dev/subs/ep01.vi.ass"
                          className="w-full px-3 py-2.5 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: Images & Cover (URL link OR local file upload — no project-src picker) */}
              {activeTab === 'images' && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {/* Episode Thumbnail Card */}
                    <div className="rounded-lg border border-[#F5F5F0]/15 bg-[#0D0D0D] p-4 space-y-3">
                      <div className="font-mono text-xs text-[#E0A800]">{a.epThumbTitle}</div>
                      <input
                        type="text"
                        value={thumbnailUrl}
                        onChange={(e) => setThumbnailUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                      />
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#F5F5F0]/25 bg-[#151515] text-[11px] font-medium text-[#F5F5F0] hover:border-[#E0A800] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#E0A800]" />
                          {uploadingImgTarget === 'thumb' ? '...' : a.pickFileBtn}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/avif"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleLocalImageUpload(file, 'thumb');
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      <div className="aspect-video rounded-md border border-[#F5F5F0]/12 bg-black overflow-hidden">
                        {effectiveThumbPreview && (
                          <img
                            src={effectiveThumbPreview}
                            alt={epTitle}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-[#F5F5F0]/55">{a.epThumbHint}</p>
                    </div>

                    {/* Story Arc Cover Card */}
                    <div className="rounded-lg border border-[#F5F5F0]/15 bg-[#0D0D0D] p-4 space-y-3">
                      <div className="font-mono text-xs text-[#E0A800]">
                        {a.arcCoverTitle(currentPair.arc.title)}
                      </div>
                      <input
                        type="text"
                        value={arcCoverImage}
                        onChange={(e) => setArcCoverImage(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                      />
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#F5F5F0]/25 bg-[#151515] text-[11px] font-medium text-[#F5F5F0] hover:border-[#E0A800] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-[#E0A800]" />
                          {uploadingImgTarget === 'cover' ? '...' : a.pickFileBtn}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/avif"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleLocalImageUpload(file, 'cover');
                            }}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      <div className="aspect-video rounded-md border border-[#F5F5F0]/12 bg-black overflow-hidden">
                        {effectiveCoverPreview && (
                          <img
                            src={effectiveCoverPreview}
                            alt={currentPair.arc.title}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-[#F5F5F0]/55">{a.arcCoverHint}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: Episode Info */}
              {activeTab === 'info' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-4">
                      <label htmlFor="ep-code" className="block text-xs font-mono text-[#F5F5F0]/65 mb-1.5">
                        {a.codeLabel}
                      </label>
                      <input
                        id="ep-code"
                        type="text"
                        value={epCode}
                        onChange={(e) => setEpCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                      />
                    </div>
                    <div className="sm:col-span-8">
                      <label htmlFor="ep-title" className="block text-xs font-mono text-[#F5F5F0]/65 mb-1.5">
                        {a.titleLabel}
                      </label>
                      <input
                        id="ep-title"
                        type="text"
                        value={epTitle}
                        onChange={(e) => setEpTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label htmlFor="ep-jp" className="block text-xs font-mono text-[#F5F5F0]/65 mb-1.5">
                        {a.jpTitleLabel}
                      </label>
                      <input
                        id="ep-jp"
                        type="text"
                        value={epJpTitle}
                        onChange={(e) => setEpJpTitle(e.target.value)}
                        className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ep-heroine" className="block text-xs font-mono text-[#F5F5F0]/65 mb-1.5">
                        {a.heroineLabel}
                      </label>
                      <select
                        id="ep-heroine"
                        value={epHeroine}
                        onChange={(e) => setEpHeroine(e.target.value as HeroineName)}
                        className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0] cursor-pointer focus:outline-none focus:border-[#E0A800]"
                      >
                        {HEROINES.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="ep-narrator" className="block text-xs font-mono text-[#F5F5F0]/65 mb-1.5">
                        {a.narratorLabel}
                      </label>
                      <input
                        id="ep-narrator"
                        type="text"
                        value={epNarrator}
                        onChange={(e) => setEpNarrator(e.target.value)}
                        className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="ep-synopsis" className="block text-xs font-mono text-[#F5F5F0]/65 mb-1.5">
                      {a.synopsisLabel}
                    </label>
                    <textarea
                      id="ep-synopsis"
                      rows={3}
                      value={epSynopsis}
                      onChange={(e) => setEpSynopsis(e.target.value)}
                      className="w-full px-3 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 text-xs text-[#F5F5F0] focus:outline-none focus:border-[#E0A800]"
                    />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div>
                      <label htmlFor="ep-dur" className="block text-[11px] font-mono text-[#F5F5F0]/65 mb-1">
                        {a.durationLabel} ({formatDuration(epDuration)})
                      </label>
                      <input
                        id="ep-dur"
                        type="number"
                        min={0}
                        value={epDuration}
                        onChange={(e) => setEpDuration(Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ep-op-s" className="block text-[11px] font-mono text-[#F5F5F0]/65 mb-1">
                        {a.opStartLabel} ({formatDuration(epOpStart)})
                      </label>
                      <input
                        id="ep-op-s"
                        type="number"
                        min={0}
                        value={epOpStart}
                        onChange={(e) => setEpOpStart(Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ep-op-e" className="block text-[11px] font-mono text-[#F5F5F0]/65 mb-1">
                        {a.opEndLabel} ({formatDuration(epOpEnd)})
                      </label>
                      <input
                        id="ep-op-e"
                        type="number"
                        min={0}
                        value={epOpEnd}
                        onChange={(e) => setEpOpEnd(Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ep-ed-s" className="block text-[11px] font-mono text-[#F5F5F0]/65 mb-1">
                        {a.edStartLabel} ({formatDuration(epEdStart)})
                      </label>
                      <input
                        id="ep-ed-s"
                        type="number"
                        min={0}
                        value={epEdStart}
                        onChange={(e) => setEpEdStart(Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0]"
                      />
                    </div>
                    <div>
                      <label htmlFor="ep-ed-e" className="block text-[11px] font-mono text-[#F5F5F0]/65 mb-1">
                        {a.edEndLabel} ({formatDuration(epEdEnd)})
                      </label>
                      <input
                        id="ep-ed-e"
                        type="number"
                        min={0}
                        value={epEdEnd}
                        onChange={(e) => setEpEdEnd(Number(e.target.value))}
                        className="w-full px-2.5 py-2 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {saveFeedback && (
                <div
                  className={`flex items-center gap-2 text-xs font-medium ${
                    saveFeedback.ok ? 'text-[#E0A800]' : 'text-[#D90429]'
                  }`}
                >
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{saveFeedback.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-md bg-[#F5F5F0] text-[#0A0A0A] text-sm font-semibold hover:bg-[#E0A800] hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(224,168,0,0.26)] active:translate-y-0 transition-all duration-200 cursor-pointer disabled:opacity-50"
              >
                {saving ? a.savingBtn : a.saveSettingsBtn}
              </button>
            </form>
          </section>
        )}
      </div>

      {/* R2 Multipart Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-xl rounded-xl border border-[#F5F5F0]/20 bg-[#121212] p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#F5F5F0]/12 pb-3">
              <div className="flex items-center gap-2 text-[#E0A800] font-mono text-xs">
                <UploadCloud className="w-4 h-4" />
                <span>{a.uploadTitle}</span>
              </div>
              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="text-[#F5F5F0]/65 hover:text-[#F5F5F0] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label htmlFor="r2-prefix" className="block text-xs font-mono text-[#F5F5F0]/70 mb-1.5">
                {a.prefixLabel}
              </label>
              <input
                id="r2-prefix"
                type="text"
                value={uploadPrefix}
                onChange={(e) => setUploadPrefix(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-md bg-[#0A0A0A] border border-[#F5F5F0]/20 font-mono text-xs text-[#F5F5F0]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col items-center justify-center p-4 rounded-lg border border-dashed border-[#F5F5F0]/25 bg-[#0A0A0A] hover:border-[#E0A800] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer text-center">
                <UploadCloud className="w-5 h-5 text-[#E0A800] mb-2" />
                <span className="text-xs font-medium text-[#F5F5F0]">{a.pickFiles}</span>
                <input
                  type="file"
                  multiple
                  accept=".mp4,.m3u8,.ts,.ass"
                  onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
                  className="sr-only"
                />
              </label>

              <label className="flex flex-col items-center justify-center p-4 rounded-lg border border-dashed border-[#F5F5F0]/25 bg-[#0A0A0A] hover:border-[#D90429] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer text-center">
                <FolderUp className="w-5 h-5 text-[#D90429] mb-2" />
                <span className="text-xs font-medium text-[#F5F5F0]">{a.pickFolder}</span>
                <input
                  type="file"
                  multiple
                  {...({ webkitdirectory: '', directory: '' } as Record<string, string>)}
                  onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
                  className="sr-only"
                />
              </label>
            </div>

            {selectedFiles.length > 0 && (
              <div className="rounded-md border border-[#F5F5F0]/12 bg-[#0A0A0A] p-3 max-h-36 overflow-y-auto space-y-1 font-mono text-xs">
                {selectedFiles.map((file, i) => (
                  <div key={`${file.name}-${i}`} className="flex items-center justify-between gap-2 text-[#F5F5F0]/80">
                    <span className="truncate">{file.webkitRelativePath || file.name}</span>
                    <span className="text-[#F5F5F0]/50 shrink-0">
                      {(file.size / (1024 * 1024)).toFixed(2)} MB
                    </span>
                  </div>
                ))}
              </div>
            )}

            {uploadProgress > 0 && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full overflow-hidden bg-[#222]">
                  <div className="h-full bg-[#E0A800] transition-all" style={{ width: `${uploadProgress}%` }} />
                </div>
                <div className="font-mono text-xs text-[#E0A800]">{uploadProgress}%</div>
              </div>
            )}

            {uploadStatusText && <p className="text-xs text-[#E0A800]">{uploadStatusText}</p>}
            {uploadError && (
              <p role="alert" className="text-xs text-[#D90429]">
                {uploadError}
              </p>
            )}

            <button
              type="button"
              disabled={uploading || selectedFiles.length === 0}
              onClick={handleUploadFiles}
              className="w-full py-3 rounded-md bg-[#D90429] text-[#F5F5F0] text-sm font-semibold hover:bg-[#b50322] hover:-translate-y-0.5 hover:shadow-[0_8px_22px_rgba(217,4,41,0.34)] transition-all duration-200 cursor-pointer disabled:opacity-45"
            >
              {uploading ? a.uploadingBtn : a.uploadBtn(selectedFiles.length)}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
