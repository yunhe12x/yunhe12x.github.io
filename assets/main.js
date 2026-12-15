(() => {
  const root = document.documentElement;
  const preference = matchMedia('(prefers-color-scheme: dark)');
  try {
    const saved = localStorage.getItem('theme');
    if (saved === 'dark' || saved === 'light') root.dataset.theme = saved;
  } catch {}
  const dark = () => root.dataset.theme ? root.dataset.theme === 'dark' : preference.matches;

  addEventListener('DOMContentLoaded', () => {
    const theme = document.querySelector('.theme');
    if (theme) {
      function syncTheme() {
        theme.classList.toggle('dark', dark());
        theme.setAttribute('aria-label', dark() ? '切换到浅色' : '切换到深色');
      }
      syncTheme();
      preference.addEventListener('change', syncTheme);
      theme.addEventListener('click', () => {
        root.dataset.theme = dark() ? 'light' : 'dark';
        try { localStorage.setItem('theme', root.dataset.theme); } catch {}
        syncTheme();
      });
    }
    document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());
    document.querySelector('[data-print]')?.addEventListener('click', () => window.print());

    const aliases = { '#capabilities':'work', '#engineering':'work', '#experience':'about' };
    const followAlias = () => {
      const id = aliases[location.hash];
      if (id && document.getElementById(id)) {
        history.replaceState(null, '', '#' + id);
        document.getElementById(id).scrollIntoView();
      }
    };
    followAlias();
    addEventListener('hashchange', followAlias);

    const links = [...document.querySelectorAll('.menu a[href^="#"]')];
    const sections = links.map(link => document.getElementById(link.hash.slice(1)));
    if (!sections.length) return;
    let active = -1;
    function highlight() {
      const next = window.innerHeight + scrollY >= root.scrollHeight - 4
        ? sections.length - 1 : sections.findLastIndex(el => el && el.getBoundingClientRect().top < 180);
      if (next === active) return;
      if (links[active]) links[active].removeAttribute('aria-current');
      if (links[next]) links[next].setAttribute('aria-current', 'location');
      active = next;
    }
    addEventListener('scroll', highlight, { passive:true });
    addEventListener('resize', highlight);
    highlight();
  });
})();
