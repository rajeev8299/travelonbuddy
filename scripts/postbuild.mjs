import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const distDir = path.resolve(__dirname, '../dist')

const indexPath = path.join(distDir, 'index.html')
const notFoundPath = path.join(distDir, '404.html')
const nojekyllPath = path.join(distDir, '.nojekyll')

const APP_BASE_PATH = '/travelonbuddy/'

if (!fs.existsSync(indexPath)) {
  console.error('ERROR: dist/index.html not found.')
  process.exit(1)
}

// --------------------------------------------------
// 1. GitHub Pages SPA 404 fallback
// --------------------------------------------------

const fallbackHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>TravelOnBuddy</title>
</head>
<body>
<p>Loading TravelOnBuddy...</p>

<script>
(function () {
  var appBase = '${APP_BASE_PATH}';
  var pathname = window.location.pathname;

  if (!pathname.startsWith(appBase)) {
    return;
  }

  var route = pathname.slice(appBase.length);

  // Do not redirect missing static files.
  if (/\\.[a-zA-Z0-9]{1,12}$/.test(route)) {
    return;
  }

  var params = new URLSearchParams();

  params.set('__tob_route', route);
  params.set('__tob_search', window.location.search);
  params.set('__tob_hash', window.location.hash);

  window.location.replace(
    appBase + '?' + params.toString()
  );
})();
</script>

