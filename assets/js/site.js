/* ==========================================================================
   Astha Gupta: Shared Site Interactions
   Navigation toggle, header scroll state, home status notes, assay tabs,
   and footer year.
   ========================================================================== */

(function () {
  'use strict';

  const nav = document.getElementById('nav');
  if (nav) {
    const updateHeader = () => {
      nav.classList.toggle('scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', updateHeader, { passive: true });
    updateHeader();
  }

  const menuBtn = document.getElementById('menuBtn');
  const navLinks = document.getElementById('navLinks');
  if (menuBtn && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove('open');
      if (nav) nav.classList.remove('menu-open');
      menuBtn.setAttribute('aria-expanded', 'false');
    };

    menuBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = navLinks.classList.toggle('open');
      if (nav) nav.classList.toggle('menu-open', isOpen);
      menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', (e) => {
      if (navLinks.classList.contains('open') && nav && !nav.contains(e.target)) {
        closeMenu();
      }
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navLinks.classList.contains('open')) {
        closeMenu();
        menuBtn.focus();
      }
    });
  }

  const statusText = document.getElementById('statusText');
  const statusBtn = document.getElementById('statusBtn');
  if (statusText && statusBtn) {
    const notes = [
      'BS-MS graduate in Biological Sciences, IISER Berhampur (2021 to 2026).',
      'MS thesis completed in the Jansen Lab at IFIB, University of Tübingen.',
      'GATE Life Sciences qualified (2025); seeking a PhD in RNA and neuronal cell biology.',
      'Away from the bench: dancing, singing, painting, cooking, and occasional writing.'
    ];
    let idx = 0;
    statusBtn.addEventListener('click', () => {
      idx = (idx + 1) % notes.length;
      statusText.textContent = notes[idx];
    });
  }

  // Assay workflow tabs on skills.html
  const tabs = Array.from(document.querySelectorAll('[data-workflow-tab]'));
  const panels = Array.from(document.querySelectorAll('[data-workflow-panel]'));
  if (tabs.length && panels.length) {
    const activateTab = (targetId) => {
      tabs.forEach((tab) => {
        const selected = tab.getAttribute('data-workflow-tab') === targetId;
        tab.setAttribute('aria-selected', selected ? 'true' : 'false');
        tab.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((panel) => {
        panel.hidden = panel.getAttribute('data-workflow-panel') !== targetId;
      });
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        activateTab(tab.getAttribute('data-workflow-tab'));
      });
      tab.addEventListener('keydown', (e) => {
        let next = index;
        if (e.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else return;
        e.preventDefault();
        const nextTab = tabs[next];
        activateTab(nextTab.getAttribute('data-workflow-tab'));
        nextTab.focus();
      });
    });
  }

  const printCvBtn = document.getElementById('printCvBtn');
  if (printCvBtn) {
    printCvBtn.addEventListener('click', () => {
      window.print();
    });
  }

  const yr = document.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());
})();
