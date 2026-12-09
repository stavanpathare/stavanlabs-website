(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // ---- Navigation: sliding pill, active section, mobile menu
  const nav = $('.nav'), links = $('#links'), pill = $('.pill'), burger = $('#burger');
  const anchors = $$('a', links);
  let active = anchors[0];
  const movePill = () => {
    if (!active) return;
    pill.style.width = active.offsetWidth + 'px';
    pill.style.transform = `translateX(${active.offsetLeft}px)`;
  };
  const setActive = (a) => {
    active = a;
    anchors.forEach(l => l.classList.toggle('on', l === a));
    movePill();
  };
  const sectionObs = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) setActive(anchors.find(a => a.hash === '#' + e.target.id));
  }), { rootMargin: '-40% 0px -55% 0px' });
  $$('main section[id]').forEach(s => sectionObs.observe(s));
  setActive(anchors[0]);
  addEventListener('resize', movePill);
  document.fonts?.ready.then(movePill);

  const toggleMenu = (open) => {
    links.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', open);
  };
  burger.addEventListener('click', () => toggleMenu(!links.classList.contains('open')));
  anchors.forEach(a => a.addEventListener('click', () => toggleMenu(false)));
  document.addEventListener('click', e => { if (!e.target.closest('.nav')) toggleMenu(false); });

  // ---- Scroll: nav shadow and the spreading 3D layers
  const rig = $('#rig');
  let sy = 0, tick = false;
  addEventListener('scroll', () => {
    sy = scrollY;
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => {
      nav.classList.toggle('up', sy > 20);
      rig.style.setProperty('--sp', Math.min(sy / (innerHeight * .8), 1).toFixed(3));
      tick = false;
    });
  }, { passive: true });

  // ---- Hero rig follows the pointer with easing
  if (fine && !calm) {
    let tx = 0, ty = 0, cx = 0, cy = 0;
    addEventListener('pointermove', e => {
      tx = e.clientX / innerWidth * 2 - 1;
      ty = e.clientY / innerHeight * 2 - 1;
    });
    const loop = () => {
      cx += (tx - cx) * .06;
      cy += (ty - cy) * .06;
      rig.style.setProperty('--px', cx.toFixed(4));
      rig.style.setProperty('--py', cy.toFixed(4));
      requestAnimationFrame(loop);
    };
    loop();
  }

  // ---- Rotating words
  const words = $$('#rot b');
  words[0].classList.add('in');
  if (!calm) {
    let w = 0;
    setInterval(() => {
      const prev = words[w];
      w = (w + 1) % words.length;
      const next = words[w];
      prev.classList.replace('in', 'out');
      next.classList.remove('out');
      void next.offsetWidth;
      next.classList.add('in');
      setTimeout(() => prev.classList.remove('out'), 800);
    }, 2600);
  }

  // ---- Reveal on scroll, with staggered groups and counters
  $$('[data-stagger]').forEach(g => $$('[data-reveal]', g).forEach((el, i) => el.style.setProperty('--d', i * .12 + 's')));
  $$('.chips').forEach(c => $$('span', c).forEach((el, i) => el.style.transitionDelay = ''));
  const count = el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now();
    const step = t => {
      const p = Math.min((t - t0) / 1400, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + (p === 1 ? suf : '');
      if (p < 1) requestAnimationFrame(step);
    };
    calm ? el.textContent = end + suf : requestAnimationFrame(step);
  };
  const revealObs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in');
    const n = $('[data-count]', e.target);
    if (n) count(n);
    revealObs.unobserve(e.target);
  }), { threshold: .15, rootMargin: '0px 0px -60px 0px' });
  $$('[data-reveal]').forEach(el => revealObs.observe(el));

  // ---- 3D tilt for cards
  if (fine && !calm) {
    $$('[data-tilt]').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        c.classList.add('tilting');
        c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg');
        c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 8 + 'deg');
      });
      c.addEventListener('pointerleave', () => {
        c.classList.remove('tilting');
        c.style.setProperty('--rx', '0deg');
        c.style.setProperty('--ry', '0deg');
      });
    });
  }

  // ---- Project slider: buttons, drag, progress
  const track = $('#track'), fill = $('#barFill');
  const step = () => ($('.card', track).offsetWidth + 22);
  $('#next').addEventListener('click', () => track.scrollBy({ left: step() }));
  $('#prev').addEventListener('click', () => track.scrollBy({ left: -step() }));
  const progress = () => {
    const max = track.scrollWidth - track.clientWidth;
    const w = Math.max(track.clientWidth / track.scrollWidth, .15);
    fill.style.width = w * 100 + '%';
    fill.style.transform = `translateX(${(max ? track.scrollLeft / max : 0) * (1 / w - 1) * 100}%)`;
  };
  track.addEventListener('scroll', progress, { passive: true });
  addEventListener('resize', progress);
  progress();
  let down = false, sx = 0, sl = 0, moved = false;
  track.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = false; sx = e.clientX; sl = track.scrollLeft;
  });
  addEventListener('pointermove', e => {
    if (!down) return;
    if (Math.abs(e.clientX - sx) > 5) {
      moved = true;
      track.style.scrollSnapType = 'none';
      track.style.scrollBehavior = 'auto';
    }
    if (moved) track.scrollLeft = sl - (e.clientX - sx);
  });
  addEventListener('pointerup', () => {
    if (!down) return;
    down = false;
    track.style.scrollSnapType = track.style.scrollBehavior = '';
  });
  track.addEventListener('click', e => { if (moved) { e.preventDefault(); moved = false; } }, true);
  track.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') track.scrollBy({ left: step() });
    if (e.key === 'ArrowLeft') track.scrollBy({ left: -step() });
  });

  // ---- Modal with focus handling
  const modal = $('#modal'), openBtn = $('#openAbout'), closeBtn = $('#closeModal');
  const setModal = open => {
    modal.classList.toggle('open', open);
    modal.setAttribute('aria-hidden', !open);
    document.body.style.overflow = open ? 'hidden' : '';
    (open ? closeBtn : openBtn).focus({ preventScroll: true });
  };
  openBtn.addEventListener('click', () => setModal(true));
  closeBtn.addEventListener('click', () => setModal(false));
  modal.addEventListener('click', e => { if (e.target === modal) setModal(false); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { toggleMenu(false); if (modal.classList.contains('open')) setModal(false); }
    if (e.key === 'Tab' && modal.classList.contains('open')) { e.preventDefault(); closeBtn.focus(); }
  });

  // ---- Team profiles: glass modal with shareable links (#team/om-hanumant-bhore)
  const DEMOS = {
    'Stavan Cafe': 'https://stavancafe.netlify.app/customer/signup.html',
    'Nextralis': 'https://nextralis.netlify.app/',
    'SpentNest': 'https://spentnest.vercel.app/',
    'UniSummarizer': 'https://unisummarizer.netlify.app/',
    'Raja For Mens': 'https://rajaformens.netlify.app/',
    'FoodIQ': 'https://foodiq.netlify.app/',
    'CollegeFind': 'https://collegefind.netlify.app/',
    'StavanLabs': 'https://stavanlabs.is-a.dev/'
  };
  // Edit this object to change profile content. Keys are the URL slugs.
  const MEMBERS = {
    'stavan-rajkamal-pathare': {
      name: 'Stavan Rajkamal Pathare', initials: 'SP', photo: 'Assets/Team/stavan-pathare.jpg',
      role: 'Founder and full stack developer', aliases: ['stavan', 'stavan-pathare'],
      bio: 'Stavan founded Stavan Labs and leads its engineering. He is a full stack developer and computer science student who builds modern web applications and AI-powered products, with a focus on clean code and interfaces that are easy to use.',
      projects: ['Stavan Cafe', 'Nextralis', 'SpentNest', 'UniSummarizer', 'Raja For Mens', 'FoodIQ', 'CollegeFind', 'StavanLabs'],
      links: { github: 'https://github.com/stavanpathare', linkedin: 'https://linkedin.com/in/stavanpathare', portfolio: 'https://galaxyprofile.netlify.app' }
    },
    'om-hanumant-bhore': {
      name: 'Om Hanumant Bhore', initials: 'OB', photo: 'Assets/Team/om-bhore.jpg',
      role: 'Frontend developer', aliases: ['om', 'om-bhore'],
      bio: 'Om is a frontend developer who builds responsive interfaces with HTML, CSS and modern JavaScript. He turns designs into fast, polished pages that work well on every screen.',
      projects: ['StavanLabs'],
      links: { github: 'https://github.com/OmBore001-commits', linkedin: 'https://linkedin.com/in/om-bhore-72977b348' }
    },
    'tejas-sanjay-tanoje': {
      name: 'Tejas Sanjay Tanoje', initials: 'TT', photo: '',
      role: 'UI/UX developer', aliases: ['tejas', 'tejas-tanoje'],
      bio: 'Tejas is a UI/UX developer who designs and builds interfaces that feel intuitive and engaging. He shapes how our products look, flow and respond to the people using them.',
      projects: [],
      links: { github: 'https://github.com/tejastanoje' }
    }
  };
  const LOOKUP = {};
  Object.entries(MEMBERS).forEach(([slug, m]) => [slug, ...m.aliases].forEach(k => LOOKUP[k] = slug));
  const ICONS = { github: ['fab fa-github', 'GitHub'], linkedin: ['fab fa-linkedin', 'LinkedIn'], portfolio: ['fas fa-globe', 'Portfolio'] };

  const mm = $('#member'), closeMem = $('#closeMember');
  const mk = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
  const slugFromHash = () => {
    let raw = location.hash.slice(1);
    try { raw = decodeURIComponent(raw); } catch {}
    return raw.toLowerCase().split(/[#/?&=]+/).map(p => LOOKUP[p]).find(Boolean) || null;
  };
  let opener = null, pushed = false, current = null;

  const render = (slug) => {
    const m = MEMBERS[slug];
    const av = $('#mAvatar'); av.replaceChildren(document.createTextNode(m.initials));
    if (m.photo) {
      const img = new Image(); img.alt = m.name; img.src = m.photo;
      img.onerror = () => img.remove();
      av.append(img);
    }
    $('#mName').textContent = m.name;
    $('#mRole').textContent = m.role;
    $('#mBio').textContent = m.bio;
    $('#mProjects').replaceChildren(...m.projects.map(p => {
      const a = mk('a', '', p); a.href = DEMOS[p]; a.target = '_blank'; a.rel = 'noopener'; return a;
    }));
    $('#mLinks').replaceChildren(...Object.entries(m.links).map(([k, url]) => {
      const a = mk('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
      a.append(mk('i', ICONS[k][0]), document.createTextNode(ICONS[k][1]));
      return a;
    }));
    $('.gdialog', mm).scrollTop = 0;
  };
  const showMember = (slug) => {
    if (current !== slug) render(slug);
    current = slug;
    mm.classList.add('open');
    mm.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    closeMem.focus({ preventScroll: true });
  };
  const hideMember = () => {
    if (!mm.classList.contains('open')) return;
    mm.classList.remove('open');
    mm.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (opener) opener.focus({ preventScroll: true });
  };
  const openMember = (slug, from) => {
    opener = from;
    if (slugFromHash() !== slug) { history.pushState(null, '', '#team/' + slug); pushed = true; }
    showMember(slug);
  };
  const closeMember = () => {
    if (!mm.classList.contains('open')) return;
    if (pushed) { pushed = false; history.back(); }       // popstate hides it
    else { history.replaceState(null, '', '#team'); hideMember(); }
  };
  const route = () => {
    const s = slugFromHash();
    if (s) { $('#team').scrollIntoView({ behavior: 'instant' }); showMember(s); }
    else hideMember();
  };

  $$('.person[data-member]').forEach(c => {
    c.addEventListener('click', e => {
      if (e.target.closest('a')) return;
      openMember(c.dataset.member, $('.more', c));
    });
  });
  closeMem.addEventListener('click', closeMember);
  mm.addEventListener('click', e => { if (e.target === mm || e.target.classList.contains('gscrim')) closeMember(); });
  addEventListener('keydown', e => {
    if (!mm.classList.contains('open')) return;
    if (e.key === 'Escape') closeMember();
    if (e.key === 'Tab') {
      const f = $$('a[href], button', mm);
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });
  addEventListener('popstate', route);
  addEventListener('hashchange', route);
  if (slugFromHash()) route();

  // ---- Contact form: submits the message to Web3Forms
  const form = $('#form'), note = $('#note');
  const say = (msg) => { note.textContent = msg; note.classList.add('show'); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const submitButton = $('button[type="submit"]', form);
    submitButton.disabled = true;
    say('Sending your message...');
    try {
      const response = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' }
      });
      const result = await response.json();
      if (!response.ok || result.success !== true) {
        say(typeof result.message === 'string' ? result.message : 'Your message could not be sent. Please try again.');
        return;
      }
      say('Thanks! Your message has been sent.');
      form.reset();
    } catch {
      say('Unable to send your message. Check your connection and try again.');
    } finally {
      submitButton.disabled = false;
    }
  });

  $('#yr').textContent = new Date().getFullYear();
})();