</body>
</html>`

fs.writeFileSync(
  notFoundPath,
  fallbackHtml,
  'utf8'
)

console.log('SUCCESS: GitHub Pages SPA fallback created.')

// --------------------------------------------------
// 2. Disable Jekyll processing
// --------------------------------------------------

fs.writeFileSync(nojekyllPath, '')

console.log('SUCCESS: dist/.nojekyll created.')

// --------------------------------------------------
// 3. Verify production HTML
// --------------------------------------------------

const html = fs.readFileSync(indexPath, 'utf8')

if (html.includes('/src/main.tsx')) {
  console.error(
    'ERROR: Raw TypeScript entry detected in production HTML.'
  )
  process.exit(1)
}

// --------------------------------------------------
// 4. Verify CSS and JavaScript references
// --------------------------------------------------

const references = [
  ...html.matchAll(
    /(?:href|src)=["']([^"']+\.(?:css|js)(?:\?[^"']*)?)["']/gi
  ),
]

if (references.length === 0) {
  console.error(
    'ERROR: No compiled CSS or JavaScript references found.'
  )
  process.exit(1)
}

for (const match of references) {
  const reference = match[1]

  if (/^https?:\/\//i.test(reference)) {
    continue
  }

  const assetUrl = new URL(
    reference,
    'https://travelonbuddy-build.invalid/'
  )

  let relativePath = decodeURIComponent(
    assetUrl.pathname
  )

  relativePath = relativePath.replace(
    /^\/travelonbuddy\//,
    ''
  )

  relativePath = relativePath.replace(/^\/+/, '')

  const diskPath = path.resolve(
    distDir,
    relativePath
  )

  if (
    diskPath !== distDir &&
    !diskPath.startsWith(distDir + path.sep)
  ) {
    console.error('Unsafe asset path:', reference)
    process.exit(1)
  }

  if (!fs.existsSync(diskPath)) {
    console.error(
      'Missing production asset:',
      reference
    )
    process.exit(1)
  }

  console.log(
    'Verified production asset:',
    relativePath
  )
}

// --------------------------------------------------
// 5. Prerender Route-Level SEO HTML Snapshots
// --------------------------------------------------
const SEO_PRERENDER_ROUTES = [
  {
    route: 'destinations/varanasi',
    title: 'Explore Varanasi with a Local Travel Buddy | TravelOnBuddy',
    description: 'Discover Varanasi ghats, Kashi Vishwanath Dham, evening Ganga Aarti, Sarnath, and Banarasi street food with a verified local Varanasi Travel Buddy.',
  },
  {
    route: 'destinations/jaipur',
    title: 'Explore Jaipur with a Local Travel Buddy | TravelOnBuddy',
    description: 'Explore Jaipur’s Hawa Mahal, Amber Fort, City Palace, Jantar Mantar, and Pink City bazaars with a verified local Jaipur Travel Buddy.',
  },
  {
    route: 'destinations',
    title: 'Varanasi & Jaipur Destinations Directory | TravelOnBuddy',
    description: 'Browse curated heritage destinations, sacred ghats, historic forts, and cultural landmarks in Varanasi and Jaipur.',
  },
  {
    route: 'buddies',
    title: 'Find a Local Travel Buddy in Varanasi & Jaipur | TravelOnBuddy',
    description: 'Browse verified local Travel Buddies in Varanasi and Jaipur by language, heritage expertise, and cultural walk specialties.',
  },
  {
    route: 'experiences',
    title: 'Curated Cultural Experiences in Varanasi & Jaipur | TravelOnBuddy',
    description: 'Explore sunrise boat rides, heritage temple walks, Banarasi weaving workshops, and Pink City cultural immersions.',
  },
  {
    route: 'packages',
    title: 'Travel Packages in Varanasi & Jaipur | TravelOnBuddy',
    description: 'Explore half-day, full-day, and customized travel buddy packages in Varanasi and Jaipur.',
  },
  {
    route: 'events',
    title: 'Festivals & Cultural Events in Varanasi & Jaipur | TravelOnBuddy',
    description: 'Stay updated on Dev Deepawali, Ganga Mahotsav, Jaipur Literature Festival, and seasonal cultural events.',
  },
  {
    route: 'travel-guides',
    title: 'Varanasi & Jaipur Travel Guides & Local Tips | TravelOnBuddy',
    description: 'Read original local travel guides for Varanasi and Jaipur covering ghats, Ganga Aarti, forts, street food, and shopping.',
  },
  {
    route: 'travel-guides/varanasi',
    title: 'Varanasi Travel Guides & Local Tips | TravelOnBuddy',
    description: 'Original Varanasi travel guides covering ghats, Kashi Vishwanath Dham, Ganga Aarti, and traditional Banarasi food.',
  },
  {
    route: 'travel-guides/jaipur',
    title: 'Jaipur Travel Guides & Local Tips | TravelOnBuddy',
    description: 'Original Jaipur travel guides covering Amber Fort, Hawa Mahal, City Palace, and Rajasthani food.',
  },
  {
    route: 'about',
    title: 'About TravelOnBuddy | Travel Together, Travel Safer.',
    description: 'Learn how TravelOnBuddy pairs travelers with verified local companions in Varanasi and Jaipur for respectful, transparent, and safe exploration.',
  },
  {
    route: 'safety',
    title: 'Traveler Safety & Companion Verification Standards | TravelOnBuddy',
    description: 'Learn about TravelOnBuddy’s multi-step companion verification and on-ground traveler safety protocols.',
  },
  {
    route: 'contact',
    title: 'Contact TravelOnBuddy | Travel Assistance',
    description: 'Reach the TravelOnBuddy support and operations team for trip planning questions or companion enquiries.',
  },
  {
    route: 'faqs',
    title: 'Frequently Asked Questions | TravelOnBuddy',
    description: 'Find answers on booking a Travel Buddy, companion verification, languages, and cancellation policies.',
  },
  {
    route: 'book',
    title: 'Book a Local Travel Buddy | TravelOnBuddy',
    description: 'Reserve your verified Travel Buddy in Varanasi or Jaipur with custom dates, pickup point, and preferred language.',
  },
];

for (const item of SEO_PRERENDER_ROUTES) {
  const canonicalUrl = `https://travelonbuddy.com/${item.route}`;
  const routeHtml = html
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${item.title}</title>`)
    .replace(/(<meta\s+name="description"\s+content=")[^"]*(")/i, `$1${item.description}$2`)
    .replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/i, `$1${canonicalUrl}$2`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/i, `$1${item.title}$2`)
    .replace(/(<meta\s+property="og:description"\s+content=")[^"]*(")/i, `$1${item.description}$2`)
    .replace(/(<meta\s+property="og:url"\s+content=")[^"]*(")/i, `$1${canonicalUrl}$2`);

  const targetDir = path.join(distDir, item.route);
  fs.mkdirSync(targetDir, { recursive: true });
  fs.writeFileSync(path.join(targetDir, 'index.html'), routeHtml, 'utf8');
}
console.log(`SUCCESS: Prerendered ${SEO_PRERENDER_ROUTES.length} static SEO HTML route snapshots.`);

// --------------------------------------------------
// 6. Verify required deployment files
// --------------------------------------------------

const required = [
  indexPath,
  notFoundPath,
  nojekyllPath,
  path.join(distDir, 'assets'),
]

for (const item of required) {
  if (!fs.existsSync(item)) {
    console.error(
      'Required deployment file missing:',
      item
    )
    process.exit(1)
  }
}

console.log('SUCCESS: TravelOnBuddy production files verified.')
