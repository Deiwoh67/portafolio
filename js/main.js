(() => {
  'use strict';
  const $  = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;

  $('#year').textContent = new Date().getFullYear();

  /* ---------- Fondo 3D: campo de estrellas con perspectiva ---------- */
  const bg = $('#bg'), g = bg.getContext('2d');
  const COLORS = ['#42e8ff', '#ff4fd8', '#a78bfa', '#ffffff'];
  let W, H, stars = [], scrollVel = 0, lastY = scrollY, mouseX = 0, mouseY = 0;

  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    bg.width = W * d; bg.height = H * d;
    g.setTransform(d, 0, 0, d, 0, 0);
    const n = W < 700 ? 110 : 220;
    stars = Array.from({ length: n }, () => newStar(true));
  }
  function newStar(anywhere) {
    return {
      x: (Math.random() - .5) * 2 * W,
      y: (Math.random() - .5) * 2 * H,
      z: anywhere ? Math.random() * W + 1 : W,
      c: COLORS[(Math.random() * COLORS.length) | 0]
    };
  }
  function drawStars() {
    g.clearRect(0, 0, W, H);
    const speed = (reduce ? 0 : 0.7) + scrollVel * 0.6;
    const cx = W / 2 + mouseX * 40, cy = H / 2 + mouseY * 40;
    for (const s of stars) {
      const px = (s.x / s.z) * W * .5 + cx, py = (s.y / s.z) * W * .5 + cy;
      s.z -= speed;
      if (s.z < 1 || px < -50 || px > W + 50 || py < -50 || py > H + 50) { Object.assign(s, newStar(false)); continue; }
      const k = 1 - s.z / W, r = k * 2.2 + .3;
      g.globalAlpha = Math.min(1, k * 1.3 + .1);
      g.fillStyle = s.c;
      if (scrollVel > 6) {
        const nx = (s.x / (s.z + speed * 3)) * W * .5 + cx, ny = (s.y / (s.z + speed * 3)) * W * .5 + cy;
        g.strokeStyle = s.c; g.lineWidth = r; g.beginPath(); g.moveTo(nx, ny); g.lineTo(px, py); g.stroke();
      } else g.fillRect(px, py, r, r);
    }
    g.globalAlpha = 1;
  }
  addEventListener('resize', resize);
  addEventListener('scroll', () => { scrollVel = Math.min(Math.abs(scrollY - lastY), 40); lastY = scrollY; }, { passive: true });
  resize();

  /* ---------- Cubo 3D del hero ---------- */
  const cube = $('#cube'), scene = $('#scene'), inner = $('#sceneInner');
  let rx = -22, ry = 30, dragging = false, px0 = 0, py0 = 0, tiltX = 0, tiltY = 0;
  scene.addEventListener('pointerdown', e => { dragging = true; px0 = e.clientX; py0 = e.clientY; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener('pointermove', e => {
    if (dragging) { ry += (e.clientX - px0) * .6; rx -= (e.clientY - py0) * .6; px0 = e.clientX; py0 = e.clientY; }
  });
  const endDrag = () => { dragging = false; };
  scene.addEventListener('pointerup', endDrag); scene.addEventListener('pointercancel', endDrag);

  addEventListener('pointermove', e => {
    mouseX = e.clientX / innerWidth - .5; mouseY = e.clientY / innerHeight - .5;
    if (!coarse) { glow.style.opacity = 1; gx = e.clientX; gy = e.clientY; }
  });

  /* brillo que sigue al cursor */
  const glow = $('#cursorGlow'); let gx = 0, gy = 0, cx2 = 0, cy2 = 0;

  /* ---------- bucle de animación ---------- */
  function frame() {
    drawStars();
    scrollVel *= .9;
    if (!dragging && !reduce) { ry += .45; rx += (-22 - rx) * .02; }
    cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    tiltX += (-mouseY * 16 - tiltX) * .08; tiltY += (mouseX * 22 - tiltY) * .08;
    inner.style.transform = `rotateX(${tiltX}deg) rotateY(${tiltY}deg)`;
    cx2 += (gx - cx2) * .12; cy2 += (gy - cy2) * .12;
    glow.style.transform = `translate(${cx2}px,${cy2}px)`;
    ringTick();
    requestAnimationFrame(frame);
  }

  /* ---------- Texto que se escribe ---------- */
  const phrases = ['Estudiante de 5to de secundaria', 'Apasionado por la informática', 'Creador de juegos con HTML, CSS y JS', 'Listo para mi primera oportunidad'];
  const typed = $('#typed'); let pi = 0, ci = 0, del = false;
  (function type() {
    if (reduce) { typed.textContent = phrases[0]; return; }
    const p = phrases[pi];
    typed.textContent = p.slice(0, ci);
    if (!del && ci === p.length) { del = true; return setTimeout(type, 1700); }
    if (del && ci === 0) { del = false; pi = (pi + 1) % phrases.length; }
    ci += del ? -1 : 1;
    setTimeout(type, del ? 28 : 65);
  })();

  /* ---------- Tarjetas con inclinación 3D ---------- */
  $$('[data-tilt]').forEach(el => {
    const max = +el.dataset.tilt || 10;
    el.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || el.classList.contains('playing')) return;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', x * 100 + '%'); el.style.setProperty('--my', y * 100 + '%');
      el.style.transform = `perspective(900px) rotateX(${(.5 - y) * max}deg) rotateY(${(x - .5) * max}deg) translateZ(10px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });

  /* ---------- Aparición al hacer scroll ---------- */
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { threshold: .12 });
  $$('.reveal').forEach(el => io.observe(el));

  /* ---------- Menú ---------- */
  const burger = $('#burger'), links = $('#links');
  burger.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('a', links).forEach(a => a.addEventListener('click', () => { links.classList.remove('open'); burger.setAttribute('aria-expanded', false); }));
  const secs = $$('main section[id]');
  const spy = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) $$('a', links).forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => spy.observe(s));

  /* ---------- Carrusel 3D de habilidades ---------- */
  const ring = $('#ring'), dots = $$('#dots i');
  let ang = 0, target = 0, hover = false, rdrag = false, rx0 = 0;
  const STEP = 90;
  function ringTick() {
    ang += (target - ang) * .09;
    ring.style.transform = `rotateY(${ang}deg)`;
  }
  function setDots() {
    const k = (((-Math.round(target / STEP)) % 4) + 4) % 4;
    dots.forEach((d, i) => d.classList.toggle('on', i === k));
  }
  function go(n) { target = Math.round(target / STEP) * STEP + n * STEP; setDots(); }
  $('#next').addEventListener('click', () => go(-1));
  $('#prev').addEventListener('click', () => go(1));
  dots.forEach((d, i) => d.addEventListener('click', () => { const k = (((-Math.round(target / STEP)) % 4) + 4) % 4; go(k - i); }));
  ring.addEventListener('pointerdown', e => { rdrag = true; rx0 = e.clientX; ring.setPointerCapture(e.pointerId); });
  ring.addEventListener('pointermove', e => { if (!rdrag) return; target += (e.clientX - rx0) * .5; ang = target; rx0 = e.clientX; });
  const rEnd = () => { if (!rdrag) return; rdrag = false; target = Math.round(target / STEP) * STEP; setDots(); };
  ring.addEventListener('pointerup', rEnd); ring.addEventListener('pointercancel', rEnd);
  const rw = $('#ringWrap');
  rw.addEventListener('pointerenter', () => hover = true); rw.addEventListener('pointerleave', () => hover = false);
  if (!reduce) setInterval(() => { if (!hover && !rdrag && !document.hidden) go(-1); }, 4200);

  /* ---------- Juego: Neon Rush en ventana nueva ---------- */
  function openGame() {
    const w = Math.min(1180, screen.availWidth - 40), h = Math.min(820, screen.availHeight - 40);
    const left = Math.round((screen.availWidth - w) / 2), top = Math.round((screen.availHeight - h) / 2);
    const win = window.open('juego/index.html', 'neonrush', `popup=yes,width=${w},height=${h},left=${left},top=${top}`);
    if (win) win.focus(); else window.open('juego/index.html', '_blank');
  }
  $('#playBtn').addEventListener('click', openGame);
  $('#playBtn2').addEventListener('click', openGame);

  setDots();
  requestAnimationFrame(frame);
})();
