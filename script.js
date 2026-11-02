(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Foto: fallback rapi bila file belum ada ---------- */
  function watchPhoto(img) {
    const frame = img.closest('.photo-frame');
    if (!frame) return;
    const fail = () => frame.classList.add('no-photo');
    const ok = () => frame.classList.remove('no-photo');
    img.addEventListener('error', fail);
    img.addEventListener('load', ok);
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
  }
  $$('.photo-frame img').forEach(watchPhoto);

  /* ---------- Age gate ---------- */
  const ageGate = $('#ageGate');
  const ageCard = $('#ageCard');
  const KEY = 'vapenoid-age-ok';

  function launchHero() {
    const hero = document.getElementById('home');
    if (!hero) return;
    requestAnimationFrame(() => {
      hero.classList.add('hero--animate');
      typewriterH1();
    });
  }

  function typewriterH1() {
    const h1 = document.querySelector('.hero h1');
    if (!h1) return;
    const lines = [
      { text: 'BEYOND', tag: 'span' },
      { text: 'THE LIMIT.', tag: 'em' }
    ];
    h1.innerHTML = '';
    lines.forEach((line, li) => {
      const el = document.createElement(line.tag);
      if (line.tag === 'em') el.style.display = 'block';
      [...line.text].forEach((ch, ci) => {
        const s = document.createElement('span');
        s.className = 'tw-char';
        s.textContent = ch === ' ' ? ' ' : ch;
        s.style.setProperty('--ci', String(li * 8 + ci));
        el.appendChild(s);
      });
      h1.appendChild(el);
      if (li === 0) h1.appendChild(document.createElement('br'));
    });
  }

  const unlock = () => {
    ageGate.classList.add('hidden');
    document.body.classList.remove('locked');
    launchHero();
  };
  try { if (sessionStorage.getItem(KEY) === '1') unlock(); } catch (_) {}

  $('#ageYes').addEventListener('click', () => {
    try { sessionStorage.setItem(KEY, '1'); } catch (_) {}
    unlock();
  });
  $('#ageNo').addEventListener('click', () => {
    ageCard.innerHTML =
      '<h2>Akses tidak tersedia</h2>' +
      '<p class="age-text">Maaf, halaman ini hanya untuk pengunjung berusia 21 tahun ke atas.</p>' +
      '<div class="age-actions"><button type="button" class="btn btn-ghost" id="ageBack">Kembali</button></div>';
    $('#ageBack').addEventListener('click', () => location.reload());
  });
  if (!ageGate.classList.contains('hidden')) $('#ageYes').focus();

  /* ---------- Menu mobile ---------- */
  const menuToggle = $('#menuToggle');
  const mainNav = $('#mainNav');
  const setMenu = open => {
    mainNav.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Tutup navigasi' : 'Buka navigasi');
  };
  menuToggle.addEventListener('click', () => setMenu(!mainNav.classList.contains('open')));
  $$('a', mainNav).forEach(a => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('click', e => {
    if (!mainNav.contains(e.target) && !menuToggle.contains(e.target)) setMenu(false);
  });

  /* ---------- Nav aktif saat scroll ---------- */
  const navLinks = $$('a:not(.btn)', mainNav);
  const sections = $$('main section[id]');
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  sections.forEach(s => io.observe(s));

  /* ---------- Filter produk (dengan animasi) ---------- */
  const cards = $$('.product-card');
  const chips = $$('.chip');
  const emptyNote = $('#emptyNote');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentFilter = 'all';
  let refreshCarouselArrows = () => {};

  function setChipsState(f) {
    chips.forEach(ch => {
      const on = ch.dataset.filter === f;
      ch.classList.toggle('active', on);
      ch.setAttribute('aria-selected', String(on));
    });
  }

  function applyFilter(f) {
    if (f === currentFilter) return;
    currentFilter = f;
    setChipsState(f);

    const visibleNow = cards.filter(c => !c.hidden);
    const willMatch = c => f === 'all' || c.dataset.category === f;

    if (reduceMotion || !visibleNow.length) {
      let shown = 0;
      cards.forEach(c => { const m = willMatch(c); c.hidden = !m; if (m) shown++; });
      emptyNote.hidden = shown !== 0;
      return;
    }

    visibleNow.forEach(c => c.classList.add('card-out'));
    setTimeout(() => {
      let shown = 0;
      let vi = 0;
      cards.forEach(c => {
        c.classList.remove('card-out', 'card-in');
        const match = willMatch(c);
        c.hidden = !match;
        if (match) {
          c.style.setProperty('--pi', vi % 8);
          c.classList.add('card-in');
          vi++; shown++;
        }
      });
      emptyNote.hidden = shown !== 0;
      grid && (grid.scrollLeft = 0);
      refreshCarouselArrows();
    }, 220);
  }
  chips.forEach(ch => ch.addEventListener('click', () => applyFilter(ch.dataset.filter)));

  /* ---------- Carousel: geser dengan mouse/trackpad drag + tombol panah ---------- */
  const grid = $('#productGrid');
  const prevBtn = $('#carouselPrev');
  const nextBtn = $('#carouselNext');
  if (grid) {
    let isDown = false, startX = 0, startScroll = 0, moved = false;

    const onDown = e => {
      isDown = true; moved = false;
      grid.classList.add('dragging');
      startX = (e.touches ? e.touches[0].clientX : e.clientX);
      startScroll = grid.scrollLeft;
    };
    const onMove = e => {
      if (!isDown) return;
      const x = (e.touches ? e.touches[0].clientX : e.clientX);
      const dx = x - startX;
      if (Math.abs(dx) > 4) moved = true;
      grid.scrollLeft = startScroll - dx;
      if (!e.touches) e.preventDefault();
    };
    const onUp = () => {
      isDown = false;
      grid.classList.remove('dragging');
    };

    grid.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    grid.addEventListener('touchstart', onDown, { passive: true });
    grid.addEventListener('touchmove', onMove, { passive: true });
    grid.addEventListener('touchend', onUp);

    // Hindari klik produk ter-trigger setelah drag
    grid.addEventListener(
      'click',
      e => {
        if (moved) { e.preventDefault(); e.stopPropagation(); }
      },
      true
    );

    function cardStep() {
      const first = grid.querySelector('.product-card:not([hidden])');
      if (!first) return 280;
      const style = getComputedStyle(grid);
      return first.getBoundingClientRect().width + parseFloat(style.gap || 16);
    }
    function updateArrows() {
      if (!prevBtn || !nextBtn) return;
      const max = grid.scrollWidth - grid.clientWidth - 2;
      prevBtn.disabled = grid.scrollLeft <= 2;
      nextBtn.disabled = grid.scrollLeft >= max;
    }
    prevBtn && prevBtn.addEventListener('click', () => grid.scrollBy({ left: -cardStep(), behavior: 'smooth' }));
    nextBtn && nextBtn.addEventListener('click', () => grid.scrollBy({ left: cardStep(), behavior: 'smooth' }));
    grid.addEventListener('scroll', updateArrows, { passive: true });
    window.addEventListener('resize', updateArrows);
    refreshCarouselArrows = updateArrows;
    updateArrows();
  }
  $$('.category-card').forEach(btn => btn.addEventListener('click', () => {
    applyFilter(btn.dataset.filter);
    $('#products').scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- Modal produk ---------- */
  const modal = $('#productModal');
  const mImg = $('#modalImg');
  const mPhoto = $('#modalPhoto');
  let lastFocus = null;
  watchPhoto(mImg);

  function openModal(card) {
    lastFocus = document.activeElement;
    const img = $('img', card);
    mPhoto.classList.remove('no-photo');
    mImg.alt = card.dataset.name;
    mImg.src = img.getAttribute('src');
    if (img.closest('.photo-frame').classList.contains('no-photo')) mPhoto.classList.add('no-photo');
    $('#modalLabel').innerHTML = card.dataset.label;
    $('#modalTitle').innerHTML = card.dataset.name;
    $('#modalDesc').innerHTML = card.dataset.desc;
    const priceWrap = $('#modalPriceWrap');
    const priceEl = $('#modalPrice');
    if (card.dataset.price) {
      priceEl.textContent = card.dataset.price;
      priceWrap.hidden = false;
    } else {
      priceWrap.hidden = true;
    }
    modal.hidden = false;
    document.body.classList.add('locked');
    $('.modal-close', modal).focus();
  }
  function closeModal() {
    modal.hidden = true;
    document.body.classList.remove('locked');
    if (lastFocus) lastFocus.focus();
  }
  cards.forEach(c => $('.product-open', c).addEventListener('click', () => openModal(c)));
  $$('[data-close]', modal).forEach(el => el.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) closeModal(); });

  /* ---------- Salin alamat ---------- */
  const copyBtn = $('#copyAddress');
  const copyStatus = $('#copyStatus');
  copyBtn.addEventListener('click', async () => {
    const text = 'Ruko Grand Galaxy City RGA 62, Bekasi';
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const t = document.createElement('textarea');
      t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); } catch (__) {}
      t.remove();
    }
    copyStatus.textContent = 'Alamat disalin ✓';
    setTimeout(() => (copyStatus.textContent = ''), 2500);
  });

  /* ---------- Tahun footer ---------- */
  $('#year').textContent = new Date().getFullYear();

  /* ---------- Dark / Light mode ---------- */
  const themeToggle = $('#themeToggle');
  const THEME_KEY = 'vapenoid-theme';
  function applyTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    try { localStorage.setItem(THEME_KEY, t); } catch (_) {}
  }
  try {
    const saved = localStorage.getItem(THEME_KEY);
    applyTheme(saved === 'light' ? 'light' : 'dark');
  } catch (_) { applyTheme('dark'); }
  if (themeToggle) themeToggle.addEventListener('click', () => {
    const cur = document.documentElement.getAttribute('data-theme');
    applyTheme(cur === 'light' ? 'dark' : 'light');
  });

  /* ---------- Scroll-reveal animasi ---------- */
  const revealEls = $$('.section-head, .category-card, .about-inner, .location-inner');
  const revealObs = new IntersectionObserver((entries) => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        en.target.classList.add('revealed');
        revealObs.unobserve(en.target);
      }
    });
  }, { threshold: 0.12 });
  revealEls.forEach((el, i) => {
    el.style.setProperty('--ri', i % 6);
    el.classList.add('reveal');
    revealObs.observe(el);
  });

  /* Product cards: stagger relative to their position in the grid, not the page */
  cards.forEach((el, i) => {
    el.style.setProperty('--pi', i % 8);
    el.classList.add('reveal');
    revealObs.observe(el);
  });
})();
