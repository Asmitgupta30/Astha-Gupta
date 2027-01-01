/* ==========================================================================
   Astha Gupta: Painting Gallery and Lightbox
   Add collection objects to COLLECTIONS below. Place image files inside
   assets/images/art/ and reference them with relative paths.

   Example entry:
   {
     id: 'watercolour',
     title: 'Watercolour studies',
     description: 'Small works on cold-pressed paper.',
     works: [
       {
         src: 'assets/images/art/study-01.jpg',
         alt: 'Short visual description of the painting',
         caption: 'Title, medium, year'
       }
     ]
   }
   ========================================================================== */

(function () {
  'use strict';

  const COLLECTIONS = [];

  const gridEl = document.getElementById('galleryGrid');
  const detailEl = document.getElementById('albumDetail');
  const emptyEl = document.getElementById('galleryEmpty');
  const modal = document.getElementById('art-modal');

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

  let activeWorks = [];
  let activeIndex = 0;
  let lastTrigger = null;

  const modalImg = document.getElementById('modalImg');
  const modalCap = document.getElementById('modalCap');
  const modalClose = document.getElementById('modalClose');
  const modalPrev = document.getElementById('modalPrev');
  const modalNext = document.getElementById('modalNext');

  function openModal(works, index, triggerEl) {
    if (!modal || !modalImg || !modalCap || !works.length) return;
    activeWorks = works;
    activeIndex = index;
    lastTrigger = triggerEl || document.activeElement;
    updateModal();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    if (modalClose) modalClose.focus();
  }

  function updateModal() {
    const item = activeWorks[activeIndex];
    if (!item || !modalImg || !modalCap) return;
    const validSrc = safeUrl(item.src);
    modalImg.src = validSrc || 'assets/images/favicon.svg';
    modalImg.alt = item.alt || item.caption || 'Painting';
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
      if (!activeWorks.length) return;
      activeIndex = (activeIndex - 1 + activeWorks.length) % activeWorks.length;
      updateModal();
    });
  }
  if (modalNext) {
    modalNext.addEventListener('click', () => {
      if (!activeWorks.length) return;
      activeIndex = (activeIndex + 1) % activeWorks.length;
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

    if (COLLECTIONS.length === 0) {
      gridEl.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      return;
    }

    if (emptyEl) emptyEl.hidden = true;
    gridEl.hidden = false;
    clearNode(gridEl);

    COLLECTIONS.forEach((col) => {
      const card = makeEl('article', 'gallery-card');
      const btn = makeEl('button', 'gallery-trigger');
      btn.type = 'button';

      const cover = col.works && col.works[0];
      const coverSrc = cover ? safeUrl(cover.src) : '';
      if (cover && coverSrc) {
        const img = document.createElement('img');
        img.src = coverSrc;
        img.alt = cover.alt || col.title;
        img.loading = 'lazy';
        btn.appendChild(img);
      }

      const meta = makeEl('div', 'gallery-meta');
      meta.appendChild(makeEl('h2', '', col.title));
      const count = col.works ? col.works.length : 0;
      meta.appendChild(makeEl('span', 'gallery-count', count === 1 ? '1 work' : count + ' works'));
      if (col.description) meta.appendChild(makeEl('p', '', col.description));

      btn.appendChild(meta);
      btn.addEventListener('click', () => renderAlbum(col));
      card.appendChild(btn);
      gridEl.appendChild(card);
    });
  }

  function renderAlbum(col) {
    gridEl.hidden = true;
    if (emptyEl) emptyEl.hidden = true;
    detailEl.hidden = false;
    clearNode(detailEl);

    const header = makeEl('div', 'album-header');
    const backBtn = makeEl('button', 'text-link', 'Back to collections');
    backBtn.type = 'button';
    backBtn.addEventListener('click', renderGrid);
    header.appendChild(backBtn);
    header.appendChild(makeEl('h2', '', col.title));
    if (col.description) header.appendChild(makeEl('p', '', col.description));

    const masonry = makeEl('div', 'art-masonry');
    (col.works || []).forEach((work, i) => {
      const fig = makeEl('figure', 'art-figure');
      const btn = makeEl('button', 'art-btn');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Inspect ' + (work.caption || work.alt || 'painting'));

      const imgSrc = safeUrl(work.src);
      if (!imgSrc) return;
      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = work.alt || work.caption || 'Painting';
      img.loading = 'lazy';
      btn.appendChild(img);
      btn.addEventListener('click', () => openModal(col.works, i, btn));

      fig.appendChild(btn);
      if (work.caption) fig.appendChild(makeEl('figcaption', '', work.caption));
      masonry.appendChild(fig);
    });

    detailEl.appendChild(header);
    detailEl.appendChild(masonry);
  }

  renderGrid();
})();
