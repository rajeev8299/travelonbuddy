import { IMAGES } from '../assets/images';

export interface TravelGuideArticle {
  slug: string;
  city: 'Varanasi' | 'Jaipur';
  title: string;
  titleHi: string;
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  excerpt: string;
  coverImage: string;
  imageAlt: string;
  updatedAt: string;
  readTime: string;
  sections: {
    heading: string;
    body: string;
  }[];
  relatedLinks: { label: string; to: string }[];
}

export const TRAVEL_GUIDES_DATA: TravelGuideArticle[] = [
  {
    slug: 'complete-varanasi-travel-guide',
    city: 'Varanasi',
    title: 'Complete Varanasi Travel Guide: Ghats, Temples & Local Walks',
    titleHi: 'संपूर्ण वाराणसी यात्रा गाइड: घाट, मंदिर और स्थानीय सैर',
    seoTitle: 'Complete Varanasi Travel Guide | TravelOnBuddy',
    metaDescription:
      'Plan a meaningful Varanasi trip with our local guide covering sacred ghats, Kashi Vishwanath Dham, morning boat rides, and navigating old city lanes safely.',
    focusKeyword: 'Varanasi travel guide',
    excerpt:
      'Everything first-time and returning travelers need to know about exploring Kashi’s riverfront, temple corridors, and historic neighborhoods with local confidence.',
    coverImage: IMAGES.varanasiGhatsPanorama,
    imageAlt: 'Morning riverfront ghats and wooden boats along the Ganges in Varanasi',
    updatedAt: '2026-12-01',
    readTime: '7 min read',
    sections: [
      {
        heading: 'Understanding Varanasi’s Riverfront & Old City Layout',
        body: 'Varanasi stretches along a crescent bend of the River Ganga, anchored by more than eighty stone ghats from Assi Ghat in the south to Raj Ghat in the north. Moving on foot along the ghats between sunrise and mid-morning lets you experience morning yoga, Vedic chanting, and historic architecture without traffic congestion.',
      },
      {
        heading: 'Navigating Temple Corridors & Narrow Lanes Respectfully',
        body: 'The ancient lanes (gallis) around Vishwanath Gali, Thatheri Bazaar, and Madanpura are vibrant but dense. Walking with a verified local Varanasi Travel Buddy helps you navigate temple queue protocols, footwear storage, and authentic neighborhood shops without hassle.',
      },
      {
        heading: 'Best Seasons & Daily Rhythm',
        body: 'October through March offers crisp mornings and pleasant daytime walking weather. Start at Assi Ghat before dawn, pause for kulhad chai in the old quarters, and return to Dashashwamedh Ghat before dusk for the evening Ganga Aarti.',
      },
    ],
    relatedLinks: [
      { label: 'Explore Varanasi Hub', to: '/destinations/varanasi' },
      { label: 'Find a Varanasi Travel Buddy', to: '/buddies?city=Varanasi' },
      { label: 'Varanasi Ganga Aarti Guide', to: '/travel-guides/varanasi-ganga-aarti-guide' },
    ],
  },
  {
    slug: 'best-places-to-visit-varanasi',
    city: 'Varanasi',
    title: 'Best Places to Visit in Varanasi: Ghats, Sarnath & Heritage',
    titleHi: 'वाराणसी में घूमने की प्रमुख जगहें: घाट, सारनाथ और धरोहर',
    seoTitle: 'Best Places to Visit in Varanasi | TravelOnBuddy',
    metaDescription:
      'Discover the top places to visit in Varanasi including Assi Ghat, Dashashwamedh Ghat, Kashi Vishwanath Dham, Sarnath, and Ramnagar Fort.',
    focusKeyword: 'places to visit in Varanasi',
    excerpt:
      'A curated look at Varanasi’s most meaningful riverside ghats, sacred shrines, Buddhist heritage at Sarnath, and cultural quarters.',
    coverImage: IMAGES.kashiVishwanath,
    imageAlt: 'Shri Kashi Vishwanath Dham architecture in Varanasi',
    updatedAt: '2026-12-01',
    readTime: '6 min read',
    sections: [
      {
        heading: 'Assi Ghat & Subah-e-Banaras',
        body: 'Located at the southern end of the ghat stretch, Assi Ghat is ideal for unhurried mornings, classical music recitals, and boarding traditional wooden boats heading north.',
      },
      {
        heading: 'Shri Kashi Vishwanath Dham & Dashashwamedh Ghat',
        body: 'The newly revitalized Kashi Vishwanath Corridor connects the sacred Jyotirlinga complex directly to the Ganga riverfront, steps away from lively Dashashwamedh Ghat.',
      },
      {
        heading: 'Sarnath Deer Park & Ramnagar Fort',
        body: 'Just northeast of the city, Sarnath preserves Dhamek Stupa where Gautama Buddha delivered his first sermon, while Ramnagar Fort across the river showcases sandstone courtyards.',
      },
    ],
    relatedLinks: [
      { label: 'View Assi Ghat Details', to: '/destinations/assi-ghat' },
      { label: 'View Sarnath Details', to: '/destinations/sarnath' },
      { label: 'Book Varanasi Sightseeing', to: '/book?city=Varanasi' },
    ],
  },
  {
    slug: 'varanasi-ganga-aarti-guide',
    city: 'Varanasi',
    title: 'Varanasi Ganga Aarti Guide: Timings, Vantage Points & Etiquette',
    titleHi: 'वाराणसी गंगा आरती गाइड: समय, स्थान और शिष्टाचार',
    seoTitle: 'Varanasi Ganga Aarti Guide | TravelOnBuddy',
    metaDescription:
      'Learn how to experience the evening Ganga Aarti at Dashashwamedh Ghat and Assi Ghat respectfully, including seating tips and boat vantage points.',
    focusKeyword: 'Varanasi Ganga Aarti guide',
    excerpt:
      'Practical tips for witnessing the evening lamp ceremony on the Ganges comfortably, whether from the stone steps or from a quiet river boat.',
    coverImage: IMAGES.gangaAartiEvening,
    imageAlt: 'Priests performing evening Ganga Aarti with brass lamps at Dashashwamedh Ghat',
    updatedAt: '2026-12-01',
    readTime: '5 min read',
    sections: [
      {
        heading: 'Dashashwamedh Ghat vs. Assi Ghat Ceremony',
        body: 'Dashashwamedh Ghat hosts the largest, most choreographed evening ceremony with synchronized brass lamps and conch shells, while Assi Ghat offers a calmer, intimate atmosphere.',
      },
      {
        heading: 'Arriving Early & Photography Etiquette',
        body: 'Arrive 45 to 60 minutes before sunset for unobstructed seating on the upper steps, or arrange a verified boat spot from the river. Keep pathways clear and respect active prayer rituals.',
      },
    ],
    relatedLinks: [
      { label: 'Dashashwamedh Ghat Page', to: '/destinations/dashashwamedh-ghat' },
      { label: 'Book Evening Aarti Buddy', to: '/buddies?city=Varanasi' },
    ],
  },
  {
    slug: 'traditional-food-varanasi',
    city: 'Varanasi',
    title: 'Traditional Food to Try in Varanasi: Kachori, Malaiyo & Chaat',
    titleHi: 'वाराणसी के पारंपरिक व्यंजन: कचौड़ी, मलइयो और चाट',
    seoTitle: 'Traditional Food to Try in Varanasi | TravelOnBuddy',
    metaDescription:
      'Explore Varanasi’s authentic street food heritage from morning kachori sabzi and winter malaiyo to tamatar chaat and Banarasi paan.',
    focusKeyword: 'Banarasi food guide',
    excerpt:
      'A hygienic, locally guided look at Banaras’s iconic morning breakfasts, seasonal milk delicacies, and historic sweet shops.',
    coverImage: IMAGES.banarasiMalaiyo,
    imageAlt: 'Traditional saffron-topped Banarasi Malaiyo served in earthen kulhads in Varanasi',
    updatedAt: '2026-12-01',
    readTime: '5 min read',
    sections: [
      {
        heading: 'Morning Classics: Kachori Sabzi, Jalebi & Malaiyo',
        body: 'Start the morning near Godowlia or Assi with crisp lentil-stuffed kachoris and spiced potato curry, followed in winter months by saffron-topped malaiyo whipped from morning dew.',
      },
      {
        heading: 'Evening Chaat & Local Shopping in Varanasi',
        body: 'In the evening, sample tangy tamatar chaat and clay-cup lassi before browsing nearby heritage lanes for handwoven Banarasi silk sarees in Madanpura and brassware.',
      },
    ],
    relatedLinks: [
      { label: 'Explore Cultural Experiences', to: '/experiences' },
      { label: 'Varanasi City Guide', to: '/destinations/varanasi' },
    ],
  },
  {
    slug: 'complete-jaipur-travel-guide',
    city: 'Jaipur',
    title: 'Complete Jaipur Travel Guide: Forts, Palaces & Pink City Walks',
    titleHi: 'संपूर्ण जयपुर यात्रा गाइड: किले, महल और गुलाबी नगरी की सैर',
    seoTitle: 'Complete Jaipur Travel Guide | TravelOnBuddy',
    metaDescription:
      'Explore Jaipur, Rajasthan with our local travel guide covering Amber Fort, Hawa Mahal, City Palace, Jantar Mantar, and Pink City bazaars.',
    focusKeyword: 'Jaipur travel guide',
    excerpt:
      'Discover how to explore Jaipur’s Rajput forts, astronomy heritage, and walled-city markets at a relaxed pace with a local Jaipur Travel Buddy.',
    coverImage: IMAGES.amberFort,
    imageAlt: 'Amber Fort overlooking Maota Lake in Jaipur, Rajasthan',
    updatedAt: '2026-12-01',
    readTime: '7 min read',
    sections: [
      {
        heading: 'Navigating the Pink City & Hilltop Citadels',
        body: 'Jaipur pairs the grid-planned 18th-century walled city—home to Hawa Mahal, City Palace, and Jantar Mantar—with hilltop Amber Fort and Nahargarh overlooking the Aravalli hills.',
      },
      {
        heading: 'Why Explore Jaipur with a Local Companion',
        body: 'A verified Jaipur Travel Buddy helps you time monument visits to avoid midday heat, discover genuine artisan workshops, and explore Johari and Bapu Bazaars with transparent local context.',
      },
    ],
    relatedLinks: [
      { label: 'Explore Jaipur Hub', to: '/destinations/jaipur' },
      { label: 'Find a Jaipur Travel Buddy', to: '/buddies?city=Jaipur' },
      { label: 'Best Places to Visit in Jaipur', to: '/travel-guides/best-places-to-visit-jaipur' },
    ],
  },
  {
    slug: 'best-places-to-visit-jaipur',
    city: 'Jaipur',
    title: 'Best Places to Visit in Jaipur: Hawa Mahal, Amber Fort & More',
    titleHi: 'जयपुर में घूमने की प्रमुख जगहें: हवा महल, आमेर किला और महल',
    seoTitle: 'Best Places to Visit in Jaipur | TravelOnBuddy',
    metaDescription:
      'Visit Jaipur’s iconic landmarks including Hawa Mahal, Amber Fort, City Palace, Jantar Mantar, and Albert Hall Museum with a local Jaipur guide.',
    focusKeyword: 'places to visit in Jaipur',
    excerpt:
      'From the 953 sandstone windows of Hawa Mahal to the mirror mosaics of Amber Fort, plan your Pink City sightseeing itinerary.',
    coverImage: IMAGES.hawaMahal,
    imageAlt: 'Pink sandstone facade of Hawa Mahal in Jaipur',
    updatedAt: '2026-12-01',
    readTime: '6 min read',
    sections: [
      {
        heading: 'Hawa Mahal, City Palace & Jantar Mantar',
        body: 'Begin early in the walled city for soft morning light on Hawa Mahal’s jharokhas before walking to the royal courtyards of City Palace and the UNESCO-listed astronomical instruments of Jantar Mantar.',
      },
      {
        heading: 'Amber Fort & Albert Hall Museum',
        body: 'Head north to Amber Fort’s Sheesh Mahal and Maota Lake ramparts, and conclude in Ram Niwas Garden beside the Indo-Saracenic architecture of Albert Hall Museum.',
      },
    ],
    relatedLinks: [
      { label: 'Hawa Mahal Details', to: '/destinations/hawa-mahal' },
      { label: 'Amber Fort Details', to: '/destinations/amber-fort' },
      { label: 'Book Jaipur Sightseeing', to: '/book?city=Jaipur' },
    ],
  },
  {
    slug: 'jaipur-food-guide',
    city: 'Jaipur',
    title: 'Jaipur Food & Shopping Guide: Ghewar, Dal Baati & Heritage Bazaars',
    titleHi: 'जयपुर खान-पान और शॉपिंग गाइड: घेवर, दाल बाटी और ऐतिहासिक बाजार',
    seoTitle: 'Jaipur Food & Shopping Guide | TravelOnBuddy',
    metaDescription:
      'Taste authentic Rajasthani cuisine in Jaipur including pyaaz kachori, dal baati churma, and ghewar, plus explore Johari Bazaar handicrafts.',
    focusKeyword: 'Jaipur local food',
    excerpt:
      'An authentic culinary and craft walk through Jaipur’s historic sweet shops, spice lanes, block-printed textiles, and gemstone bazaars.',
    coverImage: IMAGES.rajasthaniCuisine,
    imageAlt: 'Authentic Rajasthani dal baati churma thali in Jaipur, Rajasthan',
    updatedAt: '2026-12-01',
    readTime: '5 min read',
    sections: [
      {
        heading: 'Signature Jaipur Dishes & Sweet Shops',
        body: 'Enjoy crisp pyaaz kachori and kulhad lassi along MI Road and Johari Bazaar, followed by traditional dal baati churma and honeycomb ghewar.',
      },
      {
        heading: 'Artisan Bazaars & Cultural Experiences',
        body: 'Explore block-printed cottons, blue pottery, and lac bangles across Tripolia and Bapu Bazaars with local cultural context.',
      },
    ],
    relatedLinks: [
      { label: 'Jaipur Travel Guide Hub', to: '/travel-guides/jaipur' },
      { label: 'Explore Jaipur Destinations', to: '/destinations/jaipur' },
    ],
  },
];
