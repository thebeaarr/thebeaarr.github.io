// Progressive enhancements. The page is fully usable without JavaScript.
(() => {
  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── Footer year ──
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // ── Theme toggle (saved choice wins over the system setting) ──
  const toggle = document.querySelector('.theme-toggle');
  const systemLight = window.matchMedia('(prefers-color-scheme: light)');
  const currentTheme = () => root.dataset.theme || (systemLight.matches ? 'light' : 'dark');
  const syncThemeColor = () => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = currentTheme() === 'light' ? '#f8fafc' : '#0a0f1c';
  };
  syncThemeColor();
  if (toggle) {
    toggle.addEventListener('click', () => {
      const next = currentTheme() === 'light' ? 'dark' : 'light';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* private mode */ }
      syncThemeColor();
    });
  }

  // ── Project filters ──
  const buttons = [...document.querySelectorAll('.filters [data-filter]')];
  const cards = [...document.querySelectorAll('.cards .card')];
  const empty = document.querySelector('.filter-empty');
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.dataset.filter;
      buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      let shown = 0;
      cards.forEach((card) => {
        const match = filter === 'all' || (card.dataset.tags || '').split(' ').includes(filter);
        card.hidden = !match;
        if (match) shown++;
      });
      if (empty) empty.hidden = shown > 0;
    });
  });

  // Following an evidence link to a filtered-out card: reset the filter first.
  document.querySelectorAll('.evidence a').forEach((a) => {
    a.addEventListener('click', () => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target && target.hidden && buttons[0]) buttons[0].click();
    });
  });

  if (!('IntersectionObserver' in window)) return;

  // ── Highlight the sidebar link for the section in view ──
  const links = new Map(
    [...document.querySelectorAll('.nav a')].map((a) => [a.getAttribute('href').slice(1), a])
  );
  const setActive = (id) => links.forEach((a, key) => {
    a.classList.toggle('active', key === id);
    if (key === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  });
  const spy = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (visible.length) setActive(visible[0].target.id);
    },
    { rootMargin: '-35% 0px -60% 0px' }
  );
  links.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });

  // ── Gentle reveal of sections as they scroll in ──
  if (reduceMotion) return;
  const sections = [...document.querySelectorAll('.content .section')].slice(1); // keep the first one instant
  const reveal = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); reveal.unobserve(e.target); }
    }),
    { rootMargin: '0px 0px -10% 0px' }
  );
  sections.forEach((s) => {
    // Sections already on screen (e.g. after a #hash jump) stay visible.
    if (s.getBoundingClientRect().top < window.innerHeight) return;
    s.classList.add('reveal');
    reveal.observe(s);
  });
})();
