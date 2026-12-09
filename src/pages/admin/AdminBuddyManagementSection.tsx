import React, { useState } from 'react';
import {
  Plus,
  CheckCircle2,
  XCircle,
  Trash2,
  Edit3,
  Eye,
  X,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TravelBuddy } from '../../types';
import { BuddyApplicationRecord, BuddyApplicationStatusType } from '../../services/buddyApplicationService';
import { IMAGES } from '../../assets/images';
import { applyContextualImageFallback } from '../../components/common/ProgressiveImage';

export const AdminBuddyManagementSection: React.FC<{ initialTab?: 'all' | 'pending' | 'approved' | 'rejected' }> = ({
  initialTab = 'all',
}) => {
  const {
    buddies,
    buddyApplications,
    addBuddy,
    updateBuddyDetails,
    updateBuddyStatus,
    deleteBuddyProfile,
    reviewBuddyApplication,
    showToast,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'all' | 'pending' | 'approved' | 'rejected'>(initialTab);
  const [selectedApp, setSelectedApp] = useState<BuddyApplicationRecord | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');

  // Add / Edit Buddy Modal
  const [buddyModalMode, setBuddyModalMode] = useState<'add' | 'edit' | null>(null);
  const [editingBuddyId, setEditingBuddyId] = useState<string | null>(null);
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formTitle, setFormTitle] = useState('');
  const [formCity, setFormCity] = useState<'Varanasi' | 'Jaipur'>('Varanasi');
  const [formLanguages, setFormLanguages] = useState('English, Hindi');
  const [formPlaces, setFormPlaces] = useState('Assi Ghat, Dashashwamedh Ghat');
  const [formAvailability, setFormAvailability] = useState('Daily Slots Available');
  const [formBio, setFormBio] = useState('');
  const [formHourlyRate, setFormHourlyRate] = useState(500);
  const [formAvatar, setFormAvatar] = useState(IMAGES.buddy1);

  const pendingApps = buddyApplications.filter((a) => a.status === 'Pending' || a.status === 'Under Review');
  const rejectedApps = buddyApplications.filter((a) => a.status === 'Rejected');
  const approvedBuddies = buddies.filter((b) => b.status === 'Approved');

  const openAddModal = () => {
    setBuddyModalMode('add');
    setEditingBuddyId(null);
    setFormName('');
    setFormEmail('');
    setFormPhone('');
    setFormTitle('Verified Local Heritage Companion');
    setFormCity('Varanasi');
    setFormLanguages('English, Hindi');
    setFormPlaces('Assi Ghat, Dashashwamedh Ghat');
    setFormAvailability('Daily Slots Available');
    setFormBio('');
    setFormHourlyRate(500);
    setFormAvatar(IMAGES.buddy1);
  };

  const openEditModal = (b: TravelBuddy) => {
    setBuddyModalMode('edit');
    setEditingBuddyId(b.id);
    setFormName(b.name);
    setFormEmail(b.contactEmail || '');
    setFormPhone(b.contactNumber || '');
    setFormTitle(b.title);
    setFormCity(b.nativeOf.toLowerCase().includes('jaipur') ? 'Jaipur' : 'Varanasi');
    setFormLanguages(b.languages.join(', '));
    setFormPlaces((b.placesCovered || []).join(', '));
    setFormAvailability(b.availabilityNote || 'Flexible');
    setFormBio(b.bio);
    setFormHourlyRate(b.hourlyRate);
    setFormAvatar(b.avatar);
  };

  const handleSaveBuddyModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formTitle.trim()) {
      showToast('Name and title are required.');
      return;
    }

    const langs = formLanguages.split(',').map((s) => s.trim()).filter(Boolean);
    const places = formPlaces.split(',').map((s) => s.trim()).filter(Boolean);
    const rate = Number(formHourlyRate) || 500;

    if (buddyModalMode === 'add') {
      addBuddy({
        id: `buddy-${Date.now()}`,
        name: formName.trim(),
        title: formTitle.trim(),
        avatar: formAvatar.trim() || IMAGES.buddy1,
        bio: formBio.trim() || `Verified local companion in ${formCity}.`,
        languages: langs,
        expertise: places.slice(0, 3),
        experienceYears: 2,
        ratingDemo: 5.0,
        totalTripsDemo: 0,
        status: 'Approved',
        gender: 'Male',
        availabilityNote: formAvailability,
        verifiedBadges: ['ID Verified', 'Admin Added'],
        nativeOf: formCity,
        specialityGhats: places,
        hourlyRate: rate,
        halfDayRate: rate * 3.5,
        fullDayRate: rate * 6,
        multiDayDailyRate: rate * 5.5,
        maxGroupSize: 6,
        placesCovered: places,
        contactNumber: formPhone.trim() || undefined,
        contactEmail: formEmail.trim().toLowerCase() || undefined,
      });
    } else if (buddyModalMode === 'edit' && editingBuddyId) {
      updateBuddyDetails(editingBuddyId, {
        name: formName.trim(),
        title: formTitle.trim(),
        bio: formBio.trim(),
        nativeOf: formCity,
        languages: langs,
        placesCovered: places,
        availabilityNote: formAvailability,
        hourlyRate: rate,
        contactNumber: formPhone.trim() || undefined,
        contactEmail: formEmail.trim().toLowerCase() || undefined,
        avatar: formAvatar.trim() || IMAGES.buddy1,
      });
    }

    setBuddyModalMode(null);
  };

  const handleReviewAction = async (app: BuddyApplicationRecord, nextStatus: BuddyApplicationStatusType) => {
    if (nextStatus === 'Rejected' && (!rejectionReason.trim() || rejectionReason.trim().length < 3)) {
      showToast('Please enter an internal rejection reason before rejecting.');
      return;
    }
    await reviewBuddyApplication(app.id, nextStatus, rejectionReason.trim() || undefined);
    setSelectedApp(null);
    setRejectionReason('');
  };

  const handleDeleteBuddy = (b: TravelBuddy) => {
    if (!window.confirm(`Permanently delete Buddy "${b.name}"? This cannot be undone.`)) return;
    deleteBuddyProfile(b.id);
  };

  const displayedBuddies = activeTab === 'approved' ? approvedBuddies : buddies;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-bold text-river">
            Buddy Management & Approval ({buddies.length})
          </h1>
          <p className="text-xs text-charcoal-muted">
            Manage independent Buddy applications, manual onboarding, approvals, suspensions, and profiles.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="px-4 py-2.5 rounded-xl bg-saffron text-white text-xs font-bold hover:bg-deep-orange flex items-center gap-1.5 shadow self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Buddy Manually</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 rounded-xl border transition ${
            activeTab === 'all' ? 'bg-saffron text-white border-saffron' : 'bg-white text-river border-sand-border'
          }`}
        >
          All Buddies ({buddies.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 rounded-xl border transition ${
            activeTab === 'pending' ? 'bg-saffron text-white border-saffron' : 'bg-white text-river border-sand-border'
          }`}
        >
          Pending Applications ({pendingApps.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('approved')}
          className={`px-4 py-2 rounded-xl border transition ${
            activeTab === 'approved' ? 'bg-saffron text-white border-saffron' : 'bg-white text-river border-sand-border'
          }`}
        >
          Approved Buddies ({approvedBuddies.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('rejected')}
          className={`px-4 py-2 rounded-xl border transition ${
            activeTab === 'rejected' ? 'bg-saffron text-white border-saffron' : 'bg-white text-river border-sand-border'
          }`}
        >
          Rejected Applications ({rejectedApps.length})
        </button>
      </div>

      {/* PENDING OR REJECTED APPLICATIONS VIEW */}
      {(activeTab === 'pending' || activeTab === 'rejected') && (
        <div className="space-y-4">
          {(activeTab === 'pending' ? pendingApps : rejectedApps).length === 0 ? (
            <div className="bg-white rounded-2xl p-8 text-center text-xs text-charcoal-muted border border-sand-border">
              No {activeTab} Buddy applications found.
            </div>
          ) : (
            (activeTab === 'pending' ? pendingApps : rejectedApps).map((app) => (
              <div
                key={app.id}
                className="bg-white rounded-3xl p-6 border border-sand-border shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-sand-border">
                  <div className="flex items-center gap-3">
                    <img
                      src={app.profilePhotoUrl || IMAGES.buddy1}
                      alt={app.fullName}
                      width="48"
                      height="48"
                      onError={(e) => applyContextualImageFallback(e, { city: app.city, subject: app.fullName, fallbackSrc: IMAGES.buddy1 })}
                      className="w-12 h-12 rounded-2xl object-cover object-top shrink-0 border border-sand-border"
                    />
                    <div>
                      <span className="text-[10px] font-mono text-saffron font-bold uppercase">
                        {app.id} • {app.city}
                      </span>
                      <h3 className="font-serif text-lg font-bold text-river">{app.fullName}</h3>
                      <span className="text-xs text-charcoal-muted">
                        {app.email} • {app.phone}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-bold border self-start ${
                      app.status === 'Rejected'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-amber-50 text-amber-800 border-amber-200'
                    }`}
                  >
                    {app.status}
                  </span>
                </div>

                <p className="text-xs text-charcoal-light leading-relaxed">“{app.intro}”</p>

                <div className="flex flex-wrap items-center justify-between gap-3 text-xs pt-1">
                  <span className="text-charcoal-muted">
                    Languages: <strong>{app.languages.join(', ')}</strong> • Rate: <strong>₹{app.expectedHourlyRate}/hr</strong> • Doc: <strong>{app.docType}</strong>
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedApp(app);
                        setRejectionReason(app.rejectionReason || '');
                      }}
                      className="px-3.5 py-1.5 rounded-xl border border-sand-border bg-ivory text-river font-semibold hover:bg-sand inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Review Application
                    </button>
                    {app.status !== 'Approved' && (
                      <button
                        type="button"
                        onClick={() => handleReviewAction(app, 'Approved')}
                        className="px-4 py-1.5 rounded-xl bg-saffron text-white font-bold hover:bg-deep-orange inline-flex items-center gap-1 shadow-xs"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve Buddy
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ALL / APPROVED BUDDIES TABLE */}
      {(activeTab === 'all' || activeTab === 'approved') && (
        <div className="bg-white rounded-2xl border border-sand-border shadow-xs overflow-hidden table-responsive-container">
          <table className="w-full text-left text-xs min-w-[700px]">
            <thead className="bg-ivory border-b border-sand-border text-charcoal-muted uppercase text-[10px] font-bold">
              <tr>
                <th className="p-4">Companion</th>
                <th className="p-4">Languages</th>
                <th className="p-4">City</th>
                <th className="p-4">Hourly Rate</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand-border/60">
              {displayedBuddies.map((b) => (
                <tr key={b.id} className="hover:bg-sand/20">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={b.avatar}
                        alt={b.name}
                        width="36"
                        height="36"
                        loading="lazy"
                        onError={(e) => applyContextualImageFallback(e, { city: b.nativeOf, subject: b.name, fallbackSrc: IMAGES.buddy1 })}
                        className="w-9 h-9 rounded-xl object-cover object-top shrink-0"
                      />
                      <div>
                        <span className="font-bold text-river block">{b.name}</span>
                        <span className="text-[10px] text-charcoal-muted">{b.title}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4 text-charcoal-light">{b.languages.join(', ')}</td>
                  <td className="p-4 text-charcoal-muted">{b.nativeOf}</td>
                  <td className="p-4 font-bold text-river">₹{b.hourlyRate}/hr</td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        b.status === 'Approved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : b.status === 'Suspended' || b.status === 'Rejected'
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {b.status}
                    </span>
                  </td>
                  <td className="p-4 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(b)}
                        className="text-xs font-semibold text-river hover:text-saffron inline-flex items-center gap-1"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => updateBuddyStatus(b.id, b.status === 'Approved' ? 'Suspended' : 'Approved')}
                        className={`text-xs font-semibold ${
                          b.status === 'Approved' ? 'text-amber-800 hover:text-red-600' : 'text-emerald-700 hover:text-emerald-900'
                        }`}
                      >
                        {b.status === 'Approved' ? 'Suspend' : 'Activate'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBuddy(b)}
                        className="text-red-600 hover:text-red-800 p-1"
                        title="Delete Buddy"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* APPLICATION REVIEW MODAL */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90dvh] overflow-y-auto border border-sand-border shadow-2xl p-6 sm:p-8 space-y-5 text-xs">
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-sand-border">
              <div className="flex items-center gap-3">
                <img
                  src={selectedApp.profilePhotoUrl || IMAGES.buddy1}
                  alt={selectedApp.fullName}
                  width="56"
                  height="56"
                  onError={(e) => applyContextualImageFallback(e, { city: selectedApp.city, subject: selectedApp.fullName, fallbackSrc: IMAGES.buddy1 })}
                  className="w-14 h-14 rounded-2xl object-cover object-top shrink-0 border border-sand-border"
                />
                <div>
                  <h3 className="font-serif text-xl font-bold text-river">{selectedApp.fullName}</h3>
                  <span className="text-charcoal-muted">
                    {selectedApp.email} • {selectedApp.city} • Status: <strong>{selectedApp.status}</strong>
                  </span>
                </div>
              </div>
              <button type="button" onClick={() => setSelectedApp(null)} className="p-2 hover:bg-sand rounded-xl">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-ivory p-4 rounded-2xl border border-sand-border">
              <div><strong>Mobile:</strong> {selectedApp.phone}</div>
              <div><strong>DOB / Gender:</strong> {selectedApp.dateOfBirth} ({selectedApp.gender})</div>
              <div className="sm:col-span-2"><strong>Address:</strong> {selectedApp.address}</div>
              <div><strong>Languages:</strong> {selectedApp.languages.join(', ')}</div>
              <div><strong>Expected Charge:</strong> ₹{selectedApp.expectedHourlyRate}/hr</div>
              <div className="sm:col-span-2"><strong>Areas Covered:</strong> {selectedApp.placesToGuide.join(', ')}</div>
              <div className="sm:col-span-2"><strong>Availability:</strong> {selectedApp.availability}</div>
              <div className="sm:col-span-2"><strong>Experience:</strong> {selectedApp.experienceYears} yrs — {selectedApp.experienceSummary}</div>
            </div>

            <div className="p-4 rounded-2xl border border-sand-border space-y-2">
              <div className="flex items-center gap-2 font-bold text-river">
                <ShieldCheck className="w-4 h-4 text-saffron" />
                <span>Identity Verification Document ({selectedApp.docType} — {selectedApp.docFileName})</span>
              </div>
              {selectedApp.docPrivateDataUrl && selectedApp.docPrivateDataUrl.startsWith('data:image/') ? (
                <img
                  src={selectedApp.docPrivateDataUrl}
                  alt="Private identity document"
                  className="w-full h-auto max-h-64 rounded-xl border border-sand-border object-contain"
                />
              ) : (
                <p className="text-charcoal-muted">
                  Document reference stored securely (private admin-only access).
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-river block">Internal Rejection Reason (Required if rejecting)</label>
              <textarea
                rows={2}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Reason for rejection or requested verification updates..."
                className="w-full p-2.5 rounded-xl border border-sand-border"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-sand-border">
              <button
                type="button"
                onClick={() => handleReviewAction(selectedApp, 'Under Review')}
                className="px-4 py-2 rounded-xl border border-sand-border font-semibold hover:bg-sand inline-flex items-center gap-1"
              >
                <Clock className="w-3.5 h-3.5" /> Under Review
              </button>
              <button
                type="button"
                onClick={() => handleReviewAction(selectedApp, 'Rejected')}
                className="px-4 py-2 rounded-xl border border-red-200 bg-red-50 text-red-700 font-bold hover:bg-red-100 inline-flex items-center gap-1"
              >
                <XCircle className="w-3.5 h-3.5" /> Reject
              </button>
              <button
                type="button"
                onClick={() => handleReviewAction(selectedApp, 'Approved')}
                className="px-5 py-2 rounded-xl bg-saffron text-white font-bold hover:bg-deep-orange inline-flex items-center gap-1 shadow"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Approve & Activate Buddy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT BUDDY MODAL */}
      {buddyModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSaveBuddyModal}
            className="bg-white rounded-3xl w-full max-w-xl max-h-[90dvh] overflow-y-auto border border-sand-border shadow-2xl p-6 sm:p-8 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-sand-border">
              <h3 className="font-serif text-xl font-bold text-river">
                {buddyModalMode === 'add' ? 'Add Buddy Manually' : 'Edit Buddy Details'}
              </h3>
              <button type="button" onClick={() => setBuddyModalMode(null)} className="p-2 hover:bg-sand rounded-xl">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="font-bold text-river block">Full Name *</label>
                <input type="text" value={formName} onChange={(e) => setFormName(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border" required />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-river block">Title / Specialty *</label>
                <input type="text" value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border" required />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-river block">Email Address</label>
                <input type="email" value={formEmail} onChange={(e) => setFormEmail(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-river block">Mobile Number</label>
                <input type="tel" value={formPhone} onChange={(e) => setFormPhone(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-river block">City *</label>
                <select value={formCity} onChange={(e) => setFormCity(e.target.value as 'Varanasi' | 'Jaipur')} className="w-full p-2.5 rounded-xl border border-sand-border bg-white">
                  <option value="Varanasi">Varanasi</option>
                  <option value="Jaipur">Jaipur</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-river block">Hourly Rate (₹)</label>
                <input type="number" min={100} value={formHourlyRate} onChange={(e) => setFormHourlyRate(Number(e.target.value))} className="w-full p-2.5 rounded-xl border border-sand-border" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-river block">Languages</label>
                <input type="text" value={formLanguages} onChange={(e) => setFormLanguages(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border" />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-river block">Availability</label>
                <input type="text" value={formAvailability} onChange={(e) => setFormAvailability(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border" />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-river block">Places Covered</label>
                <input type="text" value={formPlaces} onChange={(e) => setFormPlaces(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border" />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-river block">Profile Photo URL</label>
                <input type="url" value={formAvatar} onChange={(e) => setFormAvatar(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border font-mono" />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="font-bold text-river block">Short Bio</label>
                <textarea rows={2} value={formBio} onChange={(e) => setFormBio(e.target.value)} className="w-full p-2.5 rounded-xl border border-sand-border" />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-sand-border">
              <button type="button" onClick={() => setBuddyModalMode(null)} className="px-4 py-2 rounded-xl border border-sand-border font-semibold">
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-saffron text-white font-bold hover:bg-deep-orange">
                {buddyModalMode === 'add' ? 'Create Approved Buddy' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
