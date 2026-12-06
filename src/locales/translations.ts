export type Language = 'EN' | 'HI';

export interface Translations {
  common: {
    brandName: string;
    brandSuffix: string;
    tagline: string;
    login: string;
    logout: string;
    register: string;
    bookBuddy: string;
    book: string;
    viewDetails: string;
    explore: string;
    exploreMore: string;
    findBuddy: string;
    all: string;
    submit: string;
    cancel: string;
    save: string;
    back: string;
    next: string;
    loading: string;
    success: string;
    error: string;
    perHour: string;
    verified: string;
    trips: string;
    reviews: string;
    rating: string;
    duration: string;
    groupSize: string;
    placesCovered: string;
    included: string;
    notIncluded: string;
    stepOf: string;
  };
  navbar: {
    home: string;
    explore: string;
    findBuddy: string;
    experiences: string;
    packages: string;
    events: string;
    safety: string;
    about: string;
    contact: string;
    dashboard: string;
    switchLanguage: string;
  };
  hero: {
    eyebrow: string;
    headlinePart1: string;
    headlinePart2: string;
    subheadline: string;
    findBuddyBtn: string;
    exploreBtn: string;
    photoCaption: string;
  };
  intro: {
    eyebrow: string;
    titlePart1: string;
    titlePart2: string;
    description: string;
    pillar1Title: string;
    pillar1Desc: string;
    pillar2Title: string;
    pillar2Desc: string;
    pillar3Title: string;
    pillar3Desc: string;
  };
  howItWorks: {
    eyebrow: string;
    title: string;
    subtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
  };
  destinations: {
    eyebrow: string;
    title: string;
    subtitle: string;
    viewAll: string;
    searchPlaceholder: string;
    noDestinationsFound: string;
    resetFilters: string;
    highlightsIncluded: string;
    exploreWithBuddy: string;
    suggestedDuration: string;
    bestTime: string;
    location: string;
    availableExperiences: string;
  };
  buddies: {
    eyebrow: string;
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allGenders: string;
    femaleOnly: string;
    maleOnly: string;
    allLanguages: string;
    noBuddiesFound: string;
    resetFilters: string;
    bookThisBuddy: string;
    yearsExp: string;
    nativeOf: string;
    speaks: string;
    hourlyRate: string;
    halfDayRate: string;
    fullDayRate: string;
    reviewsTitle: string;
    availability: string;
    availableSlots: string;
  };
  experiences: {
    eyebrow: string;
    title: string;
    subtitle: string;
    bookCompanionForExp: string;
    bookExperience: string;
    withVerifiedCompanion: string;
  };
  packages: {
    eyebrow: string;
    title: string;
    subtitle: string;
    mostPopular: string;
    partySize: string;
    honorarium: string;
    bookPackage: string;
  };
  events: {
    eyebrow: string;
    title: string;
    subtitle: string;
    description: string;
    viewAll: string;
    planMyVisit: string;
    viewDetails: string;
    allCities: string;
    varanasi: string;
    jaipur: string;
    allCategories: string;
    confirmed: string;
    tentative: string;
    datesTBA: string;
    lastVerified: string;
    venue: string;
    dates: string;
    culturalSignificance: string;
    whatToExperience: string;
    importantGuidelines: string;
    findCompanionForEvent: string;
    relatedPackages: string;
    noEventsFound: string;
    resetFilters: string;
    ongoing: string;
    upcoming: string;
    pastArchive: string;
    cancelled: string;
    dateShifted: string;
    officialSource: string;
  };
  testimonials: {
    eyebrow: string;
    title: string;
    subtitle: string;
  };
  faq: {
    eyebrow: string;
    title: string;
    subtitle: string;
    allFaqs: string;
  };
  footer: {
    brandDesc: string;
    exploreTitle: string;
    platformTitle: string;
    connectTitle: string;
    legalTitle: string;
    rights: string;
    privacy: string;
    terms: string;
    cancellation: string;
    safetyTrust: string;
  };
  booking: {
    title: string;
    subtitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    step4Title: string;
    step4Desc: string;
    step5Title: string;
    step5Desc: string;
    step6Title: string;
    step6Desc: string;
    step7Title: string;
    step7Desc: string;
    travelerName: string;
    travelerEmail: string;
    travelerPhone: string;
    travelDate: string;
    preferredTime: string;
    travelPartySize: string;
    duration: string;
    pickupLocation: string;
    pickupPlaceholder: string;
    specialRequests: string;
    priceSummary: string;
    baseRate: string;
    serviceFee: string;
    totalAmount: string;
    submitRequest: string;
    confirmationTitle: string;
    bookingRef: string;
    status: string;
    trackInDashboard: string;
  };
  auth: {
    welcome: string;
    loginDesc: string;
    emailLabel: string;
    passwordLabel: string;
    forgotPassword: string;
    signInBtn: string;
    demoNote: string;
    noAccount: string;
    registerHere: string;
    joinTitle: string;
    joinDesc: string;
    iAmTraveler: string;
    iAmTravelerDesc: string;
    becomeBuddy: string;
    becomeBuddyDesc: string;
    fullName: string;
    phoneLabel: string;
    createAccountBtn: string;
    haveAccount: string;
  };
  dashboard: {
    overview: string;
    myRequests: string;
    myBookings: string;
    myAssignments: string;
    profile: string;
    settings: string;
    support: string;
    notifications: string;
    history: string;
    availability: string;
    acceptAssignment: string;
    declineAssignment: string;
    manageBookings: string;
    status: string;
    companion: string;
    traveler: string;
    action: string;
  };
}

