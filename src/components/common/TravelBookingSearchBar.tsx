import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapPin, Calendar, Users, Search, Minus, Plus, AlertCircle, ChevronDown } from 'lucide-react';
import { useApp } from '../../context/AppContext';

function formatIsoDate(daysAhead = 0): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  return date.toISOString().split('T')[0];
}

export const TravelBookingSearchBar: React.FC = () => {
  const navigate = useNavigate();
  const { language } = useApp();

  const citySelectRef = useRef<HTMLSelectElement>(null);
  const fromDateRef = useRef<HTMLInputElement>(null);
  const toDateRef = useRef<HTMLInputElement>(null);

  const [todayStr] = useState(() => formatIsoDate(0));

  // Supported cities configured for TravelOnBuddy
  const availableCities = [
    { id: 'varanasi', name: 'Varanasi (Banaras)', state: 'Uttar Pradesh', default: true },
    { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan' },
  ];

  const [selectedCity, setSelectedCity] = useState('Varanasi (Banaras)');
  const [fromDate, setFromDate] = useState(() => formatIsoDate(2));
  const [toDate, setToDate] = useState(() => formatIsoDate(4));
  const [travelers, setTravelers] = useState<number>(2);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Handle from date change & ensure toDate >= fromDate
  const handleFromDateChange = (newFrom: string) => {
    setFromDate(newFrom);
    setValidationError(null);
    if (toDate && newFrom > toDate) {
      setToDate(newFrom);
    }
  };

  // Handle to date change
  const handleToDateChange = (newTo: string) => {
    if (fromDate && newTo < fromDate) {
      setValidationError(
        language === 'HI'
          ? 'वापसी तिथि प्रस्थान तिथि से पहले नहीं हो सकती।'
          : 'To Date must be on or after From Date.'
      );
      return;
    }
    setValidationError(null);
    setToDate(newTo);
  };

  // Traveler increment/decrement (min 1, max 20)
  const decrementTravelers = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (travelers > 1) {
      setTravelers(travelers - 1);
    }
  };

  const incrementTravelers = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (travelers < 20) {
      setTravelers(travelers + 1);
    }
  };

  const openDatePicker = (input: HTMLInputElement | null) => {
    if (!input) return;
    input.focus();
    const pickerInput = input as HTMLInputElement & { showPicker?: () => void };
    if (typeof pickerInput.showPicker === 'function') {
      try {
        pickerInput.showPicker();
      } catch {
        // Fallback already focused for browsers disallowing programmatic showPicker
      }
    }
  };

  // Search submission
  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedCity) {
      setValidationError(
        language === 'HI' ? 'कृपया गंतव्य शहर चुनें।' : 'Please select a destination city.'
      );
      return;
    }

    if (!fromDate) {
      setValidationError(
        language === 'HI' ? 'कृपया आरंभ तिथि चुनें।' : 'Please select a travel start date.'
      );
      return;
    }

    if (!toDate) {
      setValidationError(
        language === 'HI' ? 'कृपया समाप्ति तिथि चुनें।' : 'Please select a travel end date.'
      );
      return;
    }

    if (fromDate > toDate) {
      setValidationError(
        language === 'HI'
          ? 'वापसी तिथि प्रस्थान तिथि से बाद की होनी चाहिए।'
          : 'End date must be equal to or after start date.'
      );
      return;
    }

    if (travelers < 1) {
      setValidationError(
        language === 'HI' ? 'कम से कम 1 यात्री होना चाहिए।' : 'At least 1 traveler required.'
      );
      return;
    }

    setValidationError(null);

    // Transfer search details to existing Buddies discovery / booking journey
    const params = new URLSearchParams({
      city: selectedCity,
      destination: selectedCity,
      date: fromDate,
      startDate: fromDate,
      endDate: toDate,
      travelers: travelers.toString(),
    });

    navigate(`/buddies?${params.toString()}`);
  };

  const fieldBaseClasses =
    'box-border h-[60px] xl:h-[62px] w-full min-w-0 flex items-center gap-2.5 lg:gap-2 xl:gap-3 px-3 lg:px-2.5 xl:px-4 rounded-2xl lg:rounded-full bg-[#FAFAF8]/70 lg:bg-transparent hover:bg-[#FAFAF8] border border-[#E8E8E6]/70 lg:border-transparent hover:border-[#E8E8E6] transition-colors duration-200 group';

  const iconBadgeClasses =
    'w-9 h-9 lg:w-8 lg:h-8 xl:w-10 xl:h-10 rounded-full bg-[#FFF7ED] flex items-center justify-center text-[#FF5F1F] shrink-0 transition-transform duration-200 group-hover:scale-105';

  const labelClasses =
    'text-[10px] font-bold uppercase tracking-wider text-[#86868B] block leading-none mb-1 whitespace-nowrap truncate';

  const dividerClasses =
    'hidden lg:block w-px h-8 bg-[#E8E8E6] self-center justify-self-center';

  return (
    <div className="w-full max-w-[1320px] mx-auto mt-8 sm:mt-10 animate-fade-up delay-250 min-w-0">
      {validationError && (
        <div className="mb-3 px-4 py-2.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-600 flex items-center justify-center gap-2 max-w-md mx-auto">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Main Pill Bar: Responsive Grid with equal-height sections & calibrated 22/19/19/20/15 widths */}
      <form
        onSubmit={handleSearchSubmit}
        className="box-border w-full bg-white rounded-3xl lg:rounded-full p-2.5 sm:p-3 lg:p-2 border border-[#E8E8E6] shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] transition-shadow duration-300 grid grid-cols-1 md:grid-cols-6 lg:grid-cols-[minmax(204px,22fr)_1px_minmax(0,19fr)_1px_minmax(0,19fr)_1px_minmax(0,20fr)_minmax(152px,15fr)] xl:grid-cols-[minmax(0,22fr)_1px_minmax(0,19fr)_1px_minmax(0,19fr)_1px_minmax(0,20fr)_minmax(168px,15fr)] items-center gap-2 lg:gap-x-1 xl:gap-x-1.5"
      >
        {/* SECTION 1: CITY / DESTINATION */}
        <div
          onClick={() => citySelectRef.current?.focus()}
          className={`md:col-span-2 lg:col-span-1 cursor-pointer ${fieldBaseClasses}`}
        >
          <div className={iconBadgeClasses}>
            <MapPin className="w-4 h-4" />
          </div>
          <div className="text-left flex-1 min-w-0 flex flex-col justify-center">
            <label htmlFor="hero-search-city" className={`${labelClasses} cursor-pointer`}>
              {language === 'HI' ? 'शहर / गंतव्य' : 'City / Destination'}
            </label>
            <div className="relative flex items-center h-5 min-w-0">
              <select
                id="hero-search-city"
                ref={citySelectRef}
                value={selectedCity}
                onChange={(e) => {
                  setSelectedCity(e.target.value);
                  setValidationError(null);
                }}
                className="w-full h-5 bg-transparent text-[13px] xl:text-sm font-semibold text-[#1D1D1F] focus:outline-none cursor-pointer appearance-none pr-5 xl:pr-6 leading-none truncate"
              >
                {availableCities.map((city) => (
                  <option key={city.id} value={city.name} className="text-[#1D1D1F] py-1">
                    {city.name}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#86868B] pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 shrink-0" />
            </div>
          </div>
        </div>

        {/* Vertical Separator 1 */}
        <div aria-hidden="true" className={dividerClasses} />

        {/* SECTION 2: FROM DATE */}
        <div
          onClick={() => openDatePicker(fromDateRef.current)}
          className={`md:col-span-2 lg:col-span-1 cursor-pointer ${fieldBaseClasses}`}
        >
          <div className={iconBadgeClasses}>
            <Calendar className="w-4 h-4" />
          </div>
          <div className="text-left flex-1 min-w-0 flex flex-col justify-center">
            <label htmlFor="hero-search-from-date" className={`${labelClasses} cursor-pointer`}>
              {language === 'HI' ? 'प्रस्थान तिथि' : 'From Date'}
            </label>
            <div className="h-5 flex items-center min-w-0">
              <input
                id="hero-search-from-date"
                ref={fromDateRef}
                type="date"
                min={todayStr}
                value={fromDate}
                onChange={(e) => handleFromDateChange(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="w-full min-w-0 h-5 p-0 m-0 border-0 bg-transparent text-[13px] xl:text-sm font-semibold text-[#1D1D1F] focus:outline-none cursor-pointer leading-none [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 [&::-webkit-calendar-picker-indicator]:hover:opacity-100"
              />
            </div>
          </div>
        </div>

        {/* Vertical Separator 2 */}
        <div aria-hidden="true" className={dividerClasses} />

        {/* SECTION 3: TO DATE */}
        <div
          onClick={() => openDatePicker(toDateRef.current)}
          className={`md:col-span-2 lg:col-span-1 cursor-pointer ${fieldBaseClasses}`}
        >
          <div className={iconBadgeClasses}>
            <Calendar className="w-4 h-4" />
          </div>
          <div className="text-left flex-1 min-w-0 flex flex-col justify-center">
            <label htmlFor="hero-search-to-date" className={`${labelClasses} cursor-pointer`}>
              {language === 'HI' ? 'वापसी तिथि' : 'To Date'}
            </label>
            <div className="h-5 flex items-center min-w-0">
              <input
                id="hero-search-to-date"
                ref={toDateRef}
                type="date"
                min={fromDate || todayStr}
                value={toDate}
                onChange={(e) => handleToDateChange(e.target.value)}
                onClick={(e) => e.stopPropagation()}
                className="w-full min-w-0 h-5 p-0 m-0 border-0 bg-transparent text-[13px] xl:text-sm font-semibold text-[#1D1D1F] focus:outline-none cursor-pointer leading-none [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-75 [&::-webkit-calendar-picker-indicator]:hover:opacity-100"
              />
            </div>
          </div>
        </div>

        {/* Vertical Separator 3 */}
        <div aria-hidden="true" className={dividerClasses} />

        {/* SECTION 4: TRAVELERS */}
        <div className={`md:col-span-3 lg:col-span-1 justify-between cursor-default ${fieldBaseClasses}`}>
          <div className="flex items-center gap-2.5 lg:gap-2 xl:gap-3 min-w-0 flex-1">
            <div className={iconBadgeClasses}>
              <Users className="w-4 h-4" />
            </div>
            <div className="text-left min-w-0 flex-1 flex flex-col justify-center">
              <span id="hero-search-travelers-label" className={labelClasses}>
                {language === 'HI' ? 'यात्री संख्या' : 'Travelers'}
              </span>
              <span
                aria-labelledby="hero-search-travelers-label"
                className="h-5 flex items-center text-[13px] xl:text-sm font-semibold text-[#1D1D1F] leading-none whitespace-nowrap"
              >
                {travelers}{' '}
                {travelers === 1
                  ? language === 'HI'
                    ? 'व्यक्ति'
                    : 'Person'
                  : language === 'HI'
                  ? 'व्यक्ति'
                  : 'Persons'}
              </span>
            </div>
          </div>

          {/* Stepper Controls (- and +) aligned horizontally */}
          <div className="flex items-center gap-0.5 shrink-0 bg-[#F5F5F3] p-0.5 rounded-full border border-[#E8E8E6]">
            <button
              type="button"
              onClick={decrementTravelers}
              disabled={travelers <= 1}
              aria-label="Decrease travelers"
              className={`w-6 h-6 xl:w-7 xl:h-7 rounded-full flex items-center justify-center transition-all ${
                travelers <= 1
                  ? 'text-[#86868B]/30 cursor-not-allowed'
                  : 'text-[#1D1D1F] hover:bg-white hover:shadow-2xs active:scale-90 cursor-pointer'
              }`}
              title="Decrease travelers"
            >
              <Minus className="w-3 h-3 xl:w-3.5 xl:h-3.5 stroke-[2.5]" />
            </button>

            <span className="text-xs font-bold text-[#1D1D1F] w-5 text-center tabular-nums select-none">
              {travelers}
            </span>

            <button
              type="button"
              onClick={incrementTravelers}
              disabled={travelers >= 20}
              aria-label="Increase travelers"
              className={`w-6 h-6 xl:w-7 xl:h-7 rounded-full flex items-center justify-center transition-all ${
                travelers >= 20
                  ? 'text-[#86868B]/30 cursor-not-allowed'
                  : 'text-[#1D1D1F] hover:bg-white hover:shadow-2xs active:scale-90 cursor-pointer'
              }`}
              title="Increase travelers"
            >
              <Plus className="w-3 h-3 xl:w-3.5 xl:h-3.5 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* SECTION 5: FIND YOUR BUDDY CTA BUTTON */}
        <button
          type="submit"
          className="md:col-span-3 lg:col-span-1 box-border w-full h-[60px] xl:h-[62px] px-4 xl:px-5 rounded-2xl lg:rounded-full bg-[#FF5F1F] hover:bg-[#EC5800] text-white text-[13px] xl:text-sm font-semibold tracking-wide transition-all duration-300 shadow-[0_4px_14px_rgba(255,95,31,0.35)] hover:shadow-[0_6px_20px_rgba(255,95,31,0.45)] active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer btn-press whitespace-nowrap"
        >
          <Search className="w-4 h-4 stroke-[2.5] shrink-0" />
          <span>{language === 'HI' ? 'अपनी यात्रा खोजें' : 'Find Your Buddy'}</span>
        </button>
      </form>
    </div>
  );
};
