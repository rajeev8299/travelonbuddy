import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, Users, CheckCircle2, ArrowRight } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TravelPackage } from '../../types';
import { applyContextualImageFallback } from '../../components/common/ProgressiveImage';

type CategoryFilter =
  | 'All'
  | 'Half-Day Packages'
  | 'Full-Day Packages'
  | 'City Exploration Packages'
  | 'Customized Travel Experiences';

function getBookingCategoryParam(pkg: TravelPackage): 'HALF_DAY' | 'FULL_DAY' {
  const dur = pkg.duration.toLowerCase();
  if (dur.includes('half') || dur.includes('3 hour') || dur.includes('4 hour')) {
    return 'HALF_DAY';
  }
  return 'FULL_DAY';
}

function matchesCategoryFilter(pkg: TravelPackage, filter: CategoryFilter): boolean {
  if (filter === 'All') return true;
  const dur = pkg.duration.toLowerCase();
  if (filter === 'Half-Day Packages') {
    return dur.includes('half') || dur.includes('3 hour') || dur.includes('4 hour');
  }
  if (filter === 'Full-Day Packages') {
    return pkg.category === 'Full Day' || dur.includes('full') || dur.includes('7 hour') || dur.includes('8 hour');
  }
  if (filter === 'City Exploration Packages') {
    return pkg.category === 'Heritage' || pkg.category === 'Spiritual' || pkg.category === 'Food';
  }
  if (filter === 'Customized Travel Experiences') {
    return pkg.category === 'Custom';
  }
  return true;
}

export const PackagesPage: React.FC = () => {
  const { packages, language } = useApp();
  const [selectedCity, setSelectedCity] = useState<'All' | 'Varanasi' | 'Jaipur'>('All');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('All');

  const publishedPackages = packages.filter((p) => p.status === 'Published');

  const filtered = publishedPackages.filter((pkg) => {
    if (selectedCity !== 'All' && pkg.city !== selectedCity) return false;
    return matchesCategoryFilter(pkg, selectedCategory);
  });

  const categories: CategoryFilter[] = [
    'All',
    'Half-Day Packages',
    'Full-Day Packages',
    'City Exploration Packages',
    'Customized Travel Experiences',
  ];

  return (
    <div className="layout-container py-12 sm:py-16 space-y-12">
      {/* Page Introduction */}
      <div className="space-y-3 max-w-2xl mx-auto text-center">
        <span className="text-xs font-semibold tracking-[0.2em] uppercase text-[#FF5F1F] block">
          {language === 'HI' ? 'यात्रा पैकेज' : 'Packages'}
        </span>
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-sans font-bold tracking-tight text-[#1D1D1F] leading-[1.1]">
          {language === 'HI' ? 'हमारे यात्रा पैकेज देखें' : 'Explore Our Travel Packages'}
        </h1>
        <p className="text-sm sm:text-base text-[#6E6E73] font-light leading-relaxed">
          {language === 'HI'
            ? 'अपने समय और रुचि के अनुसार सही यात्रा अनुभव चुनें।'
            : 'Find the right travel experience for your time and interests.'}
        </p>
      </div>

      {/* City & Category Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap justify-center gap-2">
          {(['All', 'Varanasi', 'Jaipur'] as const).map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => setSelectedCity(city)}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                selectedCity === city
                  ? 'bg-[#1D1D1F] text-white shadow-2xs'
                  : 'bg-white text-[#6E6E73] border border-[#E8E8E6] hover:text-[#1D1D1F]'
              }`}
            >
              {city === 'All' ? (language === 'HI' ? 'सभी शहर' : 'All Cities') : city}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#FF5F1F] text-white shadow-2xs'
                  : 'bg-[#F5F5F3] text-[#6E6E73] hover:text-[#1D1D1F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Packages Grid */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-[#E8E8E6] space-y-3">
          <p className="text-sm text-[#6E6E73]">No packages match your selected filters.</p>
          <button
            type="button"
            onClick={() => {
              setSelectedCity('All');
              setSelectedCategory('All');
            }}
            className="px-5 py-2 rounded-full bg-[#1D1D1F] text-white text-xs font-semibold hover:bg-black transition"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((pkg) => {
            const title = language === 'HI' && pkg.titleHi ? pkg.titleHi : pkg.titleEn;
            const desc = language === 'HI' && pkg.descriptionHi ? pkg.descriptionHi : pkg.descriptionEn;
            const inclusions = language === 'HI' && pkg.includedHi?.length ? pkg.includedHi : pkg.includedEn;
            const bookingCat = getBookingCategoryParam(pkg);
            const bookUrl = `/book?destination=${encodeURIComponent(pkg.city)}&packageId=${encodeURIComponent(pkg.id)}&package=${encodeURIComponent(pkg.titleEn)}&category=${bookingCat}&price=${pkg.price}&duration=${encodeURIComponent(pkg.duration)}`;

            return (
              <div
                key={pkg.id}
                className="w-full min-w-0 bg-white rounded-3xl border border-[#E8E8E6] overflow-hidden shadow-2xs hover:shadow-[0_12px_32px_rgba(0,0,0,0.05)] hover:border-[#D2D2D7] transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="w-full min-w-0 aspect-[16/10] bg-[#F5F5F3] overflow-hidden relative">
                    <img
                      src={pkg.coverImage}
                      alt={title}
                      width="600"
                      height="375"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => applyContextualImageFallback(e, {
                        city: pkg.city,
                        category: pkg.category,
                        subject: pkg.titleEn,
                      })}
                      className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-semibold text-[#1D1D1F] shadow-2xs">
                      <MapPin className="w-3 h-3 text-[#FF5F1F]" />
                      {pkg.city}
                    </span>
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-[#1D1D1F]/85 text-white text-[10px] font-semibold">
                      {pkg.category}
                    </span>
                  </div>

                  <div className="p-6 space-y-4">
                    <div className="space-y-1.5">
                      <h2 className="text-xl font-bold tracking-tight text-[#1D1D1F] leading-snug">
                        {title}
                      </h2>
                      <p className="text-xs text-[#6E6E73] font-light leading-relaxed line-clamp-2">
                        {desc}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#6E6E73] border-y border-[#E8E8E6] py-3">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#1D1D1F]">
                        <Clock className="w-3.5 h-3.5 text-[#FF5F1F]" />
                        {pkg.duration}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-[#6E6E73]" />
                        Up to {pkg.maxPartySize}
                      </span>
                    </div>

                    {inclusions?.length > 0 && (
                      <ul className="space-y-1.5">
                        {inclusions.slice(0, 3).map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-xs text-[#424245]">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 space-y-4">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-[11px] text-[#6E6E73] block">Starting from</span>
                      <span className="text-2xl font-bold text-[#1D1D1F]">
                        ₹{pkg.price.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <Link
                      to={`/packages/${encodeURIComponent(pkg.id)}`}
                      className="flex-1 py-2.5 rounded-full border border-[#E8E8E6] hover:border-[#1D1D1F] text-[#1D1D1F] text-xs font-semibold text-center transition"
                    >
                      View Details
                    </Link>
                    <Link
                      to={bookUrl}
                      className="flex-1 py-2.5 rounded-full bg-[#FF5F1F] hover:bg-[#EC5800] text-white text-xs font-semibold text-center inline-flex items-center justify-center gap-1 transition shadow-xs"
                    >
                      <span>Book Now</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
