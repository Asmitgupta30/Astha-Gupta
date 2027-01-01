/* ==========================================================================
   Astha Gupta: Square Travel Photo Albums and Lightbox
   Each square tile holds a collection of photographs inside. Hovering or
   focusing a tile reveals where the album is from and what it contains.

   Sample photographs below are sourced from Wikimedia Commons for layout
   preview. Replace image files inside assets/images/travel/ and edit TRIPS
   below with personal travel photos and notes.
   ========================================================================== */

(function () {
  'use strict';

  const TRIPS = [
    {
      id: 'tubingen',
      title: 'Tübingen',
      location: 'Baden-Württemberg, Germany',
      dates: 'Sample album, MS thesis city (2025 to 2026)',
      description: 'Riverside houses along the Neckar, Schloss Hohentübingen courtyard, and views of the old town. Sample Wikimedia Commons photos.',
      photos: [
        {
          src: 'assets/images/travel/tubingen/photo-01.jpg',
          alt: 'Historic coloured houses along the Neckar riverfront in Tübingen',
          caption: 'Neckarfront, Tübingen (sample photo via Wikimedia Commons)'
        },
        {
          src: 'assets/images/travel/tubingen/photo-02.jpg',
          alt: 'Courtyard of Schloss Hohentübingen overlooking Tübingen',
          caption: 'Schloss Hohentübingen courtyard (sample photo via Wikimedia Commons)'
        },
        {
          src: 'assets/images/travel/tubingen/photo-03.jpg',
          alt: 'Riverbank view of the Neckarfront facades in Tübingen',
          caption: 'Evening facades along the Neckar (sample photo via Wikimedia Commons)'
        }
      ]
    },
    {
      id: 'bengaluru',
      title: 'Bengaluru',
      location: 'Karnataka, India',
      dates: 'Sample album, summer research city (2024)',
      description: 'Stone architecture at IISc, the Lalbagh glasshouse, and civic landmarks across the city. Sample Wikimedia Commons photos.',
      photos: [
        {
          src: 'assets/images/travel/bengaluru/photo-01.jpg',
          alt: 'Main stone building of the Indian Institute of Science in Bengaluru',
          caption: 'IISc Main Building, Bengaluru (sample photo via Wikimedia Commons)'
        },
        {
          src: 'assets/images/travel/bengaluru/photo-02.jpg',
          alt: 'Glasshouse and fountain inside Lalbagh Botanical Garden in Bengaluru',
          caption: 'Lalbagh glasshouse and fountain (sample photo via Wikimedia Commons)'
        },
        {
          src: 'assets/images/travel/bengaluru/photo-03.jpg',
          alt: 'Wide panoramic view of Vidhana Soudha in Bengaluru',
          caption: 'Vidhana Soudha panorama (sample photo via Wikimedia Commons)'
        }
      ]
    },
    {
      id: 'varanasi',
      title: 'Varanasi',
      location: 'Uttar Pradesh, India',
      dates: 'Sample album, internship city (2023)',
      description: 'Steps along Dashashwamedh Ghat, evening Ganga aarti, and views from the river. Sample Wikimedia Commons photos.',
      photos: [
        {
          src: 'assets/images/travel/varanasi/photo-01.jpg',
          alt: 'Steps and boats along Dashashwamedh Ghat on the Ganges in Varanasi',
          caption: 'Dashashwamedh Ghat, Varanasi (sample photo via Wikimedia Commons)'
        },
        {
          src: 'assets/images/travel/varanasi/photo-03.jpg',
          alt: 'View of Dashashwamedh Ghat buildings from the river in Varanasi',
          caption: 'Ghat waterfront from the Ganges (sample photo via Wikimedia Commons)'
        },
        {
          src: 'assets/images/travel/varanasi/photo-02.jpg',
          alt: 'Wide panoramic view of evening ceremony at Dashashwamedh Ghat in Varanasi',
          caption: 'Evening aarti panorama (sample photo via Wikimedia Commons)'
        }
      ]
    },
    {
      id: 'odisha-coast',
      title: 'Gopalpur and Odisha Coast',
      location: 'Ganjam, Odisha, India',
      dates: 'Sample album, near IISER Berhampur (2021 to 2026)',
      description: 'The Gopalpur lighthouse, Bay of Bengal shoreline, and open coastal horizons. Sample Wikimedia Commons photos.',
      photos: [
        {
          src: 'assets/images/travel/odisha/photo-02.jpg',
          alt: 'Lighthouse overlooking the coast at Gopalpur-on-Sea in Odisha',
          caption: 'Gopalpur lighthouse, Odisha (sample photo via Wikimedia Commons)'
        },
        {
          src: 'assets/images/travel/odisha/photo-03.jpg',
          alt: 'Sandy shoreline and waves at Gopalpur-on-Sea beach in Odisha',
          caption: 'Gopalpur-on-Sea beach (sample photo via Wikimedia Commons)'
        },
        {
          src: 'assets/images/travel/odisha/photo-01.jpg',
          alt: 'Wide panoramic view of Gopalpur Sea Beach along the Bay of Bengal',
          caption: 'Gopalpur coast panorama (sample photo via Wikimedia Commons)'
        }
      ]
    }
  ];

  const gridEl = document.getElementById('travelGrid');
  const detailEl = document.getElementById('travelDetail');
  const emptyEl = document.getElementById('travelEmpty');
  const modal = document.getElementById('travel-modal');

  if (!gridEl || !detailEl) return;

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === 'string') el.textContent = text;
    return el;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  const safeUrl = (url) => {
    if (typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed || trimmed.includes('..') || /[\s\\<>]/.test(trimmed)) return '';
    if (/^assets\/[a-zA-Z0-9._/-]+$/.test(trimmed)) return trimmed;
    try {
      const parsed = new URL(trimmed);
      return parsed.protocol === 'https:' ? parsed.href : '';
    } catch {
      return '';
    }
  };

  let activePhotos = [];
  let activeIndex = 0;
  let lastTrigger = null;

  const modalImg = document.getElementById('travelModalImg');
  const modalCap = document.getElementById('travelModalCap');
  const modalClose = document.getElementById('travelModalClose');
  const modalPrev = document.getElementById('travelModalPrev');
  const modalNext = document.getElementById('travelModalNext');

  function openModal(photos, index, triggerEl) {
    if (!modal || !modalImg || !modalCap || !photos.length) return;
    activePhotos = photos;
    activeIndex = index;
    lastTrigger = triggerEl || document.activeElement;
    updateModal();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    if (modalClose) modalClose.focus();
  }

  function updateModal() {
    const item = activePhotos[activeIndex];
    if (!item || !modalImg || !modalCap) return;
    const validSrc = safeUrl(item.src);
    modalImg.src = validSrc || 'assets/images/favicon.svg';
    modalImg.alt = item.alt || item.caption || 'Travel photograph';
    modalCap.textContent = item.caption || '';
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
      lastTrigger = null;
    }
  }

  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (modalPrev) {
    modalPrev.addEventListener('click', () => {
      if (!activePhotos.length) return;
      activeIndex = (activeIndex - 1 + activePhotos.length) % activePhotos.length;
      updateModal();
    });
  }
  if (modalNext) {
    modalNext.addEventListener('click', () => {
      if (!activePhotos.length) return;
      activeIndex = (activeIndex + 1) % activePhotos.length;
      updateModal();
    });
  }
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  window.addEventListener('keydown', (e) => {
    if (!modal || !modal.classList.contains('open')) return;
    if (e.key === 'Escape') closeModal();
    else if (e.key === 'ArrowLeft' && modalPrev) modalPrev.click();
    else if (e.key === 'ArrowRight' && modalNext) modalNext.click();
  });

  function renderGrid() {
    detailEl.hidden = true;
    clearNode(detailEl);

    if (TRIPS.length === 0) {
      gridEl.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    gridEl.hidden = false;
    clearNode(gridEl);

    TRIPS.forEach((trip) => {
      const btn = makeEl('button', 'travel-tile');
      btn.type = 'button';
      const count = trip.photos ? trip.photos.length : 0;
      const countLabel = count === 1 ? '1 photo' : count + ' photos';
      btn.setAttribute('aria-label', trip.title + ', ' + (trip.location || '') + ' (' + countLabel + '). Open album.');

      const cover = trip.photos && trip.photos[0];
      const coverSrc = cover ? safeUrl(cover.src) : '';
      if (cover && coverSrc) {
        const img = document.createElement('img');
        img.src = coverSrc;
        img.alt = cover.alt || trip.title;
        img.loading = 'lazy';
        btn.appendChild(img);
      }

      const overlay = makeEl('div', 'travel-overlay');
      const metaText = [trip.location, countLabel].filter(Boolean).join(', ');
      overlay.appendChild(makeEl('span', 'travel-overlay-meta', metaText));
      overlay.appendChild(makeEl('h2', '', trip.title));
      if (trip.description) {
        overlay.appendChild(makeEl('p', '', trip.description));
      }

      btn.appendChild(overlay);
      btn.addEventListener('click', () => renderTrip(trip));
      gridEl.appendChild(btn);
    });
  }

  function renderTrip(trip) {
    gridEl.hidden = true;
    if (emptyEl) emptyEl.hidden = true;
    detailEl.hidden = false;
    clearNode(detailEl);

    const header = makeEl('div', 'album-header');
    const backBtn = makeEl('button', 'text-link', 'Back to albums');
    backBtn.type = 'button';
    backBtn.addEventListener('click', renderGrid);
    header.appendChild(backBtn);
    header.appendChild(makeEl('h2', '', trip.title));
    const subParts = [];
    if (trip.location) subParts.push(trip.location);
    if (trip.dates) subParts.push(trip.dates);
    if (subParts.length) header.appendChild(makeEl('span', 'gallery-count', subParts.join(', ')));
    if (trip.description) header.appendChild(makeEl('p', '', trip.description));

    const masonry = makeEl('div', 'art-masonry');
    (trip.photos || []).forEach((photo, i) => {
      const fig = makeEl('figure', 'art-figure');
      const btn = makeEl('button', 'art-btn');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Inspect ' + (photo.caption || photo.alt || 'travel photograph'));

      const imgSrc = safeUrl(photo.src);
      if (!imgSrc) return;
      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = photo.alt || photo.caption || 'Travel photograph';
      img.loading = 'lazy';
      btn.appendChild(img);
      btn.addEventListener('click', () => openModal(trip.photos, i, btn));

      fig.appendChild(btn);
      if (photo.caption) fig.appendChild(makeEl('figcaption', '', photo.caption));
      masonry.appendChild(fig);
    });

    detailEl.appendChild(header);
    detailEl.appendChild(masonry);
    detailEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  renderGrid();
})();
