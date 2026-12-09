import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, MapPin, Users, CheckCircle2, Info } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { applyContextualImageFallback } from '../../components/common/ProgressiveImage';
import { IMAGES } from '../../assets/images';

export const PackageDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { packages, buddies, language } = useApp();

  const pkg = packages.find(
    (p) =>
      p.id === slug ||
      p.titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === slug
  );

  if (!pkg) {
    return (
      <div className="layout-container py-20 text-center space-y-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-[#1D1D1F]">Package not found</h1>
        <p className="text-sm text-[#6E6E73]">
          The travel package you are looking for is unavailable or has been updated.
        </p>
        <Link
          to="/packages"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Packages
        </Link>
      </div>
    );
  }

  const title = language === 'HI' && pkg.titleHi ? pkg.titleHi : pkg.titleEn;
  const desc = language === 'HI' && pkg.descriptionHi ? pkg.descriptionHi : pkg.descriptionEn;
  const inclusions = language === 'HI' && pkg.includedHi?.length ? pkg.includedHi : pkg.includedEn;
  const dur = pkg.duration.toLowerCase();
  const bookingCat = dur.includes('half') || dur.includes('3 hour') || dur.includes('4 hour') ? 'HALF_DAY' : 'FULL_DAY';
  const bookUrl = `/book?destination=${encodeURIComponent(pkg.city)}&packageId=${encodeURIComponent(pkg.id)}&package=${encodeURIComponent(pkg.titleEn)}&category=${bookingCat}&price=${pkg.price}&duration=${encodeURIComponent(pkg.duration)}`;

  const cityBuddies = buddies.filter(
    (b) => b.status === 'Approved' && b.nativeOf.toLowerCase().includes(pkg.city.toLowerCase())
  );

  return (
    <div className="layout-container py-10 sm:py-16 space-y-10">
      <div>
        <Link
          to="/packages"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E6E73] hover:text-[#1D1D1F] transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Packages
        </Link>
      </div>

      {/* Hero Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-7 w-full min-w-0 rounded-3xl overflow-hidden border border-[#E8E8E6] bg-[#F5F5F3] aspect-[16/10]">
          <img
            src={pkg.coverImage}
            alt={title}
            width="1000"
            height="625"
            decoding="async"
            onError={(e) => applyContextualImageFallback(e, {
              city: pkg.city,
              category: pkg.category,
              subject: pkg.titleEn,
            })}
            className="w-full h-full object-cover object-center"
          />
        </div>

        <div className="lg:col-span-5 bg-white rounded-3xl border border-[#E8E8E6] p-6 sm:p-8 space-y-6 shadow-2xs">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#FF5F1F]">
              <MapPin className="w-3.5 h-3.5" />
              <span>{pkg.city}</span>
              <span>•</span>
              <span>{pkg.category}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-sans font-bold tracking-tight text-[#1D1D1F]">
              {title}
            </h1>
            <p className="text-sm text-[#6E6E73] font-light leading-relaxed">{desc}</p>
          </div>

          <div className="grid grid-cols-2 gap-4 py-4 border-y border-[#E8E8E6] text-xs">
            <div>
              <span className="text-[#6E6E73] block">Duration</span>
              <span className="font-semibold text-[#1D1D1F] inline-flex items-center gap-1.5 mt-1">
                <Clock className="w-3.5 h-3.5 text-[#FF5F1F]" />
                {pkg.duration}
              </span>
            </div>
            <div>
              <span className="text-[#6E6E73] block">Party Size</span>
              <span className="font-semibold text-[#1D1D1F] inline-flex items-center gap-1.5 mt-1">
                <Users className="w-3.5 h-3.5 text-[#FF5F1F]" />
                Up to {pkg.maxPartySize} travelers
              </span>
            </div>
          </div>

          <div>
            <span className="text-xs text-[#6E6E73] block">Companion Honorarium</span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="text-3xl font-bold text-[#1D1D1F]">
                ₹{pkg.price.toLocaleString('en-IN')}
              </span>
              <span className="text-xs text-[#6E6E73]">per booking</span>
            </div>
          </div>

          <Link
            to={bookUrl}
            className="w-full py-3.5 rounded-full bg-[#FF5F1F] hover:bg-[#EC5800] text-white text-sm font-semibold text-center inline-flex items-center justify-center gap-2 transition shadow-sm"
          >
            <span>Book Now</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Inclusions & Exclusions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl border border-[#E8E8E6] p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-[#1D1D1F]">What’s Included</h2>
          <ul className="space-y-2.5">
            {inclusions.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-[#424245]">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="bg-white rounded-3xl border border-[#E8E8E6] p-6 sm:p-8 space-y-4">
          <h2 className="text-lg font-bold text-[#1D1D1F]">Payable at Actuals</h2>
          <ul className="space-y-2.5 text-sm text-[#6E6E73]">
            <li className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#86868B] shrink-0 mt-0.5" />
              <span>Monument entry tickets, boat rides, and local transport fares</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Info className="w-4 h-4 text-[#86868B] shrink-0 mt-0.5" />
              <span>Personal meals, tea, and shopping expenses</span>
            </li>
          </ul>
        </div>
      </div>

      {/* Verified Buddies Available in This City */}
      {cityBuddies.length > 0 && (
        <div className="space-y-5">
          <h2 className="text-xl font-bold text-[#1D1D1F]">
            Verified Companions in {pkg.city}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {cityBuddies.slice(0, 3).map((b) => (
              <Link
                key={b.id}
                to={`/buddies/${b.id}`}
                className="bg-white rounded-2xl border border-[#E8E8E6] p-5 flex items-center gap-4 hover:border-[#D2D2D7] transition"
              >
                <img
                  src={b.avatar}
                  alt={b.name}
                  width="56"
                  height="56"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => applyContextualImageFallback(e, {
                    city: b.nativeOf,
                    subject: b.name,
                    fallbackSrc: IMAGES.buddy1,
                  })}
                  className="w-14 h-14 rounded-2xl object-cover object-top shrink-0"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#1D1D1F] truncate">{b.name}</p>
                  <p className="text-xs text-[#6E6E73] truncate">{b.title}</p>
                  <p className="text-[11px] text-[#FF5F1F] font-medium mt-1">
                    {b.languages.join(', ')}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