export const translations: Record<Language, Translations> = {
  EN: {
    common: {
      brandName: 'TravelOn',
      brandSuffix: 'Buddies',
      tagline: 'Varanasi & Sacred India Companions',
      login: 'Login',
      logout: 'Logout',
      register: 'Register',
      bookBuddy: 'Book a Buddy',
      book: 'Book',
      viewDetails: 'View Details',
      explore: 'Explore',
      exploreMore: 'Explore More',
      findBuddy: 'Find Your Travel Buddy',
      all: 'All',
      submit: 'Submit Request',
      cancel: 'Cancel',
      save: 'Save Changes',
      back: 'Back',
      next: 'Next Step',
      loading: 'Loading...',
      success: 'Success',
      error: 'Error',
      perHour: 'per hour',
      verified: 'Verified Buddy',
      trips: 'trips',
      reviews: 'reviews',
      rating: 'Rating',
      duration: 'Duration',
      groupSize: 'Party Size',
      placesCovered: 'Places Covered',
      included: 'Included',
      notIncluded: 'Payable at actuals',
      stepOf: 'Step',
    },
    navbar: {
      home: 'Home',
      explore: 'Explore Banaras',
      findBuddy: 'Find a Buddy',
      experiences: 'Experiences',
      packages: 'Packages',
      events: 'Festivals & Events',
      safety: 'Safety & Trust',
      about: 'About',
      contact: 'Contact',
      dashboard: 'Dashboard',
      switchLanguage: 'हिंदी',
    },
    hero: {
      eyebrow: 'Varanasi & Jaipur',
      headlinePart1: 'Travel Together.',
      headlinePart2: 'Travel Safer.',
      subheadline: 'Explore Varanasi and Jaipur with a trusted local.',
      findBuddyBtn: 'Find Your Travel Buddy',
      exploreBtn: 'Explore More',
      photoCaption: 'Dashashwamedh Ghat, Varanasi',
    },
    intro: {
      eyebrow: 'Why TravelOnBuddy',
      titlePart1: 'See the city like a local.',
      titlePart2: 'At your own pace.',
      description: 'Walk through Varanasi and Jaipur with a verified resident—no scripted tours, no commission stops.',
      pillar1Title: 'No Tourist Traps',
      pillar1Desc: 'Morning boat rides, quiet shrines, and local food spots without commission stops.',
      pillar2Title: 'Verified Locals',
      pillar2Desc: 'Students, historians, and residents who know their city well.',
      pillar3Title: 'Your Own Pace',
      pillar3Desc: 'Stop for chai, photos, or rest whenever you like.',
    },
    howItWorks: {
      eyebrow: 'How It Works',
      title: 'Four Simple Steps',
      subtitle: '',
      step1Title: 'Pick a City',
      step1Desc: 'Ghats, forts, silk looms, or street food.',
      step2Title: 'Choose a Buddy',
      step2Desc: 'Filter by language, city, and interests.',
      step3Title: 'Set Your Schedule',
      step3Desc: 'Pick your date, hours, and group size.',
      step4Title: 'Explore Together',
      step4Desc: 'Meet your buddy and start walking.',
    },
    destinations: {
      eyebrow: 'Destinations',
      title: 'Places to Visit',
      subtitle: 'Varanasi and Jaipur, beyond the guidebook.',
      viewAll: 'View all destinations',
      searchPlaceholder: 'Search ghats, temples, foods or heritage...',
      noDestinationsFound: 'No destinations found matching your criteria.',
      resetFilters: 'Reset Filters',
      highlightsIncluded: 'Highlights included:',
      exploreWithBuddy: 'Explore with a Buddy',
      suggestedDuration: 'Suggested Duration',
      bestTime: 'Best Time to Visit',
      location: 'Location',
      availableExperiences: 'Available Experiences',
    },
    buddies: {
      eyebrow: 'Local Companions',
      title: 'Find a Local Buddy',
      subtitle: 'Verified residents in Varanasi and Jaipur.',
      searchPlaceholder: 'Search companion by name, language, or specialty...',
      allGenders: 'All Genders',
      femaleOnly: 'Female Companions Only',
      maleOnly: 'Male Companions Only',
      allLanguages: 'All Languages',
      noBuddiesFound: 'No buddies match your search criteria.',
      resetFilters: 'Reset Filters',
      bookThisBuddy: 'Book This Buddy',
      yearsExp: 'years experience',
      nativeOf: 'Native of',
      speaks: 'Speaks',
      hourlyRate: 'Hourly Rate',
      halfDayRate: 'Half-Day Rate',
      fullDayRate: 'Full-Day Rate',
      reviewsTitle: 'Traveler Reviews & Feedback',
      availability: 'Availability & Slots',
      availableSlots: 'Available Time Slots',
    },
    experiences: {
      eyebrow: 'Experiences',
      title: 'Food & Experiences',
      subtitle: 'Walks, morning rituals, and local food.',
      bookCompanionForExp: 'Book Companion for this Experience',
      bookExperience: 'Book Experience',
      withVerifiedCompanion: 'With verified companion',
    },
    packages: {
      eyebrow: 'Pricing',
      title: 'Simple Packages',
      subtitle: 'Clear rates with no hidden fees.',
      mostPopular: 'Most Popular',
      partySize: 'Party Size',
      honorarium: 'companion honorarium',
      bookPackage: 'Book Package',
    },
    events: {
      eyebrow: 'Calendar',
      title: 'Festivals & Events',
      subtitle: 'Upcoming celebrations in Varanasi and Jaipur.',
      description: 'Discover what’s happening in your destination and plan your journey around the celebrations.',
      viewAll: 'Explore All Festivals & Events',
      planMyVisit: 'Plan My Visit',
      viewDetails: 'View Details',
      allCities: 'All Cities',
      varanasi: 'Varanasi (Banaras)',
      jaipur: 'Jaipur',
      allCategories: 'All Categories',
      confirmed: 'Confirmed',
      tentative: 'Tentative',
      datesTBA: 'Dates To Be Announced',
      lastVerified: 'Last Verified',
      venue: 'Venue',
      dates: 'Dates',
      culturalSignificance: 'Cultural Significance',
      whatToExperience: 'What Visitors Can Experience',
      importantGuidelines: 'Important Visitor Guidelines',
      findCompanionForEvent: 'Find a Buddy for this Festival',
      relatedPackages: 'Suggested Travel Packages',
      noEventsFound: 'No upcoming festivals found matching your criteria',
      resetFilters: 'Reset Filters',
      ongoing: 'Ongoing Today',
      upcoming: 'Upcoming',
      pastArchive: 'Past Events Archive',
      cancelled: 'Cancelled',
      dateShifted: 'Dates Rescheduled by Authority',
      officialSource: 'Official Tourism Source',
    },
    testimonials: {
      eyebrow: 'Reviews',
      title: 'What Travelers Say',
      subtitle: '',
    },
    faq: {
      eyebrow: 'FAQ',
      title: 'Common Questions',
      subtitle: '',
      allFaqs: 'All Questions',
    },
    footer: {
      brandDesc: 'Experience the ancient rhythms, ghats, and spiritual alleyways of Varanasi alongside cultured, verified local companions.',
      exploreTitle: 'Explore Banaras',
      platformTitle: 'Platform',
      connectTitle: 'Connect',
      legalTitle: 'Legal & Policies',
      rights: 'TravelOnBuddy. All rights reserved. Made with devotion in Kashi.',
      privacy: 'Privacy Policy',
      terms: 'Terms of Service',
      cancellation: 'Cancellation Policy',
      safetyTrust: 'Safety & Trust',
    },
    booking: {
      title: 'Book a Buddy',
      subtitle: 'Pick your dates, city, and companion.',
      step1Title: 'Selected Travel Companion',
      step1Desc: 'Review your selected local Varanasi buddy and their verified credentials.',
      step2Title: 'Travel Dates & Schedule',
      step2Desc: 'When would you like to explore Varanasi together?',
      step3Title: 'Select Duration Tier',
      step3Desc: 'Choose how long you would like your companion accompanied.',
      step4Title: 'Party Size & Guests',
      step4Desc: 'How many travelers will be accompanying you on this tour?',
      step5Title: 'Ghats & Preferred Highlights',
      step5Desc: 'Select specific places you wish to visit with your companion.',
      step6Title: 'Pickup Point & Preferences',
      step6Desc: 'Provide your hotel or rendezvous landmark in Varanasi.',
      step7Title: 'Review & Price Breakdown',
      step7Desc: 'Review verified pricing before sending your request to operations.',
      travelerName: 'Full Legal Name',
      travelerEmail: 'Email Address',
      travelerPhone: 'Mobile / WhatsApp Number',
      travelDate: 'Tour Date',
      preferredTime: 'Starting Time',
      travelPartySize: 'Number of Travelers',
      duration: 'Duration Tier',
      pickupLocation: 'Varanasi Meeting / Pickup Location',
      pickupPlaceholder: 'e.g. Hotel Taj Ganges, Assi Ghat steps, or Godowlia Crossing',
      specialRequests: 'Special Requests / Dietary / Elder notes',
      priceSummary: 'Verified Price Breakdown',
      baseRate: 'Companion Base Honorarium',
      serviceFee: 'Platform Coordination & Safety Fee',
      totalAmount: 'Total Estimated Amount',
      submitRequest: 'Submit Booking Request',
      confirmationTitle: 'Booking Request Submitted Successfully!',
      bookingRef: 'Booking Reference Number',
      status: 'Current Status',
      trackInDashboard: 'Track in Traveler Dashboard',
    },
    auth: {
      welcome: 'Sign In',
      loginDesc: 'Access your bookings and messages.',
      emailLabel: 'Email Address',
      passwordLabel: 'Password',
      forgotPassword: 'Forgot?',
      signInBtn: 'Sign In to Your Account',
      demoNote: 'Demonstration Mode Active: Test with traveler@example.com, anand.shukla@buddy.com, or admin@travelonbuddy.com.',
      noAccount: "Don't have an account?",
      registerHere: 'Register here',
      joinTitle: 'Create an Account',
      joinDesc: 'Book verified local buddies in Varanasi and Jaipur.',
      iAmTraveler: 'I am a Traveler',
      iAmTravelerDesc: 'Looking for a verified Varanasi companion',
      becomeBuddy: 'Become a Buddy',
      becomeBuddyDesc: 'Local Varanasi host, scholar or storyteller',
      fullName: 'Full Legal Name',
      phoneLabel: 'Mobile Number',
      createAccountBtn: 'Create Account',
      haveAccount: 'Already have an account?',
    },
    dashboard: {
      overview: 'Overview',
      myRequests: 'My Travel Requests',
      myBookings: 'My Bookings',
      myAssignments: 'Assigned Tours',
      profile: 'Profile Details',
      settings: 'Settings',
      support: 'Helpdesk Support',
      notifications: 'Notifications',
      history: 'Trip History',
      availability: 'Manage Calendar',
      acceptAssignment: 'Accept Assignment',
      declineAssignment: 'Decline',
      manageBookings: 'Manage',
      status: 'Status',
      companion: 'Companion',
      traveler: 'Traveler',
      action: 'Action',
    },
  },
  HI: {
    common: {
      brandName: 'TravelOn',
      brandSuffix: 'Buddies',
      tagline: 'वाराणसी एवं पवित्र भारत के स्थानीय साथी',
      login: 'लॉग इन',
      logout: 'लॉग आउट',
      register: 'पंजीकरण',
      bookBuddy: 'ट्रैवल बडी बुक करें',
      book: 'बुक करें',
      viewDetails: 'विवरण देखें',
      explore: 'एक्सप्लोर करें',
      exploreMore: 'और जानें',
      findBuddy: 'अपना ट्रैवल बडी खोजें',
      all: 'सभी',
      submit: 'अनुरोध भेजें',
      cancel: 'रद्द करें',
      save: 'परिवर्तन सहेजें',
      back: 'पीछे',
      next: 'अगला चरण',
      loading: 'लोड हो रहा है...',
      success: 'सफल',
      error: 'त्रुटि',
      perHour: 'प्रति घंटा',
      verified: 'सत्यापित बडी',
      trips: 'यात्राएं',
      reviews: 'समीक्षाएं',
      rating: 'रेटिंग',
      duration: 'अवधि',
      groupSize: 'यात्रियों की संख्या',
      placesCovered: 'शामिल स्थल',
      included: 'शामिल',
      notIncluded: 'वास्तविक खर्च पर देय',
      stepOf: 'चरण',
    },
    navbar: {
      home: 'होम',
      explore: 'बनारस एक्सप्लोर करें',
      findBuddy: 'ट्रैवल बडी खोजें',
      experiences: 'अनुभव',
      packages: 'टूर पैकेज',
      events: 'त्योहार एवं उत्सव',
      safety: 'सुरक्षा एवं विश्वास',
      about: 'हमारे बारे में',
      contact: 'संपर्क करें',
      dashboard: 'डैशबोर्ड',
      switchLanguage: 'English',
    },
    hero: {
      eyebrow: 'वाराणसी और जयपुर',
      headlinePart1: 'सुरक्षित यात्रा।',
      headlinePart2: 'खुली खोज।',
      subheadline: 'एक विश्वसनीय स्थानीय साथी के साथ वाराणसी और जयपुर घूमने का सहज अनुभव।',
      findBuddyBtn: 'अपना ट्रैवल बडी खोजें',
      exploreBtn: 'और जानें',
      photoCaption: 'दशाश्वमेध घाट, वाराणसी',
    },
    intro: {
      eyebrow: 'TravelOnBuddy क्यों',
      titlePart1: 'शहर को स्थानीय की तरह देखें।',
      titlePart2: 'अपनी गति से।',
      description: 'वाराणसी और जयपुर में एक सत्यापित निवासी के साथ घूमें—बिना किसी तय स्क्रिप्ट या कमीशन स्टॉप के।',
      pillar1Title: 'कोई कमीशन स्टॉप नहीं',
      pillar1Desc: 'सुबह की नाव की सवारी, शांत मंदिर और स्थानीय स्वाद बिना किसी व्यावसायिक दबाव के।',
      pillar2Title: 'सत्यापित स्थानीय साथी',
      pillar2Desc: 'छात्र, इतिहासकार और स्थानीय निवासी जो अपने शहर को अच्छी तरह जानते हैं।',
      pillar3Title: 'आपकी अपनी गति',
      pillar3Desc: 'चाय, फोटो या आराम के लिए जब चाहें रुकें।',
    },
    howItWorks: {
      eyebrow: 'प्रक्रिया',
      title: 'चार सरल चरण',
      subtitle: '',
      step1Title: 'शहर चुनें',
      step1Desc: 'घाट, किले, बुनकर गलियां या स्थानीय भोजन।',
      step2Title: 'साथी चुनें',
      step2Desc: 'भाषा, शहर और रुचि के अनुसार खोजें।',
      step3Title: 'समय तय करें',
      step3Desc: 'तारीख, घंटे और यात्रियों की संख्या चुनें।',
      step4Title: 'साथ घूमें',
      step4Desc: 'अपने साथी से मिलें और शहर देखें।',
    },
    destinations: {
      eyebrow: 'गंतव्य',
      title: 'दर्शनीय स्थल',
      subtitle: 'गाइडबुक से आगे, वाराणसी और जयपुर।',
      viewAll: 'सभी गंतव्य देखें',
      searchPlaceholder: 'घाट, मंदिर, खान-पान या धरोहर खोजें...',
      noDestinationsFound: 'आपके खोज अनुसार कोई स्थल नहीं मिला।',
      resetFilters: 'फ़िल्टर रीसेट करें',
      highlightsIncluded: 'प्रमुख आकर्षण:',
      exploreWithBuddy: 'बडी के साथ घूमें',
      suggestedDuration: 'सुझाई गई अवधि',
      bestTime: 'भ्रमण का सर्वोत्तम समय',
      location: 'स्थान',
      availableExperiences: 'उपलब्ध अनुभव',
    },
    buddies: {
      eyebrow: 'स्थानीय साथी',
      title: 'स्थानीय बडी खोजें',
      subtitle: 'वाराणसी और जयपुर के सत्यापित निवासी।',
      searchPlaceholder: 'नाम, भाषा या विशेषज्ञता से खोजें...',
      allGenders: 'सभी साथी',
      femaleOnly: 'केवल महिला साथी',
      maleOnly: 'केवल पुरुष साथी',
      allLanguages: 'सभी भाषाएँ',
      noBuddiesFound: 'आपकी खोज के अनुसार कोई साथी उपलब्ध नहीं है।',
      resetFilters: 'फ़िल्टर रीसेट करें',
      bookThisBuddy: 'यह बडी बुक करें',
      yearsExp: 'वर्षों का अनुभव',
      nativeOf: 'मूल निवासी',
      speaks: 'भाषाएँ',
      hourlyRate: 'प्रति घंटा दर',
      halfDayRate: 'आधे दिन की दर',
      fullDayRate: 'पूरे दिन की दर',
      reviewsTitle: 'यात्रियों की समीक्षाएं एवं अनुभव',
      availability: 'उपलब्धता एवं समय',
      availableSlots: 'उपलब्ध समय स्लॉट',
    },
    experiences: {
      eyebrow: 'अनुभव',
      title: 'खान-पान और अनुभव',
      subtitle: 'सैर, सुबह की आरती और स्थानीय स्वाद।',
      bookCompanionForExp: 'इस अनुभव के लिए साथी बुक करें',
      bookExperience: 'अनुभव बुक करें',
      withVerifiedCompanion: 'सत्यापित साथी के साथ',
    },
    packages: {
      eyebrow: 'शुल्क',
      title: 'सरल पैकेज',
      subtitle: 'बिना किसी छिपे शुल्क के स्पष्ट दरें।',
      mostPopular: 'सर्वाधिक लोकप्रिय',
      partySize: 'यात्रियों की संख्या',
      honorarium: 'साथी का पारिश्रमिक',
      bookPackage: 'पैकेज बुक करें',
    },
    events: {
      eyebrow: 'कैलेंडर',
      title: 'त्योहार एवं उत्सव',
      subtitle: 'वाराणसी और जयपुर के आगामी उत्सव।',
      description: 'जानें कि आपके पसंदीदा गंतव्य में कौन से उत्सव हो रहे हैं और अपनी यात्रा को इन्हीं पावन तिथियों के अनुसार बनाएं।',
      viewAll: 'सभी त्योहार एवं उत्सव देखें',
      planMyVisit: 'यात्रा प्लान करें',
      viewDetails: 'विस्तृत विवरण देखें',
      allCities: 'सभी शहर',
      varanasi: 'वाराणसी (बनारस)',
      jaipur: 'जयपुर',
      allCategories: 'सभी श्रेणियां',
      confirmed: 'तिथि पुष्ट (Confirmed)',
      tentative: 'संभावित तिथि (Tentative)',
      datesTBA: 'तिथि शीघ्र घोषित होगी',
      lastVerified: 'अंतिम सत्यापन',
      venue: 'स्थान एवं स्थल',
      dates: 'तिथियां',
      culturalSignificance: 'सांस्कृतिक एवं धार्मिक महत्व',
      whatToExperience: 'यात्री क्या अनुभव करेंगे',
      importantGuidelines: 'यात्रियों हेतु आवश्यक निर्देश',
      findCompanionForEvent: 'इस उत्सव के लिए स्थानीय बडी खोजें',
      relatedPackages: 'अनुशंसित यात्रा पैकेज',
      noEventsFound: 'चयनित प्राथमिकताओं के अनुसार कोई आगामी उत्सव उपलब्ध नहीं है',
      resetFilters: 'फ़िल्टर रीसेट करें',
      ongoing: 'आज जारी (Ongoing)',
      upcoming: 'आगामी (Upcoming)',
      pastArchive: 'पुराने उत्सवों का अभिलेखागार (Past Archive)',
      cancelled: 'रद्द (Cancelled)',
      dateShifted: 'प्रशासन द्वारा तिथियों में संशोधन',
      officialSource: 'आधिकारिक पर्यटन स्रोत',
    },
    testimonials: {
      eyebrow: 'समीक्षाएं',
      title: 'यात्रियों के अनुभव',
      subtitle: '',
    },
    faq: {
      eyebrow: 'सहायता',
      title: 'अक्सर पूछे जाने वाले प्रश्न',
      subtitle: '',
      allFaqs: 'सभी प्रश्न',
    },
    footer: {
      brandDesc: 'संस्कृत एवं सुसंस्कृत स्थानीय साथियों के साथ वाराणसी के प्राचीन घाटों और आध्यात्मिक गलियों को करीब से महसूस करें।',
      exploreTitle: 'बनारस एक्सप्लोर करें',
      platformTitle: 'प्लेटफॉर्म',
      connectTitle: 'जुड़ें',
      legalTitle: 'नीति एवं नियम',
      rights: 'TravelOnBuddy. सर्वाधिकार सुरक्षित। काशी में श्रद्धापूर्वक निर्मित।',
      privacy: 'गोपनीयता नीति',
      terms: 'नियम एवं शर्तें',
      cancellation: 'रद्दीकरण नीति',
      safetyTrust: 'सुरक्षा एवं विश्वास',
    },
    booking: {
      title: 'बडी बुक करें',
      subtitle: 'तारीख, शहर और साथी चुनें।',
      step1Title: 'चयनित स्थानीय साथी',
      step1Desc: 'अपने चयनित वाराणसी साथी और उनके सत्यापित क्रेडेंशियल्स की समीक्षा करें।',
      step2Title: 'यात्रा की तारीख एवं समय',
      step2Desc: 'आप किस दिन और समय पर बनारस घूमना चाहते हैं?',
      step3Title: 'अवधि चुनें',
      step3Desc: 'तय करें कि आप अपने साथी का साथ कितने समय के लिए चाहते हैं।',
      step4Title: 'यात्रियों की संख्या',
      step4Desc: 'इस यात्रा में आपके साथ कुल कितने सदस्य होंगे?',
      step5Title: 'घाट एवं पसंदीदा आकर्षण',
      step5Desc: 'वे स्थल चुनें जिन्हें आप अपने साथी के साथ देखना चाहते हैं।',
      step6Title: 'मिलने का स्थान (पिकअप)',
      step6Desc: 'वाराणसी में अपने होटल या मिलने का प्रमुख लैंडमार्क दर्ज करें।',
      step7Title: 'समीक्षा एवं कुल शुल्क',
      step7Desc: 'अनुरोध भेजने से पहले पारदर्शी शुल्क विवरण की समीक्षा करें।',
      travelerName: 'पूरा कानूनी नाम',
      travelerEmail: 'ईमेल पता',
      travelerPhone: 'मोबाइल / व्हाट्सएप नंबर',
      travelDate: 'यात्रा की तारीख',
      preferredTime: 'शुरुआती समय',
      travelPartySize: 'यात्रियों की कुल संख्या',
      duration: 'अवधि श्रेणी',
      pickupLocation: 'वाराणसी में मिलने का स्थान',
      pickupPlaceholder: 'जैसे होटल, अस्सी घाट या गोदौलिया चौराहा',
      specialRequests: 'विशेष अनुरोध / खान-पान / बुजुर्ग सहायता',
      priceSummary: 'पारदर्शी शुल्क विवरण',
      baseRate: 'साथी का मूल मानदेय',
      serviceFee: 'प्लेटफॉर्म समन्वय एवं सुरक्षा शुल्क',
      totalAmount: 'कुल अनुमानित राशि',
      submitRequest: 'बुकिंग अनुरोध जमा करें',
      confirmationTitle: 'बुकिंग अनुरोध सफलतापूर्वक जमा हो गया!',
      bookingRef: 'बुकिंग संदर्भ संख्या',
      status: 'वर्तमान स्थिति',
      trackInDashboard: 'यात्री डैशबोर्ड में ट्रैक करें',
    },
    auth: {
      welcome: 'साइन इन करें',
      loginDesc: 'अपनी बुकिंग और संदेश देखें।',
      emailLabel: 'ईमेल पता',
      passwordLabel: 'पासवर्ड',
      forgotPassword: 'भूल गए?',
      signInBtn: 'अपने खाते में प्रवेश करें',
      demoNote: 'परीक्षण मोड सक्रिय: traveler@example.com, anand.shukla@buddy.com, या admin@travelonbuddy.com से लॉगिन करें।',
      noAccount: 'क्या आपके पास खाता नहीं है?',
      registerHere: 'यहाँ पंजीकरण करें',
      joinTitle: 'खाता बनाएं',
      joinDesc: 'वाराणसी और जयपुर में सत्यापित स्थानीय साथी बुक करें।',
      iAmTraveler: 'मैं एक यात्री हूँ',
      iAmTravelerDesc: 'सत्यापित वाराणसी स्थानीय साथी की तलाश में',
      becomeBuddy: 'लोकल बडी बनें',
      becomeBuddyDesc: 'वाराणसी के स्थानीय मार्गदर्शक, छात्र या कथावाचक',
      fullName: 'पूरा नाम',
      phoneLabel: 'मोबाइल नंबर',
      createAccountBtn: 'खाता बनाएं',
      haveAccount: 'पहले से खाता है?',
    },
    dashboard: {
      overview: 'अवलोकन',
      myRequests: 'मेरे यात्रा अनुरोध',
      myBookings: 'मेरी बुकिंग्स',
      myAssignments: 'आवंटित यात्राएं',
      profile: 'प्रोफ़ाइल विवरण',
      settings: 'सेटिंग्स',
      support: 'हेल्पडेस्क सहायता',
      notifications: 'सूचनाएं',
      history: 'यात्रा इतिहास',
      availability: 'कैलेंडर प्रबंधन',
      acceptAssignment: 'स्वीकार करें',
      declineAssignment: 'अस्वीकार करें',
      manageBookings: 'प्रबंधन',
      status: 'स्थिति',
      companion: 'साथी',
      traveler: 'यात्री',
      action: 'कार्रवाई',
    },
  },
};
