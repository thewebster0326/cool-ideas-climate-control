// Cool Ideas Climate Control: shared UI behaviour
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // footer year
  document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

  // nav: scrolled state + mobile menu
  const nav = document.getElementById('nav');
  if (nav){
    const onScroll = () => nav.classList.toggle('scrolled', scrollY > 40);
    addEventListener('scroll', onScroll, { passive: true }); onScroll();
    const btn = nav.querySelector('.menu-btn');
    if (btn){
      btn.addEventListener('click', () => {
        const open = nav.classList.toggle('open');
        btn.setAttribute('aria-expanded', open);
      });
      nav.querySelectorAll('.mobile-menu a').forEach(a => a.addEventListener('click', () => {
        nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false');
      }));
      const tg = nav.querySelector('.m-toggle');
      if (tg) tg.addEventListener('click', () => {
        const g = tg.parentElement, o = g.classList.toggle('open');
        tg.setAttribute('aria-expanded', o);
      });
      addEventListener('keydown', e => { if (e.key === 'Escape'){ nav.classList.remove('open'); btn.setAttribute('aria-expanded', 'false'); } });
    }
  }


  // frost sparkle trail behind the ice cursor (mouse only, not for reduced motion)
  if (!reduce && matchMedia('(hover:hover) and (pointer:fine)').matches){
    let last = 0, lx = 0, ly = 0;
    addEventListener('pointermove', e => {
      const now = performance.now(), d = Math.hypot(e.clientX - lx, e.clientY - ly);
      if (now - last < 45 || d < 14) return;
      last = now; lx = e.clientX; ly = e.clientY;
      const dot = document.createElement('span');
      dot.className = 'frost-dot';
      dot.style.left = e.clientX + 'px'; dot.style.top = e.clientY + 'px';
      dot.style.setProperty('--dx', ((Math.random() - .5) * 24).toFixed(1) + 'px');
      dot.style.setProperty('--dy', (8 + Math.random() * 16).toFixed(1) + 'px');
      document.body.appendChild(dot);
      dot.addEventListener('animationend', () => dot.remove());
    }, { passive: true });
  }

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.rv').forEach(el => io.observe(el));

  // 3D tilt on cards, photos and service visuals
  if (!reduce && matchMedia('(hover:hover)').matches){
    document.querySelectorAll('.tilt').forEach(el => {
      const max = el.classList.contains('card') ? 9 : 7;
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transition = 'transform .12s ease-out, box-shadow .4s';
        el.style.setProperty('--ry', ((x - .5) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((.5 - y) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (x * 100) + '%');
        el.style.setProperty('--my', (y * 100) + '%');
      });
      el.addEventListener('pointerleave', () => {
        el.style.transition = '';
        el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
      });
    });
  }

  // services page: highlight the section in view in the sticky quick-nav
  const svcLinks = document.querySelectorAll('.svc-nav a');
  if (svcLinks.length){
    const map = new Map([...svcLinks].map(a => [a.getAttribute('href').slice(1), a]));
    const so = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting){
        svcLinks.forEach(a => a.classList.remove('on'));
        const a = map.get(e.target.id);
        if (a){ a.classList.add('on'); a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: reduce ? 'auto' : 'smooth' }); }
      }
    }), { rootMargin: '-45% 0px -50% 0px' });
    document.querySelectorAll('.svc[id]').forEach(s => so.observe(s));
  }

  // quote form -> WhatsApp (pre-select service from ?service=)
  const form = document.querySelector('form.quote');
  if (form){
    const pre = new URLSearchParams(location.search).get('service');
    if (pre){
      const opt = [...form.service.options].find(o => o.value.toLowerCase().startsWith(pre.toLowerCase()));
      if (opt) form.service.value = opt.value;
    }
    form.addEventListener('submit', e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(form));
      const note = form.querySelector('.fine');
      if (!d.name.trim() || !d.service){
        note.textContent = 'Please add your name and choose a service.';
        note.style.color = '#c0392b';
        (!d.name.trim() ? form.name : form.service).focus();
        return;
      }
      note.textContent = 'Opens WhatsApp with your message ready to send.'; note.style.color = '';
      const text = [
        `Hi Cool Ideas, I'd like a quote.`,
        `Name: ${d.name.trim()}`,
        `Service: ${d.service}`,
        `Property: ${d.type}`,
        d.area.trim() && `Area: ${d.area.trim()}`,
        d.msg.trim() && `Details: ${d.msg.trim()}`
      ].filter(Boolean).join('\n');
      window.open('https://wa.me/27753190918?text=' + encodeURIComponent(text), '_blank', 'noopener');
    });
  }
})();
