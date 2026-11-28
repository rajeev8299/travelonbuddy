-- ====================================================================
-- TRAVELONBUDDY — PRODUCTION SEED DATA (VARANASI & JAIPUR ONLY)
-- Safe, idempotent seed dataset strictly compliant with the Two-City policy.
-- ====================================================================

-- 1. DESTINATIONS
INSERT INTO public.destinations (
  id, name, hindi_name, tagline, category, description, cover_image, location, is_featured
) VALUES
(
  'assi-ghat',
  'Assi Ghat',
  'अस्सी घाट',
  'The southernmost cradle of morning spirituality & youth culture',
  'Famous Ghats',
  'Renowned for Subah-e-Banaras morning yoga, Vedic chants, and vibrant riverside dialogues.',
  'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1200&q=85',
  'Southern Ghats, Shivala, Varanasi',
  true
),
(
  'dashashwamedh-ghat',
  'Dashashwamedh Ghat',
  'दशाश्वमेध घाट',
  'The grand epicenter of the mesmerizing evening Ganga Maha Aarti',
  'Famous Ghats',
  'The liveliest and oldest ghat where Lord Brahma performed the ten horse sacrifice according to legend.',
  'https://images.unsplash.com/photo-1571536802807-30451e3955d8?auto=format&fit=crop&w=1200&q=85',
  'Central Ghats, Godowlia, Varanasi',
  true
),
(
  'kashi-vishwanath-temple',
  'Shri Kashi Vishwanath Dham',
  'श्री काशी विश्वनाथ धाम',
  'The Golden Temple housing one of the twelve sacred Jyotirlingas',
  'Temples',
  'One of the most sacred Hindu shrines dedicated to Lord Shiva, newly revitalized with majestic riverfront corridors.',
  'https://images.unsplash.com/photo-1596176530529-78163a4f7af2?auto=format&fit=crop&w=1200&q=85',
  'Vishwanath Gali, Lahori Tola, Varanasi',
  true
),
(
  'sarnath',
  'Sarnath Deer Park & Dhamekh Stupa',
  'सारनाथ',
  'Where Lord Buddha preached his first sermon after Enlightenment',
  'Historical & Buddhist Sites',
  'Ancient peaceful deer park sanctuary where Gautama Buddha taught the Four Noble Truths and set the Wheel of Law in motion.',
  'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=1200&q=85',
  'Sarnath, 10km Northeast of Varanasi',
  true
),
(
  'hawa-mahal',
  'Hawa Mahal (Palace of Winds)',
  'हवा महल',
  'Iconic 953-window pink sandstone honeycomb facade',
  'Monuments',
  'Built in 1799 by Maharaja Sawai Pratap Singh, allowing royal ladies to observe street festivals through ornate jharokhas.',
  'https://images.unsplash.com/photo-1599661046289-e31897846e41?auto=format&fit=crop&w=1200&q=85',
  'Hawa Mahal Rd, Badi Choupad, J.D.A. Market, Pink City, Jaipur',
  true
),
(
  'amber-fort',
  'Amber Palace & Fort',
  'आमेर किला',
  'Majestic hilltop citadel showcasing Rajput grandeur and mirror mosaic artistry',
  'Forts & Palaces',
  'Imposing hill fort overlooking Maota Lake, famous for Sheesh Mahal (Mirror Palace) and Rajput regal courtyards.',
  'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=1200&q=85',
  'Amer Hilltop, 11km from Central Jaipur',
  true
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  hindi_name = EXCLUDED.hindi_name,
  cover_image = EXCLUDED.cover_image,
  is_featured = EXCLUDED.is_featured;

-- 2. TRAVEL BUDDIES
INSERT INTO public.travel_buddies (
  id, name, title, avatar, bio, languages, expertise, experience_years, rating_demo, total_trips_demo,
  status, gender, hourly_rate, half_day_rate, full_day_rate, multi_day_daily_rate, max_group_size, native_of
) VALUES
(
  'buddy-anand-shukla',
  'Anand Shukla',
  'Vedic Scholar & Temple Heritage Companion',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
  'Born in an ancestral home near Assi Ghat, Anand completed his Masters in Ancient Indian History & Sanskrit from BHU. He blends deep spiritual lore with easygoing warmth.',
  ARRAY['Hindi', 'English', 'Sanskrit'],
  ARRAY['Temple Architecture', 'Spiritual Philosophy', 'Ghat History', 'Subah-e-Banaras'],
  6, 4.95, 142, 'Approved', 'Male', 500.00, 1800.00, 3200.00, 2900.00, 6, 'Assi, Kashi'
),
(
  'buddy-priya-mishra',
  'Priya Mishra',
  'Cultural Storyteller & Solo Women Traveler Specialist',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=400&q=80',
  'Priya is a documentary photographer and Banaras enthusiast passionate about making Kashi safe, accessible, and magical for solo travelers, creative artists, and elderly families.',
  ARRAY['Hindi', 'English', 'Bengali'],
  ARRAY['Street Photography', 'Old City Lanes', 'Women Safe Travel', 'Bengali Tola Lore'],
  4, 4.98, 118, 'Approved', 'Female', 550.00, 2000.00, 3500.00, 3200.00, 5, 'Bengali Tola, Varanasi'
),
(
  'buddy-rohit-varma',
  'Rohit Varma',
  'Culinary Explorer & Silk Weaver Community Insider',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
  'Growing up behind Kachori Gali, Rohit knows every hidden sweet vendor, third-generation chaat master, and Madanpura master weaver personally. An incurable food lover.',
  ARRAY['Hindi', 'English'],
  ARRAY['Authentic Food Trails', 'Handloom & Sarees', 'Local Market Bargaining', 'Boatmen Culture'],
  5, 4.92, 164, 'Approved', 'Male', 450.00, 1600.00, 3000.00, 2700.00, 8, 'Chowk, Varanasi'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  title = EXCLUDED.title,
  rating_demo = EXCLUDED.rating_demo,
  total_trips_demo = EXCLUDED.total_trips_demo,
  status = EXCLUDED.status;

-- 3. TRAVEL PACKAGES
INSERT INTO public.travel_packages (
  id, title_en, title_hi, city, category, duration, description_en, description_hi, price, max_party_size, cover_image, status
) VALUES
(
  'pkg-varanasi-heritage',
  'Kashi Heritage & Vedic Awakening',
  'काशी हेरिटेज एवं वैदिक दर्शन',
  'Varanasi',
  'Spiritual',
  'Full Day (8 Hours)',
  'Dawn boat ride along 84 ghats, Kashi Vishwanath Corridor darshan, silk weaving alleyways, and grand evening Maha Aarti.',
  'प्रातः 84 घाटों की नाव यात्रा, काशी विश्वनाथ धाम दर्शन, रेशम बुनकर गलियां और भव्य संध्या महाआरती।',
  2499.00, 6,
  'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80',
  'Published'
),
(
  'pkg-jaipur-royalty',
  'Jaipur Royal Palaces & Pink City Heritage',
  'जयपुर शाही महल एवं पिंक सिटी हेरिटेज',
  'Jaipur',
  'Heritage',
  'Full Day (7 Hours)',
  'Explore Amber Fort ramparts, City Palace royal courtyards, Hawa Mahal architecture, and local Johari bazaar jewelers.',
  'आमेर किला, सिटी पैलेस, हवा महल और जोहरी बाजार की पारंपरिक विरासत का विस्तृत भ्रमण।',
  2699.00, 5,
  'https://images.unsplash.com/photo-1477587458883-47145ed94245?auto=format&fit=crop&w=800&q=80',
  'Published'
)
ON CONFLICT (id) DO UPDATE SET
  title_en = EXCLUDED.title_en,
  price = EXCLUDED.price,
  status = EXCLUDED.status;

-- 4. BUDDY SERVICES
INSERT INTO public.buddy_services (
  id, buddy_id, name, city, description, duration, capacity, rate, status
) VALUES
(
  'srv-01',
  'buddy-anand-shukla',
  'Vedic Sunrise & Ghats Pilgrimage',
  'Varanasi',
  'Assi Ghat morning Subah-e-Banaras prayers, boat ride past historic ghat palaces, and ancient temple sanctums.',
  '3 Hours',
  6, 1800.00, 'Active'
),
(
  'srv-02',
  'buddy-priya-mishra',
  'Old City Gallis & Photography Walk',
  'Varanasi',
  'Safe, immersive exploration of hidden Bengali Tola courtyards, street photography, and sunset aarti vantage.',
  '3.5 Hours',
  5, 2000.00, 'Active'
),
(
  'srv-03',
  'buddy-rohit-varma',
  'Kachori Gali to Malaiyo Culinary Expedition',
  'Varanasi',
  'Tasting century-old hing kachoris, tamatar chaat, saffron lassi bowls, and visiting silk pit-loom artisans.',
  '2.5 Hours',
  8, 1600.00, 'Active'
)
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  rate = EXCLUDED.rate,
  status = EXCLUDED.status;

-- 5. CULTURAL & SPIRITUAL EVENTS
INSERT INTO public.events (
  id, slug, title_en, title_hi, city, category, start_date, end_date, date_status, status,
  lifecycle_status, venue_en, venue_hi, description_en, description_hi, cover_image, organizer, last_verified_at
) VALUES
(
  'evt-vns-dev-deepawali',
  'dev-deepawali-varanasi',
  'Dev Deepawali (Festival of Gods)',
  'देव दीपावली (देवताओं का दीपोत्सव)',
  'Varanasi',
  'Religious Festivals',
  '2026-11-24', '2026-11-24', 'Confirmed', 'Published', 'UPCOMING',
  'All 84 River Ghats from Assi to Rajghat, Varanasi',
  'अस्सी से राजघाट तक सभी 84 गंगा घाट, वाराणसी',
  'Over one million golden earthen lamps illuminate all 84 riverfront ghats on Kartik Purnima night as deities descend upon Kashi.',
  'कार्तिक पूर्णिमा की रात्रि काशी के सभी 84 घाटों पर 10 लाख से अधिक मिट्टी के दीप प्रज्वलित होते हैं।',
  'https://images.unsplash.com/photo-1571536802807-30451e3955d8?auto=format&fit=crop&w=1200&q=85',
  'Uttar Pradesh Tourism & Varanasi District Administration',
  '2026-11-15'
),
(
  'evt-vns-ganga-mahotsav',
  'ganga-mahotsav-varanasi',
  'Ganga Mahotsav Cultural Festival',
  'गंगा महोत्सव सांस्कृतिक समारोह',
  'Varanasi',
  'Cultural & Heritage Events',
  '2026-11-21', '2026-11-23', 'Confirmed', 'Published', 'UPCOMING',
  'Rajghat & Assi Ghat, Varanasi',
  'राजघाट एवं अस्सी घाट, वाराणसी',
  'A five-day annual extravaganza of Indian classical music, dance maestros, water sports, and handicrafts.',
  'भारतीय शास्त्रीय संगीत, नृत्य, नौकायन एवं हस्तशिल्प का पांच दिवसीय भव्य वार्षिक सांस्कृतिक उत्सव।',
  'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=1200&q=85',
  'Department of Tourism, Uttar Pradesh',
  '2026-11-10'
)
ON CONFLICT (id) DO UPDATE SET
  title_en = EXCLUDED.title_en,
  start_date = EXCLUDED.start_date,
  status = EXCLUDED.status;
