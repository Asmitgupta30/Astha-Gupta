/* ==========================================================================
   Astha Gupta: Blog Posts Data and Safe Reader
   Add new articles to the POSTS array below. Every string is rendered via
   textContent (no raw HTML injection).

   Example entry:
   {
     slug: 'troubleshooting-protein-expression',
     date: '2026-08-12',
     category: 'Lab Notes',
     title: 'Diagnosing a stalled recombinant expression construct',
     summary: 'Short one-sentence description shown in the blog index.',
     paragraphs: [
       'First paragraph of the post.',
       'Second paragraph of the post.'
     ]
   }
   ========================================================================== */

(function () {
  'use strict';

  const POSTS = [];

  const listEl = document.getElementById('postList');
  const readerEl = document.getElementById('postReader');
  const emptyEl = document.getElementById('postEmpty');

  if (!listEl || !readerEl) return;

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (typeof text === 'string') el.textContent = text;
    return el;
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function showIndex() {
    readerEl.hidden = true;
    clearNode(readerEl);
    if (POSTS.length === 0) {
      listEl.hidden = true;
      if (emptyEl) emptyEl.hidden = false;
      return;
    }
    if (emptyEl) emptyEl.hidden = true;
    listEl.hidden = false;
    clearNode(listEl);

    POSTS.forEach((post) => {
      const row = makeEl('article', 'post-row');
      const dateCol = makeEl('div', 'post-date', post.date);

      const btn = makeEl('button', 'post-link');
      btn.type = 'button';
      btn.appendChild(makeEl('h2', '', post.title));
      btn.appendChild(makeEl('p', '', post.summary));
      if (post.category) {
        btn.appendChild(makeEl('div', 'post-meta-line', post.category));
      }
      btn.addEventListener('click', () => {
        window.location.hash = post.slug;
      });

      row.appendChild(dateCol);
      row.appendChild(btn);
      listEl.appendChild(row);
    });
  }

  function showPost(post) {
    listEl.hidden = true;
    if (emptyEl) emptyEl.hidden = true;
    readerEl.hidden = false;
    clearNode(readerEl);

    const header = makeEl('div', 'post-reader-header');
    const backBtn = makeEl('button', 'text-link', 'Back to all posts');
    backBtn.type = 'button';
    backBtn.addEventListener('click', () => {
      window.location.hash = '';
      showIndex();
    });

    header.appendChild(backBtn);
    header.appendChild(makeEl('h2', '', post.title));
    const meta = post.category ? post.date + ', ' + post.category : post.date;
    header.appendChild(makeEl('div', 'post-date', meta));

    const body = makeEl('div', 'post-reader-body');
    const paragraphs = Array.isArray(post.paragraphs) ? post.paragraphs : [];
    paragraphs.forEach((text) => {
      if (typeof text === 'string') {
        body.appendChild(makeEl('p', '', text));
      }
    });

    readerEl.appendChild(header);
    readerEl.appendChild(body);
    readerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function syncFromHash() {
    const slug = window.location.hash.replace(/^#/, '');
    if (!slug || !/^[a-z0-9-]+$/i.test(slug)) {
      showIndex();
      return;
    }
    const found = POSTS.find((p) => p && typeof p.slug === 'string' && p.slug === slug);
    if (found) showPost(found);
    else showIndex();
  }

  window.addEventListener('hashchange', syncFromHash);
  syncFromHash();
})();
