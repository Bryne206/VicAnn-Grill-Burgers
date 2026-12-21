// VicAnn Grill & Burgers
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* Loading, in the installed app only: the grill bars light up one by one as the hero gets ready,
     then widen until they become the yellow of the homepage */
  const root = document.documentElement;
  const loader = $('.loader');
  const installed = root.classList.contains('app');
  if (!installed) loader.remove();
  else {
    const bars = $$('.bar', loader).reverse(); // the fire is below, so the lowest bar lights first
    const theme = $('meta[name="theme-color"]');
    const cheddar = theme.content;
    const waits = [
      ...$$('.layer').map(img => img.decode()),
      document.fonts.load('1em Shrikhand'),
      document.fonts.load('1em "Hanken Grotesk"')
    ];
    const shortest = calm ? 300 : 1500, longest = 7000;
    let ready = 0;
    waits.forEach(w => w.catch(() => {}).then(() => { ready++; }));
    theme.content = '#1e1410';

    const openUp = () => {
      theme.content = cheddar;
      loader.classList.add('open');
      setTimeout(() => {
        root.classList.remove('loading');
        if (calm) return loader.remove();
        loader.animate({ opacity: [1, 0] }, { duration: 200, fill: 'forwards' }).finished.then(() => loader.remove());
      }, calm ? 0 : 520);
    };
    const lit = performance.now();
    const heatUp = now => {
      const time = now - lit;
      const heat = time > longest ? 1 : clamp(Math.min(time / shortest, ready / waits.length));
      loader.style.setProperty('--heat', heat.toFixed(3));
      bars.forEach((b, i) => b.classList.toggle('hot', heat >= (i + 1) / bars.length));
      if (heat < 1) requestAnimationFrame(heatUp);
      else setTimeout(openUp, calm ? 0 : 180);
    };
    requestAnimationFrame(heatUp);
  }

  /* Hero: scrolling takes the burger apart, layer by layer */
  const hero = $('.hero');
  const parts = $$('.part');
  if (!calm) {
    let shown = 0, target = 0, ticking = false;
    const step = () => {
      shown += (target - shown) * 0.14;
      if (Math.abs(target - shown) < 0.0005) shown = target;
      const t = clamp((shown - 0.04) / 0.5);
      const e = t * t * (3 - 2 * t);
      hero.style.setProperty('--e', e.toFixed(4));
      hero.classList.toggle('apart', e > 0.34);
      parts.forEach((p, i) => p.classList.toggle('on', shown > 0.44 + i * 0.07));
      ticking = shown !== target;
      if (ticking) requestAnimationFrame(step);
    };
    const onScroll = () => {
      target = clamp(scrollY / (hero.offsetHeight - innerHeight));
      if (!ticking) { ticking = true; requestAnimationFrame(step); }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  /* Header: current section */
  const nav = $('#site-nav');
  const links = $$('a', nav);
  const toggle = $('.nav-toggle');
  const header = $('.site-header');
  const sections = links.map(a => $(a.getAttribute('href')));
  const markSection = () => {
    let current = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= innerHeight * 0.4) current = i;
    });
    // The last section is too short to reach the line above, so use the page end
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 4) current = sections.length - 1;
    links.forEach((a, i) => {
      a.classList.toggle('active', i === current);
      if (i === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', markSection, { passive: true });
  addEventListener('resize', markSection);
  markSection();

  const setNav = open => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Close' : 'Browse';
  };
  toggle.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); toggle.focus(); }
  });

  /* Installing the app */
  const installButtons = $$('.install');
  const offerInstall = on => installButtons.forEach(b => { b.hidden = !on; });
  const apple = 'standalone' in navigator && navigator.maxTouchPoints > 1;
  let prompt = null;
  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    prompt = e;
    offerInstall(true);
  });
  addEventListener('appinstalled', () => { prompt = null; offerInstall(false); });
  if (apple && !installed) offerInstall(true);
  installButtons.forEach(b => b.addEventListener('click', () => {
    setNav(false);
    if (!prompt) return $('.install-help').showModal();
    prompt.prompt();
    prompt = null; // a prompt can only be used once
    offerInstall(false);
  }));
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }

  /* Photos fade in as they load */
  $$('.photo').forEach(p => {
    const img = $('img', p);
    const show = () => p.classList.add('loaded');
    if (img.complete) return show();
    img.addEventListener('load', show);
    img.addEventListener('error', show);
  });

  /* Menu filters */
  const items = $$('.menu-grid .item');
  const buttons = $$('.filters button');
  const applyFilter = f => {
    items.forEach(it => { it.hidden = f !== 'all' && !it.classList.contains(f); });
  };
  buttons.forEach(btn => btn.addEventListener('click', () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b === btn));
    const run = () => applyFilter(btn.dataset.filter);
    if (!document.startViewTransition || calm) return run();
    // Names exist only while filtering, so the fixed header stays on top otherwise
    items.forEach((it, i) => { it.style.viewTransitionName = `dish-${i}`; });
    header.style.viewTransitionName = 'site-header';
    document.startViewTransition(run).finished.finally(() => {
      items.forEach(it => { it.style.viewTransitionName = ''; });
      header.style.viewTransitionName = '';
    });
  }));

  /* Opening hours, in Ghana time */
  const hour = +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Accra' }).format(new Date());
  const status = $('.status');
  status.textContent = hour >= 11 && hour < 23 ? 'We’re open now.' : 'Closed right now.';
  status.hidden = false;
  $('.year').textContent = new Date().getFullYear();
})();
