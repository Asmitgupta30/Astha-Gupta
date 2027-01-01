# Astha Gupta: Personal Website

Static multi-page academic and creative website for Astha Gupta (BS-MS Biological Sciences, IISER Berhampur; MS thesis at IFIB, University of Tübingen).

No build step or external framework is required. Open `index.html` through any local HTTP server or publish directly on GitHub Pages.

## Structure and Editable Outlines

- `index.html`: Full-viewport interactive HyPro and smiFISH cellular simulation (`assets/js/hypro-sim.js`) and site directory (includes commented template for adding new directory cards).
- `about.html`: Academic profile, education, languages, teaching, conferences, portrait photo slot, and outlines for publications, talks/posters, and fellowships.
- `research.html`: Research appointments (Jansen Lab at IFIB Tübingen, Laha Lab at IISc Bengaluru, IIT BHU), laboratory context, and outlines for future projects and outputs.
- `skills.html`: Technical skills ledger, interactive HyPro bench-sequence tabs, and outlines for protocols, scripts/notebooks, and datasets.
- `cv.html`: Printable web CV (`Print or save as PDF` uses browser print CSS) plus optional on-screen outlines for future sections marked `.print-hide` so printing stays clean.
- `dance.html`: Featured performances, rehearsal clips, and training/workshop outlines (plus commented HTML entry snippet).
- `music.html`: Recordings/covers, repertoire/practice log, and live performance outlines (plus commented `<audio>` snippet).
- `art.html`: Painting gallery and keyboard-accessible lightbox (`assets/js/gallery.js`) with suggested collection outlines that auto-hide once `COLLECTIONS` has real entries.
- `cooking.html`: Meal categories and a full duplicate-ready recipe template (ingredients, method, notes).
- `travel.html`: Square photo albums (`assets/js/travel.js`) with hover/focus overlays showing where and what each trip is, collection view inside each square, and keyboard-accessible lightbox. Currently seeded with 12 resized sample photographs from Wikimedia Commons (Tübingen, Bengaluru, Varanasi, and Gopalpur-on-Sea) stored under `assets/images/travel/`; replace those files and edit `TRIPS` in `assets/js/travel.js` with Astha's personal photos.

## Sample Travel Photo Credits

Temporary layout-preview images in `assets/images/travel/` are downloaded from Wikimedia Commons (`Tuebingen_Neckarfront.jpg`, `Schlosshof_Hohentübingen-2.JPG`, `Tübingen_-_Neckarfront_04.jpg`, `IISc_Main_Building.jpg`, `Glasshouse_and_fountain_at_lalbagh.jpg`, `Vidhana_Soudha_(Bengaluru)_-_Panoramic_view.jpg`, `Dashashwamedh_Ghat,_Varanasi_1A0A7787.jpg`, `Dasaswamedh_ghat,varanasi.jpg`, `Dashashwamedh_Ghat's_View_Varanasi.jpg`, `Gopalpur_Sea_Beach.jpg`, `Gopalpur_On_Sea_,_Odisha._(_Light_House_).jpg`, `Gopalpur-on-sea_Beach.jpg`). Check individual Commons file pages for license/attribution requirements if publishing publicly before replacing them with personal photographs.
- `blog.html`: Writing index and in-page article reader (`assets/js/posts.js`) with topic buckets and post structure outlines that auto-hide once `POSTS` has real entries.
- `contact.html`: Email, LinkedIn, and optional slots for ORCID, Google Scholar, GitHub, CV PDF, and creative channels.

## Privacy Note

The public HTML intentionally omits Astha's phone number and her referees' personal email addresses and phone numbers. Add them only if she explicitly wants them publicly indexed.

## Adding Content

### Blog posts (`assets/js/posts.js`)
Add objects to the `POSTS` array:
```js
{
  slug: 'my-first-post',
  date: '2026-08-12',
  category: 'Lab Notes',
  title: 'Post title',
  summary: 'One-sentence summary for the index.',
  paragraphs: [
    'First paragraph.',
    'Second paragraph.'
  ]
}
```
Each post is addressable directly via `blog.html#my-first-post`.

### Paintings (`assets/js/gallery.js`)
Drop image files into `assets/images/art/` and add collection objects to the `COLLECTIONS` array following the commented template in `gallery.js`.

### Dance, Music, and Cooking
Add photo/audio/video files inside `assets/images/dance/`, `assets/images/music/`, or `assets/images/cooking/` and insert clean `.ledger-row` entries inside the corresponding HTML page.

### Local preview
```powershell
python -m http.server 8000
```
Then visit `http://localhost:8000`.
