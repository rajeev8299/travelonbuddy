import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  UserPlus,
  Upload,
  CheckCircle2,
  Clock,
  AlertCircle,
  ShieldCheck,
  ArrowRight,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { IMAGES } from '../../assets/images';
import { applyContextualImageFallback } from '../../components/common/ProgressiveImage';

export const JoinBuddyPage: React.FC = () => {
  const { currentUser, buddyApplications, submitBuddyApplication, showToast } = useApp();
  const location = useLocation();

  const existingApp = currentUser
    ? buddyApplications.find(
        (a) => a.userId === currentUser.id || a.email.toLowerCase() === currentUser.email.toLowerCase()
      )
    : undefined;

  const [fullName, setFullName] = useState(currentUser?.name || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [phone, setPhone] = useState('');
  const [profilePhotoUrl, setProfilePhotoUrl] = useState(IMAGES.buddy1);
  const [city, setCity] = useState<'Varanasi' | 'Jaipur'>('Varanasi');
  const [address, setAddress] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [languagesText, setLanguagesText] = useState('English, Hindi');
  const [intro, setIntro] = useState('');
  const [experienceYears, setExperienceYears] = useState(2);
  const [experienceSummary, setExperienceSummary] = useState('');
  const [placesText, setPlacesText] = useState('Assi Ghat, Dashashwamedh Ghat, Kashi Vishwanath Dham');
  const [availability, setAvailability] = useState('Daily Morning & Evening');
  const [expectedHourlyRate, setExpectedHourlyRate] = useState(500);
  const [docType, setDocType] = useState('Aadhaar / National ID');
  const [docFileName, setDocFileName] = useState('');
  const [docPrivateDataUrl, setDocPrivateDataUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Profile photo must be an image file (JPG, PNG, WEBP).');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setError('Profile photo must be under 3 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setProfilePhotoUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'application/pdf'];
    if (!allowed.includes(file.type.toLowerCase())) {
      setError('Identity document must be JPG, PNG, WEBP, or PDF.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Identity document must be under 5 MB.');
      return;
    }
    setDocFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setDocPrivateDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!currentUser) {
      setError('Please sign in or register an account before submitting your Buddy application.');
      return;
    }

    if (!fullName.trim() || !email.trim() || !phone.trim() || !address.trim() || !dateOfBirth || !intro.trim() || !docFileName) {
      setError('Please complete all required fields, including your identity verification document.');
      return;
    }

    setSubmitting(true);
    const res = await submitBuddyApplication({
      userId: currentUser.id,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      profilePhotoUrl: profilePhotoUrl.trim() || IMAGES.buddy1,
      city,
      address: address.trim(),
      dateOfBirth,
      gender,
      languages: languagesText.split(',').map((s) => s.trim()).filter(Boolean),
      intro: intro.trim(),
      experienceYears: Number(experienceYears) || 1,
      experienceSummary: experienceSummary.trim() || intro.trim(),
      placesToGuide: placesText.split(',').map((s) => s.trim()).filter(Boolean),
      availability: availability.trim(),
      expectedHourlyRate: Number(expectedHourlyRate) || 500,
      docType,
      docFileName,
      docPrivateDataUrl,
    });
    setSubmitting(false);

    if (!res.success) {
      setError(res.message || 'Unable to submit application.');
    } else {
      showToast('Buddy application submitted! Status: Pending Approval.');
    }
  };

  return (
    <div className="layout-container py-12 sm:py-16">
      <div className="max-w-3xl mx-auto space-y-8">
        {/* Header */}
        <div className="space-y-3 text-center max-w-2xl mx-auto">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF5F1F] block">
            Join as a Buddy
          </span>
          <h1 className="text-3xl sm:text-5xl font-sans font-bold tracking-tight text-[#1D1D1F] leading-[1.12]">
            Turn Your Local Knowledge Into Memorable Experiences.
          </h1>
          <p className="text-sm sm:text-base text-[#6E6E73] font-light leading-relaxed">
            Apply to host travelers in Varanasi or Jaipur. All applications are reviewed by our team.
          </p>
        </div>

        {/* Step 1: Must be authenticated via existing auth system */}
        {!currentUser ? (
          <div className="bg-white rounded-3xl p-8 border border-[#E8E8E6] shadow-sm text-center space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-[#FFF7ED] text-[#FF5F1F] flex items-center justify-center mx-auto">
              <UserPlus className="w-6 h-6" />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h2 className="font-serif text-xl font-bold text-[#1D1D1F]">
                Sign In or Create an Account First
              </h2>
              <p className="text-xs text-[#6E6E73] leading-relaxed">
                To keep your account and identity documents secure, please sign in or register using the TravelOnBuddy authentication system before completing the Buddy registration form.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/login"
                state={{ from: location }}
                className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#FF5F1F] hover:bg-[#EC5800] text-white text-xs font-bold transition inline-flex items-center justify-center gap-1.5"
              >
                <span>Sign In to Apply</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/register"
                state={{ from: location }}
                className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#F5F5F3] hover:bg-[#E8E8E6] text-[#1D1D1F] text-xs font-semibold transition"
              >
                Create New Account
              </Link>
            </div>
          </div>
        ) : existingApp ? (
          /* Existing Application Status Tracker */
          <div className="bg-white rounded-3xl p-8 border border-[#E8E8E6] shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E8E6]">
              <div>
                <span className="text-[11px] font-mono text-[#86868B] block">Application ID: {existingApp.id}</span>
                <h2 className="font-serif text-2xl font-bold text-[#1D1D1F] mt-1">
                  {existingApp.fullName} — {existingApp.city}
                </h2>
              </div>
              <span
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 self-start ${
                  existingApp.status === 'Approved'
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : existingApp.status === 'Rejected' || existingApp.status === 'Suspended'
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                }`}
              >
                {existingApp.status === 'Approved' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : existingApp.status === 'Rejected' || existingApp.status === 'Suspended' ? (
                  <XCircle className="w-4 h-4" />
                ) : (
                  <Clock className="w-4 h-4" />
                )}
                <span>Status: {existingApp.status}</span>
              </span>
            </div>

            <div className="text-xs text-[#6E6E73] leading-relaxed space-y-2">
              {existingApp.status === 'Pending' && (
                <p>
                  Your Buddy application has been submitted and is <strong>Pending Approval</strong>. Once an administrator reviews your profile and identity documents, you will be notified.
                </p>
              )}
              {existingApp.status === 'Under Review' && (
                <p>
                  Our operations team is actively verifying your credentials and uploaded identity documents.
                </p>
              )}
              {existingApp.status === 'Approved' && (
                <div className="space-y-4">
                  <p className="text-emerald-800 font-medium">
                    Congratulations! Your Buddy profile is <strong>Approved & Active</strong>. You now appear in public Buddy listings and can access the Buddy Dashboard.
                  </p>
                  <Link
                    to="/buddy/dashboard"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FF5F1F] hover:bg-[#EC5800] text-white font-bold transition"
                  >
                    <span>Open Buddy Dashboard</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
              {existingApp.status === 'Rejected' && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800">
                  <strong>Application Not Approved:</strong>{' '}
                  {existingApp.rejectionReason || 'Please contact operations for clarification.'}
                </div>
              )}
              {existingApp.status === 'Suspended' && (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900">
                  <strong>Account Suspended:</strong> Your Buddy profile is currently suspended and hidden from public listings.
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Buddy Registration Form */
          <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E8E6] shadow-sm space-y-6 text-xs">
            <div className="flex items-center gap-2.5 pb-4 border-b border-[#E8E8E6]">
              <ShieldCheck className="w-5 h-5 text-[#FF5F1F]" />
              <div>
                <h2 className="font-serif text-lg font-bold text-[#1D1D1F]">Buddy Registration Application</h2>
                <span className="text-[11px] text-[#6E6E73]">Signed in as {currentUser.email}</span>
              </div>
            </div>

            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Full Name *</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Email Address *</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Mobile Number *</label>
                <input
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">City *</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value as 'Varanasi' | 'Jaipur')}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] bg-white focus:outline-none focus:border-[#FF5F1F]"
                >
                  <option value="Varanasi">Varanasi</option>
                  <option value="Jaipur">Jaipur</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Date of Birth *</label>
                <input
                  type="date"
                  value={dateOfBirth}
                  onChange={(e) => setDateOfBirth(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Gender *</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as 'Male' | 'Female' | 'Other')}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] bg-white focus:outline-none focus:border-[#FF5F1F]"
                >
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Complete Address *</label>
                <input
                  type="text"
                  placeholder="House/Street, Locality, City, PIN Code"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Languages Known (comma-separated) *</label>
                <input
                  type="text"
                  value={languagesText}
                  onChange={(e) => setLanguagesText(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Expected Hourly Charges (₹ INR) *</label>
                <input
                  type="number"
                  min={100}
                  max={20000}
                  value={expectedHourlyRate}
                  onChange={(e) => setExpectedHourlyRate(Number(e.target.value))}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Travel Guiding Experience (Years) *</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(Number(e.target.value))}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Availability *</label>
                <input
                  type="text"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                  placeholder="e.g. Daily 6 AM - 8 PM"
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Areas & Places You Can Guide (comma-separated) *</label>
                <input
                  type="text"
                  value={placesText}
                  onChange={(e) => setPlacesText(e.target.value)}
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Travel Experience Summary *</label>
                <input
                  type="text"
                  value={experienceSummary}
                  onChange={(e) => setExperienceSummary(e.target.value)}
                  placeholder="e.g. 3 years leading heritage walks & food trails in old Kashi"
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="font-bold text-[#1D1D1F] block">Short Personal Introduction *</label>
                <textarea
                  rows={3}
                  value={intro}
                  onChange={(e) => setIntro(e.target.value)}
                  placeholder="Introduce yourself to travelers..."
                  className="w-full p-3 rounded-xl border border-[#E8E8E6] focus:outline-none focus:border-[#FF5F1F]"
                  required
                />
              </div>

              {/* Profile Photo */}
              <div className="space-y-2">
                <label className="font-bold text-[#1D1D1F] block">Profile Photo *</label>
                <div className="flex items-center gap-3">
                  <img
                    src={profilePhotoUrl}
                    alt="Applicant preview"
                    width="48"
                    height="48"
                    onError={(e) => applyContextualImageFallback(e, { city, subject: 'Buddy Applicant', fallbackSrc: IMAGES.buddy1 })}
                    className="w-12 h-12 rounded-xl object-cover object-top shrink-0 border border-[#E8E8E6]"
                  />
                  <label className="px-3.5 py-2 rounded-xl border border-[#E8E8E6] bg-[#FAFAF8] hover:bg-[#F5F5F3] cursor-pointer font-semibold inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#FF5F1F]" />
                    <span>Upload Photo</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                </div>
              </div>

              {/* Identity Verification Document */}
              <div className="space-y-2">
                <label className="font-bold text-[#1D1D1F] block">Identity Verification Document *</label>
                <div className="flex flex-col gap-2">
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-[#E8E8E6] bg-white"
                  >
                    <option value="Aadhaar / National ID">Aadhaar / National ID</option>
                    <option value="Passport">Passport</option>
                    <option value="Government Tourist Guide License">Government Tourist Guide License</option>
                  </select>
                  <label className="px-3.5 py-2.5 rounded-xl border border-dashed border-[#E8E8E6] hover:border-[#FF5F1F] bg-[#FAFAF8] cursor-pointer font-semibold inline-flex items-center justify-center gap-1.5">
                    <Upload className="w-3.5 h-3.5 text-[#FF5F1F]" />
                    <span>{docFileName ? `Uploaded: ${docFileName}` : 'Upload ID Document (JPG/PNG/PDF)'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      onChange={handleDocUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#E8E8E6] flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-3 rounded-full bg-[#FF5F1F] hover:bg-[#EC5800] text-white font-bold shadow transition disabled:opacity-60"
              >
                {submitting ? 'Submitting Application...' : 'Submit Buddy Application'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
