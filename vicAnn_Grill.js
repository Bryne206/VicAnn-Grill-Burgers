// VicAnn Grill & Burgers
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  /* Light and dark theme. The first choice is made in the page head, before anything is drawn. */
  const root = document.documentElement;
  const header = $('.site-header');
  const themeColor = $('meta[name="theme-color"]');
  const themeButton = $('.theme');
  // Match the phone's status bar to the header
  const paintStatusBar = () => {
    if (root.classList.contains('loading')) return;
    themeColor.content = getComputedStyle(header).getPropertyValue('--head').trim();
  };
  const markTheme = () => {
    themeButton.setAttribute('aria-pressed', root.dataset.theme === 'dark');
    paintStatusBar();
  };
  markTheme();
  themeButton.addEventListener('click', () => {
    const swap = () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      markTheme();
      try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    };
    if (document.startViewTransition && !calm) document.startViewTransition(swap);
    else swap();
  });

  /* iPhones ignore the zoom limit in the viewport tag, so pinching is stopped here */
  ['gesturestart', 'gesturechange'].forEach(type => {
    document.addEventListener(type, e => e.preventDefault(), { passive: false });
  });

  /* Loading, in the installed app only: the grill bars light up one by one as the hero gets ready,
     then widen until they become the yellow of the homepage */
  const loader = $('.loader');
  const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  if (loader && !root.classList.contains('loading')) loader.remove();
  else if (loader) {
    const bars = $$('.bar', loader).reverse(); // the fire is below, so the lowest bar lights first
    const waits = [
      ...$$('.layer').map(img => img.decode()),
      document.fonts.load('1em Shrikhand'),
      document.fonts.load('1em "Hanken Grotesk"')
    ];
    const shortest = calm ? 300 : 1500, longest = 7000;
    let ready = 0;
    waits.forEach(w => w.catch(() => {}).then(() => { ready++; }));
    themeColor.content = '#1e1410';

    const openUp = () => {
      themeColor.content = '#ffb81c';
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
  // Coming back to the homepage should not play it again
  if (installed) sessionStorage.setItem('opened', '1');

  /* Hero: scrolling takes the burger apart, layer by layer */
  const hero = $('.hero');
  const stage = $('.stage');
  const parts = $$('.part');
  if (hero && !calm) {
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
      // Measured against the stage, because the window height changes as a phone hides its address bar
      target = clamp(scrollY / (hero.offsetHeight - stage.offsetHeight));
      if (!ticking) { ticking = true; requestAnimationFrame(step); }
    };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();
  }

  /* In the dark theme the header turns dark once the yellow hero has gone by */
  if (hero) {
    const passHero = () => {
      const past = hero.getBoundingClientRect().bottom <= header.offsetHeight;
      if (past === header.classList.contains('past')) return;
      header.classList.toggle('past', past);
      paintStatusBar();
    };
    addEventListener('scroll', passHero, { passive: true });
    passHero();
  }

  /* Phone navigation */
  const nav = $('#site-nav');
  const toggle = $('.nav-toggle');
  const setNav = open => {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.textContent = open ? 'Close' : 'Browse';
  };
  toggle.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setNav(false); });
  // Going back can restore this page with the navigation still open
  addEventListener('pageshow', e => { if (e.persisted) setNav(false); });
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

  /* Content eases in as it is reached */
  const arrive = new IntersectionObserver(entries => {
    entries.filter(en => en.isIntersecting).forEach((en, i) => {
      en.target.style.setProperty('--wait', `${Math.min(i, 5) * 0.07}s`);
      en.target.classList.add('in');
      arrive.unobserve(en.target);
    });
  }, { rootMargin: '0px 0px -6%' });
  $$('.reveal').forEach(el => arrive.observe(el));

  /* Favorites: arrows for people without a touchscreen */
  const row = $('.row');
  if (row) {
    const arrows = $('.arrows');
    const steps = $$('button', arrows);
    const mark = () => {
      steps[0].disabled = row.scrollLeft < 4;
      steps[1].disabled = row.scrollLeft > row.scrollWidth - row.clientWidth - 4;
    };
    arrows.hidden = false;
    steps.forEach(b => b.addEventListener('click', () => {
      row.scrollBy({ left: b.dataset.step * row.clientWidth * 0.7, behavior: calm ? 'auto' : 'smooth' });
    }));
    row.addEventListener('scroll', mark, { passive: true });
    addEventListener('resize', mark);
    mark();
  }

  /* Menu filters. A link such as menu.html#vegan opens the menu already filtered. */
  const buttons = $$('.filters button');
  if (buttons.length) {
    const groups = $$('.group');
    const applyFilter = f => {
      buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === f));
      groups.forEach(g => {
        const whole = f === 'all' || g.dataset.group === f;
        const items = $$('.item', g);
        items.forEach(it => {
          it.hidden = !whole && it.dataset.tags !== f;
          it.classList.add('in');
        });
        g.hidden = items.every(it => it.hidden);
      });
    };
    buttons.forEach(btn => btn.addEventListener('click', () => {
      const run = () => applyFilter(btn.dataset.filter);
      if (document.startViewTransition && !calm) document.startViewTransition(run);
      else run();
    }));
    const asked = () => {
      const f = location.hash.slice(1);
      if (buttons.some(b => b.dataset.filter === f)) applyFilter(f);
    };
    addEventListener('hashchange', asked);
    asked();
  }

  /* Gallery: a photo grows out of the page, and shrinks back into it */
  const viewer = $('.viewer');
  if (viewer) {
    const big = $('img', viewer);
    let from = null;
    const morph = (start, end, change) => {
      if (!document.startViewTransition || calm) return change();
      start.style.viewTransitionName = 'photo';
      document.startViewTransition(() => {
        start.style.viewTransitionName = '';
        change();
        end.style.viewTransitionName = 'photo';
      }).finished.finally(() => { end.style.viewTransitionName = ''; });
    };
    const close = () => morph(big, from, () => { viewer.close(); from.closest('button').focus({ preventScroll: true }); });
    $$('.gallery-grid button').forEach(b => b.addEventListener('click', () => {
      from = $('img', b);
      big.src = from.src;
      big.alt = from.alt;
      big.width = from.width;
      big.height = from.height;
      $('p', viewer).textContent = from.alt;
      big.decode().catch(() => {}).then(() => morph(from, big, () => viewer.showModal()));
    }));
    viewer.addEventListener('cancel', e => { e.preventDefault(); close(); });
    viewer.addEventListener('click', e => {
      if (e.target === big) return;
      e.preventDefault();
      close();
    });
  }

  /* Booking: there is no server, so this writes the email for the guest to send */
  const book = $('.book');
  if (book) {
    const now = new Date();
    book.elements.date.min = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    book.addEventListener('submit', e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(book));
      const lines = [
        `Name: ${d.name}`, `Phone: ${d.phone}`, `Date: ${d.date}`, `Time: ${d.time}`,
        `People: ${d.people}`, `What for: ${d.reason}`, d.notes && `Notes: ${d.notes}`
      ].filter(Boolean);
      location.href = `mailto:VicAnnGrill@gmail.com?subject=${encodeURIComponent(`Table for ${d.people} on ${d.date}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
    });
  }

  /* Opening hours, in Ghana time */
  const hour = +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Accra' }).format(new Date());
  $$('.status').forEach(s => {
    s.textContent = hour >= 11 && hour < 23 ? 'We’re open now.' : 'Closed right now.';
    s.hidden = false;
  });
  $('.year').textContent = new Date().getFullYear();
})();
