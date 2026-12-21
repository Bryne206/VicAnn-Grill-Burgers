// VicAnn Grill & Burgers
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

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

  /* Header: current section, and the cheese drip that follows it */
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
    links.forEach((a, i) => {
      a.classList.toggle('active', i === current);
      if (i === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    const r = links[current].getBoundingClientRect();
    header.style.setProperty('--drip-x', `${r.left + r.width / 2 - 43}px`);
    // On the hero the header and page are the same colour, so the drip tucks away
    header.style.setProperty('--drip-y', current === 0 ? '-100%' : '0%');
  };
  addEventListener('scroll', markSection, { passive: true });
  addEventListener('resize', markSection);
  document.fonts.ready.then(markSection);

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

  /* Photos open like grate slats the first time they are seen */
  const shots = $$('.shot');
  const reveal = el => {
    el.classList.add('seen');
    setTimeout(() => el.classList.add('done'), 1100);
  };
  const seen = new IntersectionObserver(entries => entries.forEach(en => {
    if (en.isIntersecting) { reveal(en.target); seen.unobserve(en.target); }
  }), { threshold: 0.15 });
  shots.forEach(s => seen.observe(s));

  /* Menu filters */
  const grid = $('.menu-grid');
  const items = $$('.item', grid);
  const buttons = $$('.filters button');
  const applyFilter = f => {
    items.forEach(it => { it.hidden = f !== 'all' && !it.classList.contains(f); });
    grid.classList.toggle('solo', items.filter(it => !it.hidden).length === 1);
  };
  buttons.forEach(btn => btn.addEventListener('click', () => {
    buttons.forEach(b => b.setAttribute('aria-pressed', b === btn));
    items.forEach(it => $('.shot', it).classList.add('seen', 'done'));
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

  /* Gallery: the photo you point at, tap or tab to opens up */
  const photos = $$('.gallery-row button');
  const openPhoto = p => photos.forEach(x => {
    x.classList.toggle('open', x === p);
    x.setAttribute('aria-pressed', x === p);
  });
  photos.forEach(p => {
    p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') openPhoto(p); });
    p.addEventListener('focus', () => openPhoto(p));
    p.addEventListener('click', () => openPhoto(p));
  });

  /* Opening hours, in Ghana time */
  const hour = +new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Africa/Accra' }).format(new Date());
  const status = $('.status');
  status.textContent = hour >= 11 && hour < 23 ? 'We’re open now.' : 'Closed right now.';
  status.hidden = false;
  $('.year').textContent = new Date().getFullYear();

  /* Coals: a glowing bed and rising embers. Moving the pointer stokes the fire. */
  const canvas = $('.embers');
  const ctx = canvas.getContext('2d');
  const sprite = (inner, outer) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, inner); r.addColorStop(0.35, outer); r.addColorStop(1, 'rgba(120,20,0,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return c;
  };
  const coalGlow = sprite('rgba(255,170,60,.9)', 'rgba(226,74,14,.5)');
  const spark = sprite('rgba(255,236,170,1)', 'rgba(255,140,30,.55)');
  let w = 0, h = 0, coals = [], embers = [], stokeX = -1, heat = 0, running = false, last = 0;
  const rand = (a, b) => a + Math.random() * (b - a);

  const size = () => {
    const d = Math.min(devicePixelRatio || 1, 1.5);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * d; canvas.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    coals = Array.from({ length: Math.round(w / 13) }, () => ({
      x: rand(-40, w + 40), y: h - rand(-40, h * 0.3), r: rand(60, 170), f: rand(0.5, 1.6), o: rand(0, 6.28)
    }));
  };
  const spawn = x => embers.push({
    x, y: h - rand(20, h * 0.3), vx: rand(-12, 12), vy: rand(-150, -50), r: rand(3, 9), life: 0, max: rand(1.8, 4.5), o: rand(0, 6.28)
  });
  const paint = (now, dt) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';
    for (const c of coals) {
      const near = stokeX < 0 ? 0 : heat * Math.exp(-(((c.x - stokeX) / 170) ** 2));
      const r = c.r * (1 + near * 0.5);
      ctx.globalAlpha = clamp(0.34 + 0.16 * Math.sin(now * c.f + c.o) + near * 0.4);
      ctx.drawImage(coalGlow, c.x - r, c.y - r * 0.6, r * 2, r * 1.2);
    }
    embers = embers.filter(p => p.life < p.max);
    for (const p of embers) {
      p.life += dt;
      p.x += (p.vx + Math.sin(now * 2 + p.o) * 22) * dt;
      p.y += p.vy * dt;
      const k = 1 - p.life / p.max;
      ctx.globalAlpha = k;
      const r = p.r * (0.4 + k * 0.6);
      ctx.drawImage(spark, p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
  };
  const loop = ms => {
    if (!running) return;
    const now = ms / 1000, dt = Math.min(0.05, now - last || 0.016);
    last = now;
    if (Math.random() < dt * w / 45) spawn(rand(0, w));
    if (heat > 0.1 && Math.random() < dt * 45 * heat) spawn(stokeX + rand(-60, 60));
    heat *= Math.exp(-dt * 1.4);
    paint(now, dt);
    requestAnimationFrame(loop);
  };
  size();
  if (calm) {
    paint(0, 0);
    addEventListener('resize', () => { size(); paint(0, 0); });
  } else {
    addEventListener('resize', size);
    const coalsEl = $('.coals');
    coalsEl.addEventListener('pointermove', e => {
      stokeX = e.clientX;
      heat = clamp(heat + 0.06);
    });
    new IntersectionObserver(([en]) => {
      const start = en.isIntersecting && !running;
      running = en.isIntersecting;
      if (start) { last = 0; requestAnimationFrame(loop); }
    }).observe(coalsEl);
  }
})();
