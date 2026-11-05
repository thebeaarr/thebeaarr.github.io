// Highlight the sidebar link for the section currently in view, and keep the footer year current.
(() => {
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  const links = new Map(
    [...document.querySelectorAll('.nav a')].map((a) => [a.getAttribute('href').slice(1), a])
  );
  if (!('IntersectionObserver' in window) || links.size === 0) return;

  const setActive = (id) => links.forEach((a, key) => a.classList.toggle('active', key === id));

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries.filter((e) => e.isIntersecting);
      if (visible.length) setActive(visible[0].target.id);
    },
    { rootMargin: '-35% 0px -60% 0px' }
  );
  links.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) observer.observe(el);
  });
})();
