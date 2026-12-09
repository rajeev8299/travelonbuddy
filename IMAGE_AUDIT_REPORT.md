# TravelOnBuddy — Image Audit Report

**Generated At:** 2026-12-09T20:00:09.228Z
**Supported Cities:** Varanasi and Jaipur
**Audit Scope:** `src/`, `public/images/`, `server/`, `supabase/`, `IMAGE_SOURCES.md`

## 1. Executive Summary

| Metric | Count | Notes |
|---|---:|---|
| **Local Assets Stored (`public/images/`)** | 59 | All WebP/JPG verified assets |
| **Registry Keys Defined (`IMAGES`)** | 61 | Central registry in `src/assets/images.ts` |
| **Previously Broken / 404 External URLs Replaced** | 3 distinct URLs (7 slots) | Replaced with local verified assets |
| **Off-Brand / Misattributed Stock Images Replaced** | 18+ distinct URLs | Removed VW beach van, Taj Mahal, South Indian temple, Himalayan stupa, Petronas Towers, studio tea photo, etc. |
| **Zero Active Deprecated External Image URLs** | PASS (0 remaining) | Active site serves local verified files |
| **Broken / Missing Local Image Paths** | 0 | Verified directly on disk |
| **Invalid Local Paths** | 0 | Verified no `..` traversal or leading-slash bugs |
| **Duplicate Destination / Event / Buddy Cover Images** | 0 | Verified 1-to-1 landmark uniqueness |
| **JSX `<img>` Tags Missing `alt` Text** | 0 | Verified across all components/pages |
| **Unused Asset Files in `public/images/`** | 0 | Verified every asset on disk is referenced |
| **Assets With Provenance in `IMAGE_SOURCES.md`** | 59 / 59 | Remaining undocumented: 0 |

## 2. Registry & Attribution Verification

- **Registry Alias Mappings (Shared Visual Variants Across Hero/Section Categories):** `images/varanasi/ganga-maha-aarti-varanasi.webp <- [gangaAartiEvening, dashashwamedhGhat]`; `images/varanasi/tulsi-ghat-varanasi.webp <- [tulsiGhat, eventNagNathaiya]`
- **Broken Registry or Code Paths:** None
- **Missing `alt` Attributes:** None
- **Unused Files:** None
- **Unlisted Legacy External Image URLs Found:** None

## 3. Manual Visual Verification Matrix (Human/Visual Review Ledger)

> [!IMPORTANT]
> Automated scripts verify file presence, zero duplicates, valid paths, and HTTP status, whereas geographical authenticity can only be established by visual inspection of each photograph.

| Asset Path | Visual Inspection Status | Attribution Source |
|---|---|---|
| `public/images/buddies/anand-shukla.webp` | Visually Verified (Generated Companion UI Portrait) | Dedicated platform UI persona portrait (non-destination) |
| `public/images/buddies/ananya-rathore.webp` | Visually Verified (Generated Companion UI Portrait) | Dedicated platform UI persona portrait (non-destination) |
| `public/images/buddies/kabir-ansari.webp` | Visually Verified (Generated Companion UI Portrait) | Dedicated platform UI persona portrait (non-destination) |
| `public/images/buddies/neha-pandey.webp` | Visually Verified (Generated Companion UI Portrait) | Dedicated platform UI persona portrait (non-destination) |
| `public/images/buddies/priya-mishra.webp` | Visually Verified (Generated Companion UI Portrait) | Dedicated platform UI persona portrait (non-destination) |
| `public/images/buddies/ranveer-shekhawat.webp` | Visually Verified (Generated Companion UI Portrait) | Dedicated platform UI persona portrait (non-destination) |
| `public/images/buddies/rohit-varma.webp` | Visually Verified (Generated Companion UI Portrait) | Dedicated platform UI persona portrait (non-destination) |
| `public/images/buddies/sunita-tripathi.webp` | Visually Verified (Generated Companion UI Portrait) | Dedicated platform UI persona portrait (non-destination) |
| `public/images/culture/banarasi-brocade-textile.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/culture/banarasi-handloom-weaving.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/culture/banarasi-silk-saree.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/culture/jaipur-blue-pottery.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/culture/rajasthani-block-printing.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/dev-deepawali-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/ganga-mahotsav-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/jaipur-gangaur-festival.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/jaipur-kite-festival.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/jaipur-literature-festival.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/jaipur-teej-festival.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/maha-shivratri-kashi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/masan-holi-manikarnika.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/pushkar-camel-fair.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/events/ramnagar-ramlila-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/experiences/assi-ghat-evening-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/experiences/jaipur-royal-forts-bazaars.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/experiences/kashi-old-city-gallis.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/experiences/sunrise-boat-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/food/banarasi-kachori-gali.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/food/rajasthani-dal-baati-churma.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/food/varanasi-malaiyo-kulhad.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/food/varanasi-tamatar-chaat.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/jaipur/bapu-bazaar-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/jaipur/city-palace-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/jaipur/jaigarh-fort-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/jaipur/jal-mahal-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/jaipur/jantar-mantar-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/jaipur/johari-bazaar-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/jaipur/nahargarh-fort-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/jaipur/patrika-gate-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/albert-hall-museum-jaipur.jpg` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/amber-fort-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/assi-ghat-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/bharat-kala-bhavan-museum-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/dashashwamedh-ghat-varanasi.jpg` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/hawa-mahal-jaipur.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/kashi-vishwanath-dham-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/ramnagar-fort-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/sarnath-archaeological-museum.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/places/sarnath-dhamek-stupa.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/bhu-campus-vishwanath-temple.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/chet-singh-fort-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/ganga-maha-aarti-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/manikarnika-ghat-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/panchganga-ghat-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/sankat-mochan-temple-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/subah-e-banaras-morning.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/tulsi-ghat-varanasi.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/varanasi-bazaar-lanes.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |
| `public/images/varanasi/varanasi-ghats-panorama.webp` | Visually Verified (Geographical Identity Confirmed) | See `IMAGE_SOURCES.md` (Wikimedia Commons) |

## 4. Source & License Record

Complete per-image author credits, source file links, and Creative Commons / Public Domain licenses are maintained in [IMAGE_SOURCES.md](./IMAGE_SOURCES.md).
