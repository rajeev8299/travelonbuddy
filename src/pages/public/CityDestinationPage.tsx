import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ArrowRight, Compass, ShieldCheck, BookOpen } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DestinationCard } from '../../components/destinations/DestinationCard';
import { BuddyCard } from '../../components/buddies/BuddyCard';
import { TRAVEL_GUIDES_DATA } from '../../data/travelGuidesData';

export const CityDestinationPage: React.FC<{ city: 'Varanasi' | 'Jaipur' }> = ({ city }) => {
  const { destinations, buddies, language } = useApp();
  const isVaranasi = city === 'Varanasi';

  const cityDestinations = destinations.filter((d) =>
    isVaranasi
      ? !d.location.toLowerCase().includes('jaipur')
      : d.location.toLowerCase().includes('jaipur')
  );

  const cityBuddies = buddies.filter((b) =>
    isVaranasi
      ? !b.nativeOf.toLowerCase().includes('jaipur')
      : b.nativeOf.toLowerCase().includes('jaipur')
  );

  const cityGuides = TRAVEL_GUIDES_DATA.filter((g) => g.city === city);

  return (
    <div className="bg-[#FAFAF8] min-h-screen py-12 sm:py-16">
      <div className="layout-container space-y-16">
        {/* Hero / Header */}
        <header className="max-w-4xl space-y-4">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#FF5F1F] block">
            {isVaranasi ? 'Varanasi, Uttar Pradesh, India' : 'Jaipur, Rajasthan, India'}
          </span>
          <h1 className="text-3xl sm:text-5xl font-sans font-extrabold tracking-tight text-[#1D1D1F] leading-tight">
            {isVaranasi
              ? language === 'HI'
                ? 'स्थानीय ट्रैवल बडी के साथ वाराणसी घूमने का अनुभव'
                : 'Explore Varanasi with a Verified Local Travel Buddy'
              : language === 'HI'
              ? 'स्थानीय ट्रैवल बडी के साथ जयपुर घूमने का अनुभव'
              : 'Explore Jaipur with a Verified Local Travel Buddy'}
          </h1>
          <p className="text-sm sm:text-base text-[#6E6E73] leading-relaxed">
            {isVaranasi
              ? 'Discover Varanasi’s sacred ghats, Kashi Vishwanath Dham, evening Ganga Aarti at Dashashwamedh Ghat, Sarnath heritage, Banarasi street food, and traditional silk weaving quarters alongside a trusted local companion.'
              : 'Discover Jaipur’s royal Rajput architecture including Hawa Mahal, Amber Fort, City Palace, Jantar Mantar, authentic Rajasthani cuisine, and historic Pink City bazaars with a verified local Jaipur Travel Buddy.'}
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              to={`/book?city=${city}`}
              className="px-6 py-3 rounded-full bg-[#FF5F1F] hover:bg-[#EC5800] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition"
            >
              <span>Book a {city} Travel Buddy</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to={`/travel-guides/${city.toLowerCase()}`}
              className="px-6 py-3 rounded-full bg-white border border-[#E8E8E6] hover:bg-[#F5F5F3] text-[#1D1D1F] text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition"
            >
              <BookOpen className="w-4 h-4 text-[#FF5F1F]" />
              <span>Read {city} Travel Guides</span>
            </Link>
          </div>
        </header>

        {/* Local SEO Highlights */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-3xl border border-[#E8E8E6] space-y-2">
            <MapPin className="w-5 h-5 text-[#FF5F1F]" />
            <h2 className="font-serif text-lg font-bold text-[#1D1D1F]">
              {isVaranasi ? 'Famous Ghats & Ganga Aarti' : 'Iconic Forts & Palaces'}
            </h2>
            <p className="text-xs text-[#6E6E73] leading-relaxed">
              {isVaranasi
                ? 'Experience sunrise walks at Assi Ghat, temple heritage around Kashi Vishwanath Dham, and evening Ganga Aarti at Dashashwamedh Ghat.'
                : 'Explore Amber Fort, Hawa Mahal, City Palace, and Jantar Mantar timed for natural light and relaxed pacing.'}
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-[#E8E8E6] space-y-2">
            <Compass className="w-5 h-5 text-[#FF5F1F]" />
            <h2 className="font-serif text-lg font-bold text-[#1D1D1F]">
              {isVaranasi ? 'Banarasi Food & Silk Lanes' : 'Jaipur Food & Heritage Bazaars'}
            </h2>
            <p className="text-xs text-[#6E6E73] leading-relaxed">
              {isVaranasi
                ? 'Sample kachori sabzi, seasonal malaiyo, and tamatar chaat, and visit authentic handloom Banarasi saree weavers.'
                : 'Taste pyaaz kachori, dal baati churma, and ghewar while discovering traditional handicrafts in Johari and Bapu Bazaars.'}
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-[#E8E8E6] space-y-2">
            <ShieldCheck className="w-5 h-5 text-[#FF5F1F]" />
            <h2 className="font-serif text-lg font-bold text-[#1D1D1F]">
              Safe Local Sightseeing
            </h2>
            <p className="text-xs text-[#6E6E73] leading-relaxed">
              Travel together with an identity-verified {city} resident who helps you navigate neighborhoods safely and avoid tourist traps.
            </p>
          </div>
        </section>

        {/* City Attractions */}
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-sans font-bold text-[#1D1D1F]">
            Places to Visit in {city}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {cityDestinations.map((dest) => (
              <DestinationCard key={dest.id} destination={dest} />
            ))}
          </div>
        </section>

        {/* City Travel Buddies */}
        <section className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl sm:text-3xl font-sans font-bold text-[#1D1D1F]">
              Verified {city} Travel Buddies
            </h2>
            <Link to={`/buddies?city=${city}`} className="text-xs font-semibold text-[#FF5F1F] hover:underline">
              View All &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cityBuddies.slice(0, 3).map((buddy) => (
              <BuddyCard key={buddy.id} buddy={buddy} />
            ))}
          </div>
        </section>

        {/* City Travel Guides */}
        <section className="space-y-6">
          <h2 className="text-2xl sm:text-3xl font-sans font-bold text-[#1D1D1F]">
            {city} Travel Guides & Local Articles
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {cityGuides.map((guide) => (
              <Link
                key={guide.slug}
                to={`/travel-guides/${guide.slug}`}
                className="bg-white rounded-3xl border border-[#E8E8E6] overflow-hidden hover-lift flex flex-col"
              >
                <img
                  src={guide.coverImage}
                  alt={guide.imageAlt}
                  className="w-full h-48 object-cover"
                  loading="lazy"
                />
                <div className="p-6 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FF5F1F]">
                      {guide.city} Guide • {guide.readTime}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-[#1D1D1F]">{guide.title}</h3>
                    <p className="text-xs text-[#6E6E73] line-clamp-2">{guide.excerpt}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#1D1D1F] pt-3 inline-flex items-center gap-1">
                    Read Guide <ArrowRight className="w-3.5 h-3.5 text-[#FF5F1F]" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
