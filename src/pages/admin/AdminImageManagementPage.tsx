import React, { useState, useMemo } from 'react';
import {
  Image as ImageIcon,
  Upload,
  Link as LinkIcon,
  Search,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Monitor,
  Smartphone,
  Sliders,
  History,
  X,
  Edit3,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { getContextualFallbackImage } from '../../assets/images';
import {
  IMAGE_SECTIONS,
  ManagedImageEntry,
  validateExternalImageUrl,
  probeImageUrl,
  validateAndOptimizeImageFile,
  getImageAuditLogs,
} from '../../services/imageManagementService';

export const AdminImageManagementPage: React.FC = () => {
  const {
    managedImages,
    updateManagedImage,
    restoreManagedImage,
    resetManagedImage,
    currentUser,
    showToast,
  } = useApp();

  const [selectedSection, setSelectedSection] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingImage, setEditingImage] = useState<ManagedImageEntry | null>(null);
  const [editTab, setEditTab] = useState<'upload' | 'url' | 'metadata'>('upload');

  // Editor form states
  const [pendingUrl, setPendingUrl] = useState('');
  const [pendingSource, setPendingSource] = useState<'upload' | 'external_url' | 'default'>('external_url');
  const [pendingUploadDataUrl, setPendingUploadDataUrl] = useState<string | undefined>(undefined);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [altText, setAltText] = useState('');
  const [titleText, setTitleText] = useState('');
  const [objectPosition, setObjectPosition] = useState('center center');
  const [objectFit, setObjectFit] = useState<'cover' | 'contain'>('cover');
  const [brightness, setBrightness] = useState(1.0);
  const [overlayOpacity, setOverlayOpacity] = useState(0.55);
  const [editorError, setEditorError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmReplaceOpen, setConfirmReplaceOpen] = useState(false);

  // Hero quick controls
  const heroEntry = managedImages['hero.background'];
  const [heroPos, setHeroPos] = useState(heroEntry?.objectPosition || 'center 58%');
  const [heroBrightness, setHeroBrightness] = useState(heroEntry?.brightness ?? 1.0);
  const [heroOverlay, setHeroOverlay] = useState(heroEntry?.overlayOpacity ?? 0.55);
  const [auditRefreshTick, setAuditRefreshTick] = useState(0);

  const isAuthorizedAdmin =
    currentUser?.role === 'admin' &&
    (currentUser.email.toLowerCase() === 'admin@travelonbuddy.com' || currentUser.id === 'user-admin-1');

  const allImagesList = useMemo(() => Object.values(managedImages), [managedImages]);

  const filteredImages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allImagesList.filter((img) => {
      const matchesSection = selectedSection === 'All' || img.section === selectedSection;
      const matchesQuery =
        !q ||
        img.name.toLowerCase().includes(q) ||
        img.id.toLowerCase().includes(q) ||
        img.section.toLowerCase().includes(q) ||
        img.url.toLowerCase().includes(q) ||
        img.usagePaths.some((p) => p.toLowerCase().includes(q));
      return matchesSection && matchesQuery;
    });
  }, [allImagesList, selectedSection, searchQuery]);

  const auditLogs = useMemo(() => {
    void auditRefreshTick;
    return getImageAuditLogs();
  }, [auditRefreshTick]);

  const openEditor = (entry: ManagedImageEntry, initialTab: 'upload' | 'url' | 'metadata' = 'upload') => {
    setEditingImage(entry);
    setEditTab(initialTab);
    setPendingUrl(entry.url);
    setPendingSource(entry.sourceType);
    setPendingUploadDataUrl(undefined);
    setUploadProgress(0);
    setAltText(entry.altText);
    setTitleText(entry.title);
    setObjectPosition(entry.objectPosition || 'center center');
    setObjectFit(entry.objectFit || 'cover');
    setBrightness(entry.brightness ?? 1.0);
    setOverlayOpacity(entry.overlayOpacity ?? 0.55);
    setEditorError(null);
    setConfirmReplaceOpen(false);
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingImage) return;

    setEditorError(null);
    setIsProcessing(true);
    setUploadProgress(10);

    try {
      const optimized = await validateAndOptimizeImageFile(file, editingImage.isHero, (pct) => setUploadProgress(pct));
      setPendingUrl(optimized.dataUrl);
      setPendingUploadDataUrl(optimized.dataUrl);
      setPendingSource('upload');
      setUploadProgress(100);
      showToast(`Image optimized (${Math.round(optimized.sizeBytes / 1024)} KB, ${optimized.width}x${optimized.height})`);
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : 'Failed to process image file.');
      setUploadProgress(0);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleValidateExternalUrl = async () => {
    setEditorError(null);
    const check = validateExternalImageUrl(pendingUrl);
    if (!check.valid || !check.normalizedUrl) {
      setEditorError(check.error || 'Invalid URL.');
      return false;
    }

    setIsProcessing(true);
    const reachable = await probeImageUrl(check.normalizedUrl);
    setIsProcessing(false);

    if (!reachable) {
      setEditorError('Image URL could not be loaded. Please verify the link points to an accessible HTTPS image.');
      return false;
    }

    setPendingUrl(check.normalizedUrl);
    setPendingSource('external_url');
    setPendingUploadDataUrl(undefined);
    return true;
  };

  const handleSaveEditor = async () => {
    if (!editingImage || !isAuthorizedAdmin) return;
    setEditorError(null);

    const urlChanged = pendingUrl !== editingImage.url;
    if (urlChanged && pendingSource === 'external_url') {
      const ok = await handleValidateExternalUrl();
      if (!ok) return;
    }

    // Require explicit confirmation before replacing an existing image URL
    if (urlChanged && !confirmReplaceOpen) {
      setConfirmReplaceOpen(true);
      return;
    }

    setIsProcessing(true);
    const actionType =
      pendingSource === 'upload' && pendingUploadDataUrl
        ? 'UPLOAD'
        : urlChanged
        ? 'EXTERNAL_URL'
        : 'METADATA';

    const result = await updateManagedImage(
      editingImage.id,
      {
        url: pendingUrl,
        sourceType: pendingSource,
        altText: altText.trim().slice(0, 300),
        title: titleText.trim().slice(0, 200),
        objectPosition,
        objectFit,
        brightness,
        overlayOpacity,
      },
      actionType,
      pendingUploadDataUrl
    );
    setIsProcessing(false);

    if (result) {
      if (result.id === 'hero.background') {
        setHeroPos(result.objectPosition);
        setHeroBrightness(result.brightness);
        setHeroOverlay(result.overlayOpacity);
      }
      setAuditRefreshTick((t) => t + 1);
      showToast(`"${result.name}" updated across the website!`);
      setEditingImage(null);
      setConfirmReplaceOpen(false);
    } else {
      setEditorError('Authorization failed or unable to save image.');
    }
  };

  const handleHeroQuickSave = async () => {
    if (!heroEntry || !isAuthorizedAdmin) return;
    const updated = await updateManagedImage(
      'hero.background',
      {
        objectPosition: heroPos,
        brightness: heroBrightness,
        overlayOpacity: heroOverlay,
      },
      'METADATA'
    );
    if (updated) {
      setAuditRefreshTick((t) => t + 1);
      showToast('Hero visual appearance settings saved and synchronized!');
    }
  };

  const handleRestore = async (entry: ManagedImageEntry) => {
    if (!isAuthorizedAdmin) return;
    if (!window.confirm(`Restore previous image for "${entry.name}"?`)) return;
    const ok = await restoreManagedImage(entry.id);
    if (ok) {
      setAuditRefreshTick((t) => t + 1);
      showToast(`Restored previous image for "${entry.name}".`);
    } else {
      showToast('No previous image available to restore.');
    }
  };

  const handleRemoveOverride = async (entry: ManagedImageEntry) => {
    if (!isAuthorizedAdmin) return;
    if (!window.confirm(`Remove custom override for "${entry.name}" and revert to default website asset?`)) return;
    const ok = await resetManagedImage(entry.id);
    if (ok) {
      setAuditRefreshTick((t) => t + 1);
      showToast(`Reverted "${entry.name}" to default image.`);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-saffron block mb-1">
            Website Content → Image Management
          </span>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-river">
            Website Image Management System
          </h1>
          <p className="text-xs text-charcoal-light mt-1">
            Centralized control over every TravelOnBuddy image with live multi-page synchronization, optimization, and audit history.
          </p>
        </div>

        <div className="px-3.5 py-2 rounded-2xl bg-white border border-sand-border text-xs font-semibold text-river flex items-center gap-2 shrink-0">
          <ImageIcon className="w-4 h-4 text-saffron" />
          <span>{allImagesList.length} Managed Images</span>
        </div>
      </div>

      {/* DEDICATED HERO IMAGE MANAGEMENT */}
      {heroEntry && (
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-border shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-sand-border">
            <div>
              <h2 className="font-serif text-xl font-bold text-river flex items-center gap-2">
                <Sliders className="w-5 h-5 text-saffron" />
                <span>Hero Background Image Management</span>
              </h2>
              <p className="text-xs text-charcoal-muted mt-0.5">
                Live preview & controls for the main hero section (“Travel Together. Travel Safer.”).
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openEditor(heroEntry, 'upload')}
                className="px-4 py-2 rounded-xl bg-saffron text-white text-xs font-bold hover:bg-deep-orange flex items-center gap-1.5 transition"
              >
                <Upload className="w-3.5 h-3.5" /> Upload Hero
              </button>
              <button
                type="button"
                onClick={() => openEditor(heroEntry, 'url')}
                className="px-4 py-2 rounded-xl border border-sand-border bg-ivory text-river text-xs font-semibold hover:bg-sand flex items-center gap-1.5 transition"
              >
                <LinkIcon className="w-3.5 h-3.5" /> Hero Image URL
              </button>
              {heroEntry.previousUrl && (
                <button
                  type="button"
                  onClick={() => handleRestore(heroEntry)}
                  className="px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100 flex items-center gap-1.5 transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Restore
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Desktop & Mobile Live Previews */}
            <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4">
              {/* Desktop Preview */}
              <div className="sm:col-span-2 space-y-1.5">
                <span className="text-[11px] font-bold text-charcoal-muted uppercase flex items-center gap-1">
                  <Monitor className="w-3.5 h-3.5" /> Desktop Preview
                </span>
                <div className="relative w-full aspect-[16/9] min-h-[180px] rounded-2xl overflow-hidden border border-sand-border flex items-center justify-center text-center p-4">
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `url("${heroEntry.url}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: heroPos,
                      filter: `brightness(${heroBrightness})`,
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to bottom, rgba(0,0,0,${heroOverlay}), rgba(0,0,0,${heroOverlay * 0.7}), rgba(0,0,0,${Math.min(0.9, heroOverlay + 0.08)}))`,
                    }}
                  />
                  <div className="relative z-10 space-y-1.5">
                    <span className="text-[9px] px-2.5 py-0.5 rounded-full bg-black/45 text-white border border-white/25 inline-block">
                      Varanasi & Sacred India Companions
                    </span>
                    <div className="font-sans text-lg font-extrabold text-white drop-shadow">
                      Travel Together. Travel Safer.
                    </div>
                  </div>
                </div>
              </div>

              {/* Mobile Preview */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-charcoal-muted uppercase flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5" /> Mobile Preview
                </span>
                <div className="relative w-full aspect-[3/4] max-w-[180px] mx-auto rounded-2xl overflow-hidden border-2 border-river flex items-center justify-center text-center p-3">
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage: `url("${heroEntry.url}")`,
                      backgroundSize: 'cover',
                      backgroundPosition: heroPos,
                      filter: `brightness(${heroBrightness})`,
                    }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      background: `linear-gradient(to bottom, rgba(0,0,0,${heroOverlay}), rgba(0,0,0,${heroOverlay * 0.75}))`,
                    }}
                  />
                  <div className="relative z-10 font-sans text-xs font-extrabold text-white drop-shadow leading-tight">
                    Travel Together.
                    <br />
                    Travel Safer.
                  </div>
                </div>
              </div>
            </div>

            {/* Hero Tuning Sliders */}
            <div className="space-y-4 bg-ivory p-4 rounded-2xl border border-sand-border text-xs">
              <div className="space-y-1">
                <label className="font-bold text-river block">Background Position</label>
                <select
                  value={heroPos}
                  onChange={(e) => setHeroPos(e.target.value)}
                  className="w-full p-2 rounded-xl border border-sand-border bg-white"
                >
                  <option value="center 58%">Center Lower (Default 58%)</option>
                  <option value="center center">Center Center</option>
                  <option value="center top">Center Top</option>
                  <option value="center bottom">Center Bottom</option>
                  <option value="left center">Left Center</option>
                  <option value="right center">Right Center</option>
                </select>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-bold text-river">
                  <span>Image Brightness</span>
                  <span>{Math.round(heroBrightness * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={1.3}
                  step={0.05}
                  value={heroBrightness}
                  onChange={(e) => setHeroBrightness(Number(e.target.value))}
                  className="w-full accent-[#FF5F1F]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-bold text-river">
                  <span>Overlay Intensity</span>
                  <span>{Math.round(heroOverlay * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={0.85}
                  step={0.05}
                  value={heroOverlay}
                  onChange={(e) => setHeroOverlay(Number(e.target.value))}
                  className="w-full accent-[#FF5F1F]"
                />
              </div>

              <button
                type="button"
                onClick={handleHeroQuickSave}
                className="w-full py-2.5 rounded-xl bg-river text-white font-bold hover:bg-river-light transition"
              >
                Apply Hero Settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SEARCH & SECTION FILTERS */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-sand-border space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-charcoal-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by image name, section, URL, or route..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-sand-border text-xs focus:outline-none focus:border-saffron"
            />
          </div>
          <span className="text-xs text-charcoal-muted">
            Showing <strong>{filteredImages.length}</strong> of {allImagesList.length} images
          </span>
        </div>

        {/* Section Filter Pills */}
        <div className="flex flex-wrap gap-1.5">
          {(['All', ...IMAGE_SECTIONS] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => setSelectedSection(sec)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition ${
                selectedSection === sec
                  ? 'bg-saffron text-white shadow-2xs'
                  : 'bg-ivory border border-sand-border text-charcoal-light hover:bg-sand'
              }`}
            >
              {sec}
            </button>
          ))}
        </div>

        {/* IMAGE MANAGEMENT TABLE */}
        <div className="table-responsive-container rounded-2xl border border-sand-border">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-ivory border-b border-sand-border text-charcoal-muted uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Thumbnail</th>
                <th className="p-3.5">Image Name</th>
                <th className="p-3.5">Website Section</th>
                <th className="p-3.5">Current Image URL</th>
                <th className="p-3.5">Source</th>
                <th className="p-3.5">Last Updated</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-border/60">
              {filteredImages.map((entry) => (
                <tr key={entry.id} className="hover:bg-sand/20">
                  <td className="p-3.5">
                    <img
                      src={entry.url || entry.defaultUrl}
                      alt={entry.altText || entry.name}
                      onError={(e) => {
                        const imgEl = e.currentTarget;
                        if (imgEl.dataset.fallbackApplied) return;
                        imgEl.dataset.fallbackApplied = '1';
                        imgEl.src = getContextualFallbackImage({
                          city: entry.section.includes('Jaipur') ? 'Jaipur' : 'Varanasi',
                          subject: entry.name,
                          fallbackSrc: entry.defaultUrl,
                        });
                      }}
                      className="w-16 aspect-[4/3] rounded-lg object-cover shrink-0 border border-sand-border bg-sand"
                      loading="lazy"
                    />
                  </td>
                  <td className="p-3.5">
                    <span className="font-bold text-river block">{entry.name}</span>
                    <span className="text-[10px] font-mono text-charcoal-muted block">{entry.id}</span>
                    {entry.usagePaths.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        {entry.usagePaths.slice(0, 3).map((usagePath) => (
                          <span
                            key={usagePath}
                            className="px-1.5 py-0.5 rounded bg-sand/70 text-[10px] text-charcoal-light"
                          >
                            {usagePath}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-1 rounded-full bg-ivory border border-sand-border text-[11px] font-semibold text-river whitespace-nowrap">
                      {entry.section}
                    </span>
                  </td>
                  <td className="p-3.5 max-w-[220px]">
                    <span className="block truncate font-mono text-[11px] text-charcoal-light" title={entry.url}>
                      {entry.url.startsWith('data:') ? 'Embedded Optimized Upload (Base64)' : entry.url}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        entry.sourceType === 'upload'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : entry.sourceType === 'external_url'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-sand text-charcoal-muted'
                      }`}
                    >
                      {entry.sourceType === 'external_url' ? 'External URL' : entry.sourceType}
                    </span>
                  </td>
                  <td className="p-3.5 text-[11px] text-charcoal-muted">
                    <span className="block">{new Date(entry.updatedAt).toLocaleDateString()}</span>
                    <span className="text-[10px]">{entry.updatedBy}</span>
                  </td>
                  <td className="p-3.5 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditor(entry, 'upload')}
                        className="px-2.5 py-1.5 rounded-lg bg-saffron text-white font-semibold hover:bg-deep-orange inline-flex items-center gap-1 transition"
                        title="Change / Upload / Edit Image"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      {entry.previousUrl && (
                        <button
                          type="button"
                          onClick={() => handleRestore(entry)}
                          className="p-1.5 rounded-lg border border-amber-200 text-amber-800 hover:bg-amber-50 transition"
                          title="Restore Previous Image"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {entry.sourceType !== 'default' && (
                        <button
                          type="button"
                          onClick={() => handleRemoveOverride(entry)}
                          className="p-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition"
                          title="Revert to Default Image"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* IMAGE AUDIT LOGS */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-border space-y-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-saffron" />
          <h3 className="font-serif text-lg font-bold text-river">Image Change Audit Trail</h3>
        </div>
        {auditLogs.length === 0 ? (
          <div className="p-5 text-center text-xs text-charcoal-muted bg-ivory rounded-2xl border border-sand-border">
            No image changes recorded yet.
          </div>
        ) : (
          <div className="table-responsive-container rounded-2xl border border-sand-border">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-ivory border-b border-sand-border text-charcoal-muted uppercase text-[10px] font-bold">
                <tr>
                  <th className="p-3">Date & Time</th>
                  <th className="p-3">Admin</th>
                  <th className="p-3">Image ID</th>
                  <th className="p-3">Action</th>
                  <th className="p-3">Previous Reference</th>
                  <th className="p-3">New Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-border/60">
                {auditLogs.slice(0, 25).map((log) => (
                  <tr key={log.id}>
                    <td className="p-3 text-charcoal-muted whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                    <td className="p-3 font-semibold text-river">{log.adminId}</td>
                    <td className="p-3 font-mono">{log.imageId}</td>
                    <td className="p-3 font-bold text-saffron">{log.actionType}</td>
                    <td className="p-3 max-w-[160px] truncate font-mono text-[11px] text-charcoal-muted">
                      {log.previousUrl || '-'}
                    </td>
                    <td className="p-3 max-w-[160px] truncate font-mono text-[11px] text-river">
                      {log.newUrl}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* IMAGE EDITOR MODAL (OPTION A: UPLOAD + OPTION B: URL + METADATA) */}
      {editingImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90dvh] overflow-y-auto border border-sand-border shadow-2xl p-6 sm:p-8 space-y-5">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-sand-border">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-saffron block">
                  {editingImage.section}
                </span>
                <h3 className="font-serif text-xl font-bold text-river">{editingImage.name}</h3>
                <span className="text-[11px] text-charcoal-muted">
                  Used in: {editingImage.usagePaths.join(', ')}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setEditingImage(null)}
                className="p-2 rounded-xl hover:bg-sand transition"
              >
                <X className="w-4 h-4 text-charcoal-muted" />
              </button>
            </div>

            {editorError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{editorError}</span>
              </div>
            )}

            {/* Mode Tabs: Option A (Upload), Option B (External URL), Metadata */}
            <div className="flex gap-2 bg-ivory p-1 rounded-2xl border border-sand-border text-xs font-semibold">
              <button
                type="button"
                onClick={() => setEditTab('upload')}
                className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                  editTab === 'upload' ? 'bg-saffron text-white' : 'text-charcoal-light hover:text-river'
                }`}
              >
                <Upload className="w-3.5 h-3.5" /> Option A: Upload Image
              </button>
              <button
                type="button"
                onClick={() => setEditTab('url')}
                className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                  editTab === 'url' ? 'bg-saffron text-white' : 'text-charcoal-light hover:text-river'
                }`}
              >
                <LinkIcon className="w-3.5 h-3.5" /> Option B: Image URL
              </button>
              <button
                type="button"
                onClick={() => setEditTab('metadata')}
                className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-1.5 transition ${
                  editTab === 'metadata' ? 'bg-saffron text-white' : 'text-charcoal-light hover:text-river'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" /> Fit & Alt Text
              </button>
            </div>

            {/* Live Image Preview */}
            <div className="w-full min-w-0 rounded-2xl overflow-hidden border border-sand-border bg-sand/40 aspect-[16/9] flex items-center justify-center">
              <img
                src={pendingUrl || editingImage.defaultUrl}
                alt={altText || editingImage.name}
                onError={(e) => {
                  const imgEl = e.currentTarget;
                  if (imgEl.dataset.fallbackApplied) return;
                  imgEl.dataset.fallbackApplied = '1';
                  imgEl.src = getContextualFallbackImage({
                    city: editingImage.section.includes('Jaipur') ? 'Jaipur' : 'Varanasi',
                    subject: editingImage.name,
                    fallbackSrc: editingImage.defaultUrl,
                  });
                }}
                style={{ objectPosition, objectFit, filter: `brightness(${brightness})` }}
                className="w-full h-full"
              />
            </div>

            {/* Tab A: Upload */}
            {editTab === 'upload' && (
              <div className="space-y-3 text-xs">
                <label className="block border-2 border-dashed border-sand-border hover:border-saffron rounded-2xl p-6 text-center cursor-pointer transition bg-ivory">
                  <Upload className="w-6 h-6 text-saffron mx-auto mb-2" />
                  <span className="font-bold text-river block">
                    Click to select JPG, JPEG, PNG, WEBP, or AVIF (max 5 MB)
                  </span>
                  <span className="text-[11px] text-charcoal-muted">
                    Images are automatically optimized before saving
                  </span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.avif,image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                </label>

                {uploadProgress > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span>Optimization Progress</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-sand overflow-hidden">
                      <div className="h-full bg-saffron transition-all" style={{ width: `${uploadProgress}%` }} />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab B: External HTTPS URL */}
            {editTab === 'url' && (
              <div className="space-y-3 text-xs">
                <label className="font-bold text-river block">HTTPS Image URL</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={pendingUrl}
                    onChange={(e) => {
                      setPendingUrl(e.target.value);
                      setPendingSource('external_url');
                      setPendingUploadDataUrl(undefined);
                      setConfirmReplaceOpen(false);
                    }}
                    placeholder="https://images.unsplash.com/... or /images/..."
                    className="flex-1 p-2.5 rounded-xl border border-sand-border focus:outline-none focus:border-saffron font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleValidateExternalUrl}
                    disabled={isProcessing}
                    className="px-4 py-2 rounded-xl border border-sand-border bg-ivory font-semibold hover:bg-sand transition"
                  >
                    Verify URL
                  </button>
                </div>
              </div>
            )}

            {/* Tab C: Metadata & Fit */}
            {editTab === 'metadata' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-river block">Image Alt Text</label>
                  <input
                    type="text"
                    value={altText}
                    onChange={(e) => setAltText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-sand-border"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-river block">Image Title</label>
                  <input
                    type="text"
                    value={titleText}
                    onChange={(e) => setTitleText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-sand-border"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-river block">Image Position</label>
                  <select
                    value={objectPosition}
                    onChange={(e) => setObjectPosition(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-sand-border bg-white"
                  >
                    <option value="center center">Center Center</option>
                    <option value="center top">Center Top</option>
                    <option value="center 58%">Center Lower (58%)</option>
                    <option value="center bottom">Center Bottom</option>
                    <option value="left center">Left Center</option>
                    <option value="right center">Right Center</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-river block">Image Fit</label>
                  <select
                    value={objectFit}
                    onChange={(e) => setObjectFit(e.target.value as 'cover' | 'contain')}
                    className="w-full p-2.5 rounded-xl border border-sand-border bg-white"
                  >
                    <option value="cover">Cover (Fill Frame)</option>
                    <option value="contain">Contain (Full Image)</option>
                  </select>
                </div>
              </div>
            )}

            {/* Confirmation Banner before replacing image */}
            {confirmReplaceOpen && (
              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-saffron shrink-0" />
                <span>
                  Confirm replacing this image across <strong>{editingImage.usagePaths.join(', ')}</strong>? Click <strong>Confirm & Save</strong> below to apply.
                </span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-sand-border">
              <button
                type="button"
                onClick={() => setEditingImage(null)}
                className="px-4 py-2.5 rounded-xl border border-sand-border text-xs font-semibold hover:bg-sand transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={handleSaveEditor}
                className="px-5 py-2.5 rounded-xl bg-saffron text-white text-xs font-bold hover:bg-deep-orange transition shadow-sm disabled:opacity-60"
              >
                {isProcessing
                  ? 'Saving...'
                  : confirmReplaceOpen
                  ? 'Confirm & Save Image'
                  : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
