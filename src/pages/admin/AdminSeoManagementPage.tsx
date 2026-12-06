import React, { useState, useMemo } from 'react';
import {
  Globe,
  Search,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Save,
  ExternalLink,
  RefreshCw,
  FileText,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  SeoPageConfig,
  SeoGlobalSettings,
  loadSeoStateSync,
  saveSeoPageConfig,
  saveSeoGlobalSettings,
  runSeoAudit,
} from '../../services/seoService';

export const AdminSeoManagementPage: React.FC = () => {
  const { currentUser, showToast } = useApp();
  const initialState = useMemo(() => loadSeoStateSync(), []);
  const [pages, setPages] = useState<Record<string, SeoPageConfig>>(initialState.pages);
  const [settings, setSettings] = useState<SeoGlobalSettings>(initialState.settings);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPageId, setSelectedPageId] = useState<string>('core.home');
  const [saving, setSaving] = useState(false);

  const isAuthorizedAdmin =
    currentUser?.role === 'admin' &&
    (currentUser.email.toLowerCase() === 'admin@travelonbuddy.com' || currentUser.id === 'user-admin-1');

  const audit = useMemo(() => runSeoAudit(pages), [pages]);

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return Object.values(pages).filter(
      (p) =>
        !q ||
        p.routePath.toLowerCase().includes(q) ||
        p.titleEn.toLowerCase().includes(q) ||
        p.focusKeyword.toLowerCase().includes(q)
    );
  }, [pages, searchQuery]);

  const activePage = pages[selectedPageId] || Object.values(pages)[0];

  const handleFieldChange = <K extends keyof SeoPageConfig>(key: K, value: SeoPageConfig[K]) => {
    if (!activePage) return;
    setPages((prev) => ({
      ...prev,
      [activePage.id]: {
        ...prev[activePage.id],
        [key]: value,
      },
    }));
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePage || !isAuthorizedAdmin) {
      showToast('Access denied: Administrator privileges required.');
      return;
    }

    try {
      const parsed = new URL(activePage.canonicalUrl);
      if (parsed.protocol !== 'https:') {
        showToast('Canonical URL must use HTTPS.');
        return;
      }
    } catch {
      showToast('Please enter a valid HTTPS canonical URL.');
      return;
    }

    setSaving(true);
    const saved = await saveSeoPageConfig(activePage, currentUser.email);
    setPages((prev) => ({ ...prev, [saved.id]: saved }));
    setSaving(false);
    showToast(`SEO metadata saved for ${saved.routePath}`);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthorizedAdmin) return;
    setSaving(true);
    const saved = await saveSeoGlobalSettings(settings, currentUser.email);
    setSettings(saved);
    setSaving(false);
    showToast('Search Console, GA4, and Canonical Base URL settings saved.');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-saffron block mb-1">
            Technical & On-Page SEO
          </span>
          <h1 className="font-serif text-2xl lg:text-3xl font-bold text-river">
            Website SEO Management
          </h1>
          <p className="text-xs text-charcoal-light mt-1">
            Manage page titles, meta descriptions, Hindi/English SEO, Open Graph, canonicals, schema, and Google Search Console.
          </p>
        </div>

        <a
          href="/sitemap.xml"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-xl bg-white border border-sand-border text-xs font-semibold text-river hover:bg-sand inline-flex items-center gap-1.5 shrink-0"
        >
          <FileText className="w-3.5 h-3.5 text-saffron" />
          <span>View sitemap.xml</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* SEO OVERVIEW DASHBOARD */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3.5 text-xs">
        <div className="bg-white p-4 rounded-2xl border border-sand-border space-y-1">
          <span className="text-[10px] font-bold uppercase text-charcoal-muted">Indexable Pages</span>
          <p className="font-serif text-2xl font-bold text-river">{audit.totalIndexable}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-sand-border space-y-1">
          <span className="text-[10px] font-bold uppercase text-charcoal-muted">Missing Metadata</span>
          <p className="font-serif text-2xl font-bold text-river">{audit.missingMetadataCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-sand-border space-y-1">
          <span className="text-[10px] font-bold uppercase text-charcoal-muted">SEO Warnings</span>
          <p className="font-serif text-2xl font-bold text-deep-orange">{audit.warningCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-sand-border space-y-1">
          <span className="text-[10px] font-bold uppercase text-charcoal-muted">Duplicates</span>
          <p className="font-serif text-2xl font-bold text-river">{audit.duplicateMetadataCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-sand-border space-y-1">
          <span className="text-[10px] font-bold uppercase text-charcoal-muted">Sitemap Status</span>
          <p className="font-serif text-lg font-bold text-emerald-700 flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" /> Active
          </p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-sand-border space-y-1">
          <span className="text-[10px] font-bold uppercase text-charcoal-muted">Last Audit</span>
          <p className="font-semibold text-river text-[11px] mt-1">
            {new Date(settings.lastAuditAt).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* PAGE SEO EDITOR + GOOGLE SERP PREVIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Page Selector */}
        <div className="bg-white rounded-3xl p-5 border border-sand-border space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-charcoal-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter routes or keywords..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-sand-border text-xs focus:outline-none focus:border-saffron"
            />
          </div>

          <div className="max-h-[480px] overflow-y-auto space-y-1.5 pr-1">
            {filteredPages.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPageId(p.id)}
                className={`w-full text-left p-3 rounded-xl border text-xs transition ${
                  activePage?.id === p.id
                    ? 'bg-pale-orange border-saffron text-river font-semibold'
                    : 'bg-ivory border-sand-border/60 text-charcoal-light hover:bg-sand/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] truncate">{p.routePath}</span>
                  <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-white border border-sand-border">
                    {p.pageType}
                  </span>
                </div>
                <span className="block truncate text-[11px] text-charcoal-muted mt-0.5">{p.titleEn}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Editor Form & SERP Preview */}
        {activePage && (
          <form
            onSubmit={handleSavePage}
            className="lg:col-span-2 bg-white rounded-3xl p-6 sm:p-8 border border-sand-border space-y-5 text-xs"
          >
            {/* Google SERP Preview */}
            <div className="p-4 sm:p-5 rounded-2xl bg-[#FAFAF8] border border-sand-border space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-saffron flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Google Search Result Preview
              </span>
              <div className="text-[11px] text-[#1D1D1F] font-mono truncate">{activePage.canonicalUrl}</div>
              <div className="text-base sm:text-lg font-medium text-[#1a0dab] leading-snug">
                {activePage.titleEn || 'Missing Title'}
              </div>
              <p className="text-xs text-[#4d5156] line-clamp-2 leading-relaxed">
                {activePage.descriptionEn || 'Missing meta description.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="font-bold text-river block">
                  SEO Title (English) <span className="text-charcoal-muted font-normal">({activePage.titleEn.length}/65)</span>
                </label>
                <input
                  type="text"
                  value={activePage.titleEn}
                  onChange={(e) => handleFieldChange('titleEn', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-river block">SEO Title (Hindi)</label>
                <input
                  type="text"
                  value={activePage.titleHi}
                  onChange={(e) => handleFieldChange('titleHi', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border"
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-river block">
                  Meta Description (English) <span className="text-charcoal-muted font-normal">({activePage.descriptionEn.length}/160)</span>
                </label>
                <textarea
                  rows={2}
                  value={activePage.descriptionEn}
                  onChange={(e) => handleFieldChange('descriptionEn', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border"
                  required
                />
              </div>

              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-river block">Meta Description (Hindi)</label>
                <textarea
                  rows={2}
                  value={activePage.descriptionHi}
                  onChange={(e) => handleFieldChange('descriptionHi', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-river block">Focus Keyword</label>
                <input
                  type="text"
                  value={activePage.focusKeyword}
                  onChange={(e) => handleFieldChange('focusKeyword', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-river block">Secondary Keywords</label>
                <input
                  type="text"
                  value={activePage.secondaryKeywords}
                  onChange={(e) => handleFieldChange('secondaryKeywords', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-river block">Canonical URL</label>
                <input
                  type="url"
                  value={activePage.canonicalUrl}
                  onChange={(e) => handleFieldChange('canonicalUrl', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-river block">URL Slug</label>
                <input
                  type="text"
                  value={activePage.slug}
                  onChange={(e) => handleFieldChange('slug', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-river block">Open Graph Title</label>
                <input
                  type="text"
                  value={activePage.ogTitle}
                  onChange={(e) => handleFieldChange('ogTitle', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-river block">Social Sharing Image (OG Image)</label>
                <input
                  type="url"
                  value={activePage.ogImage}
                  onChange={(e) => handleFieldChange('ogImage', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-river block">Primary Image Alt Text</label>
                <input
                  type="text"
                  value={activePage.imageAlt}
                  onChange={(e) => handleFieldChange('imageAlt', e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-sand-border"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-river block">Robots Indexing</label>
                  <select
                    value={activePage.robotsDirective}
                    onChange={(e) =>
                      handleFieldChange('robotsDirective', e.target.value as SeoPageConfig['robotsDirective'])
                    }
                    className="w-full p-2.5 rounded-xl border border-sand-border bg-white"
                  >
                    <option value="index,follow">index,follow</option>
                    <option value="noindex,follow">noindex,follow</option>
                    <option value="noindex,nofollow">noindex,nofollow</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-river block">JSON-LD Schema</label>
                  <select
                    value={activePage.schemaType}
                    onChange={(e) => handleFieldChange('schemaType', e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-sand-border bg-white"
                  >
                    <option value="WebPage">WebPage</option>
                    <option value="WebSite">WebSite</option>
                    <option value="TouristAttraction">TouristAttraction</option>
                    <option value="Article">Article</option>
                    <option value="Service">Service</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={!isAuthorizedAdmin || saving}
                className="px-6 py-2.5 rounded-xl bg-saffron text-white font-bold hover:bg-deep-orange flex items-center gap-2 transition"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Page SEO'}</span>
              </button>
            </div>
          </form>
        )}
      </div>

      {/* GOOGLE SEARCH CONSOLE & ANALYTICS SETTINGS */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-border space-y-5 text-xs"
      >
        <div className="flex items-center gap-2 pb-3 border-b border-sand-border">
          <Globe className="w-4 h-4 text-saffron" />
          <h2 className="font-serif text-lg font-bold text-river">
            Google Search Console, GA4 & Canonical Domain Configuration
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="space-y-1">
            <label className="font-bold text-river block">Production Canonical Base URL</label>
            <input
              type="url"
              value={settings.siteUrl}
              onChange={(e) => setSettings({ ...settings, siteUrl: e.target.value })}
              className="w-full p-2.5 rounded-xl border border-sand-border font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-river block">Google Analytics 4 ID (G-XXXX)</label>
            <input
              type="text"
              value={settings.ga4MeasurementId}
              onChange={(e) => setSettings({ ...settings, ga4MeasurementId: e.target.value })}
              placeholder="G-XXXXXXXXXX"
              className="w-full p-2.5 rounded-xl border border-sand-border font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-river block">Google Tag Manager ID</label>
            <input
              type="text"
              value={settings.gtmId}
              onChange={(e) => setSettings({ ...settings, gtmId: e.target.value })}
              placeholder="GTM-XXXXXXX"
              className="w-full p-2.5 rounded-xl border border-sand-border font-mono"
            />
          </div>

          <div className="space-y-1">
            <label className="font-bold text-river block">Search Console Verification Token</label>
            <input
              type="text"
              value={settings.gscVerificationCode}
              onChange={(e) => setSettings({ ...settings, gscVerificationCode: e.target.value })}
              placeholder="google-site-verification token"
              className="w-full p-2.5 rounded-xl border border-sand-border font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={!isAuthorizedAdmin || saving}
            className="px-5 py-2.5 rounded-xl bg-river text-white font-bold hover:bg-river-light flex items-center gap-2 transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Save Global SEO Settings</span>
          </button>
        </div>
      </form>

      {/* SEO AUDIT VALIDATION WARNINGS */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-sand-border space-y-4">
        <h3 className="font-serif text-lg font-bold text-river flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-saffron" />
          <span>Automated SEO Audit Validation ({audit.issues.length} item(s))</span>
        </h3>
        {audit.issues.length === 0 ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            <span>All registered pages pass title, meta description, canonical URL, OG image, and alt text checks.</span>
          </div>
        ) : (
          <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
            {audit.issues.map((iss, idx) => (
              <div
                key={`${iss.pageId}-${idx}`}
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  iss.severity === 'error'
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="font-mono font-bold">{iss.routePath}</span>
                  <span>{iss.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedPageId(iss.pageId)}
                  className="px-2.5 py-1 rounded-lg bg-white border border-sand-border text-[11px] font-semibold text-river shrink-0"
                >
                  Fix
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
