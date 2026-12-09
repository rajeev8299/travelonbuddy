import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Calendar, Clock } from 'lucide-react';
import { TRAVEL_GUIDES_DATA } from '../../data/travelGuidesData';
import { useApp } from '../../context/AppContext';
import { applyContextualImageFallback } from '../../components/common/ProgressiveImage';

export const TravelGuidesPage: React.FC<{ filterCity?: 'Varanasi' | 'Jaipur' }> = ({ filterCity }) => {
  const { slug } = useParams<{ slug?: string }>();
  const { language, getManagedImage } = useApp();

  // Check if slug is a city filter (/travel-guides/varanasi or /travel-guides/jaipur)
  const resolvedCityFilter: 'Varanasi' | 'Jaipur' | undefined =
    filterCity ||
    (slug?.toLowerCase() === 'varanasi'
      ? 'Varanasi'
      : slug?.toLowerCase() === 'jaipur'
      ? 'Jaipur'
      : undefined);

  // If slug matches an article, render Article Detail view
  const article = slug && !resolvedCityFilter
    ? TRAVEL_GUIDES_DATA.find((g) => g.slug === slug)
    : undefined;

  if (article) {
    return (
      <div className="bg-[#FAFAF8] min-h-screen py-12 sm:py-16">
        <article className="layout-container max-w-4xl mx-auto space-y-8">
          <Link
            to={`/travel-guides/${article.city.toLowerCase()}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6E6E73] hover:text-[#1D1D1F]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to {article.city} Travel Guides</span>
          </Link>

          <header className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#6E6E73]">
              <span className="px-3 py-1 rounded-full bg-[#FFF7ED] text-[#FF5F1F] font-bold">
                {article.city} Local Guide
              </span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> Updated {article.updatedAt}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" /> {article.readTime}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-sans font-extrabold tracking-tight text-[#1D1D1F] leading-tight">
              {language === 'HI' ? article.titleHi : article.title}
            </h1>
            <p className="text-base text-[#6E6E73] leading-relaxed">{article.excerpt}</p>
          </header>

          <div className="w-full min-w-0 aspect-[16/9] rounded-3xl overflow-hidden border border-[#E8E8E6] bg-white">
            <img
              src={getManagedImage(`guides.${article.slug}`, article.coverImage).url}
              alt={article.imageAlt}
              width="1200"
              height="675"
              decoding="async"
              onError={(e) => applyContextualImageFallback(e, {
                city: article.city,
                subject: article.title,
              })}
              className="w-full h-full object-cover object-center"
            />
          </div>

          <div className="bg-white rounded-3xl p-6 sm:p-10 border border-[#E8E8E6] space-y-8">
            {article.sections.map((sec) => (
              <section key={sec.heading} className="space-y-2.5">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#1D1D1F]">
                  {sec.heading}
                </h2>
                <p className="text-sm sm:text-base text-[#6E6E73] leading-relaxed">{sec.body}</p>
              </section>
            ))}

            <div className="pt-6 border-t border-[#E8E8E6] space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#86868B]">
                Related TravelOnBuddy Links
              </h3>
              <div className="flex flex-wrap gap-2.5">
                {article.relatedLinks.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="px-4 py-2 rounded-full bg-[#FAFAF8] border border-[#E8E8E6] text-xs font-semibold text-[#1D1D1F] hover:border-[#FF5F1F] hover:text-[#FF5F1F] inline-flex items-center gap-1.5 transition"
                  >
                    <span>{link.label}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </article>
      </div>
    );
  }

  const visibleGuides = resolvedCityFilter
    ? TRAVEL_GUIDES_DATA.filter((g) => g.city === resolvedCityFilter)
    : TRAVEL_GUIDES_DATA;

  return (
    <div className="bg-[#FAFAF8] min-h-screen py-12 sm:py-16">
      <div className="layout-container space-y-12">
        <header className="max-w-3xl mx-auto text-center space-y-4">
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF5F1F] block">
            Travel Guides
          </span>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-sans font-bold tracking-tight text-[#1D1D1F] leading-[1.1]">
            {resolvedCityFilter
              ? `${resolvedCityFilter} Travel Notes`
              : 'Varanasi & Jaipur Guides'}
          </h1>
          <p className="text-sm sm:text-base text-[#6E6E73] font-light leading-relaxed max-w-xl mx-auto">
            Practical local notes on ghats, forts, food, and etiquette.
          </p>

          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Link
              to="/travel-guides"
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                !resolvedCityFilter
                  ? 'bg-[#FF5F1F] text-white border-[#FF5F1F]'
                  : 'bg-white text-[#1D1D1F] border-[#E8E8E6]'
              }`}
            >
              All Guides
            </Link>
            <Link
              to="/travel-guides/varanasi"
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                resolvedCityFilter === 'Varanasi'
                  ? 'bg-[#FF5F1F] text-white border-[#FF5F1F]'
                  : 'bg-white text-[#1D1D1F] border-[#E8E8E6]'
              }`}
            >
              Varanasi Guides
            </Link>
            <Link
              to="/travel-guides/jaipur"
              className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
                resolvedCityFilter === 'Jaipur'
                  ? 'bg-[#FF5F1F] text-white border-[#FF5F1F]'
                  : 'bg-white text-[#1D1D1F] border-[#E8E8E6]'
              }`}
            >
              Jaipur Guides
            </Link>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
          {visibleGuides.map((guide) => (
            <Link
              key={guide.slug}
              to={`/travel-guides/${guide.slug}`}
              className="w-full min-w-0 bg-white rounded-3xl border border-[#E8E8E6] overflow-hidden hover-lift flex flex-col"
            >
              <div className="aspect-[16/10] w-full min-w-0 overflow-hidden bg-[#F5F5F3]">
                <img
                  src={getManagedImage(`guides.${guide.slug}`, guide.coverImage).url}
                  alt={guide.imageAlt}
                  width="600"
                  height="375"
                  onError={(e) => applyContextualImageFallback(e, {
                    city: guide.city,
                    subject: guide.title,
                  })}
                  className="w-full h-full object-cover object-center"
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-[#FF5F1F]">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" /> {guide.city}
                    </span>
                    <span className="text-[#86868B]">{guide.readTime}</span>
                  </div>
                  <h2 className="font-serif text-xl font-bold text-[#1D1D1F]">{guide.title}</h2>
                  <p className="text-xs text-[#6E6E73] leading-relaxed line-clamp-3">{guide.excerpt}</p>
                </div>
                <span className="text-xs font-semibold text-[#1D1D1F] pt-2 inline-flex items-center gap-1">
                  Read Full Guide <ArrowRight className="w-3.5 h-3.5 text-[#FF5F1F]" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
};
