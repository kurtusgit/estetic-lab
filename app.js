(function () {
  const data = window.ESTETIC_DATA;
  if (!data) return;

  // Always start cleanly at the top Hero on page reload (Ctrl+R / F5)
  if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
  }
  const navEntry = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  const isReload = navEntry && navEntry.type === 'reload';
  if (isReload || !window.location.hash || window.location.hash === '#top') {
    if (isReload && window.location.hash) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    window.addEventListener(
      'load',
      () => window.scrollTo({ top: 0, left: 0, behavior: 'instant' }),
      { once: true }
    );
  }

  // --- Adaptive Liquid Glass Navbar (Dark over Hero & Sage Space, Light elsewhere) ---
  const navShell = document.getElementById('header');
  const hero = document.querySelector('.hero');
  const heroGeo = hero?.querySelector('.hero__geometry');
  const heroCenter = document.getElementById('heroCenter');
  const darkSections = Array.from(document.querySelectorAll('[data-nav-theme="dark"]'));
  const manifestoEl = document.getElementById('manifestoText');

  let scrubWords = [];
  if (manifestoEl) {
    const raw = manifestoEl.textContent.trim().split(/\s+/);
    manifestoEl.innerHTML = raw.map((w) => `<span class="scrub-word">${w}</span>`).join(' ');
    scrubWords = Array.from(manifestoEl.querySelectorAll('.scrub-word'));
  }

  let ticking = false;
  const onScrollFrame = () => {
    ticking = false;
    const y = window.scrollY;

    // Check whether floating navbar sits over a dark sage section
    if (navShell && darkSections.length) {
      const navY = 47; // center of floating navbar
      const overDark = darkSections.some((sec) => {
        const r = sec.getBoundingClientRect();
        return r.top <= navY && r.bottom >= navY;
      });
      navShell.classList.toggle('is-light', !overDark);
    }

    // Subtle Apple parallax on Hero geometry & gentle exit depth
    if (hero) {
      const h = hero.offsetHeight;
      if (y <= h * 1.2) {
        const progress = Math.min(Math.max(y / h, 0), 1);
        if (heroGeo) heroGeo.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
        if (heroCenter) {
          heroCenter.style.transform = `translate3d(0, ${y * 0.12}px, 0) scale(${1 - progress * 0.045})`;
          heroCenter.style.opacity = String(1 - progress * 0.85);
        }
      }
    }

    // Apple scroll-scrubbed word-by-word illumination
    if (manifestoEl && scrubWords.length) {
      const rect = manifestoEl.getBoundingClientRect();
      const vh = window.innerHeight;
      const start = vh * 0.85;
      const end = vh * 0.28;
      const p = Math.min(Math.max((start - rect.top) / (start - end), 0), 1);
      const litCount = Math.round(p * scrubWords.length);
      scrubWords.forEach((word, idx) => word.classList.toggle('is-lit', idx < litCount));
    }
  };

  const requestFrame = () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScrollFrame);
    }
  };

  window.addEventListener('scroll', requestFrame, { passive: true });
  window.addEventListener('resize', requestFrame, { passive: true });
  onScrollFrame();

  // --- Mobile Drawer ---
  const burgerBtn = document.getElementById('burgerBtn');
  const mobileDrawer = document.getElementById('mobileDrawer');

  const setDrawer = (open) => {
    burgerBtn.classList.toggle('is-open', open);
    mobileDrawer.classList.toggle('is-open', open);
    burgerBtn.setAttribute('aria-expanded', String(open));
    mobileDrawer.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
  };

  burgerBtn?.addEventListener('click', () => setDrawer(!mobileDrawer.classList.contains('is-open')));
  mobileDrawer?.addEventListener('click', (e) => {
    if (e.target === mobileDrawer || e.target.closest('a') || e.target.closest('[data-open-booking]')) {
      setDrawer(false);
    }
  });

  // --- Apple AirPods Pro 3 Centered Stage Carousel ---
  const apViewport = document.getElementById('apViewport');
  const apTrack = document.getElementById('apTrack');
  const apDots = document.getElementById('apDots');
  const apPlayBtn = document.getElementById('apPlayBtn');
  const apSlides = apTrack ? Array.from(apTrack.querySelectorAll('.ap-slide')) : [];

  let apIndex = 0;
  let apPlaying = false; // Starts paused like Apple AirPods Pro 3 — user clicks Play or browses manually
  let apTimer = null;
  const AP_DURATION = 5500;

  if (apViewport && apTrack && apDots && apSlides.length) {
    // Build dot controls
    apDots.innerHTML = apSlides
      .map(
        (_, i) =>
          `<button type="button" role="tab" class="ap-dot" data-ap-dot="${i}" aria-label="Слайд ${i + 1}"><span class="ap-dot__fill"></span></button>`
      )
      .join('');

    const dotBtns = Array.from(apDots.querySelectorAll('.ap-dot'));

    const positionTrack = (instant = false) => {
      const vpW = apViewport.clientWidth;
      const slideW = apSlides[0].offsetWidth;
      const gap = parseFloat(getComputedStyle(apTrack).gap) || 24;
      const offset = (vpW - slideW) / 2 - apIndex * (slideW + gap);
      if (instant) {
        apTrack.style.transition = 'none';
        apTrack.style.transform = `translate3d(${offset}px, 0, 0)`;
        apTrack.offsetHeight; // force reflow
        apTrack.style.transition = '';
      } else {
        apTrack.style.transform = `translate3d(${offset}px, 0, 0)`;
      }
    };

    const syncDots = () => {
      dotBtns.forEach((dot, i) => {
        const active = i === apIndex;
        dot.classList.remove('is-active', 'is-playing', 'is-paused');
        dot.setAttribute('aria-selected', String(active));
        if (active) {
          void dot.offsetWidth; // restart progress animation cleanly
          dot.classList.add('is-active', apPlaying ? 'is-playing' : 'is-paused');
        }
      });
      apPlayBtn?.classList.toggle('is-paused', !apPlaying);
      apPlayBtn?.setAttribute('aria-label', apPlaying ? 'Пауза' : 'Воспроизвести');
    };

    const scheduleNext = () => {
      clearTimeout(apTimer);
      if (!apPlaying) return;
      apTimer = setTimeout(() => goToSlide((apIndex + 1) % apSlides.length), AP_DURATION);
    };

    const goToSlide = (idx, instant = false) => {
      apIndex = (idx + apSlides.length) % apSlides.length;
      apSlides.forEach((s, i) => s.classList.toggle('is-active', i === apIndex));
      positionTrack(instant);
      syncDots();
      scheduleNext();
    };

    apDots.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-ap-dot]');
      if (!dot) return;
      goToSlide(Number(dot.dataset.apDot));
    });

    apSlides.forEach((slide, i) => {
      slide.addEventListener('click', (e) => {
        if (e.target.closest('[data-jump-category]')) return;
        if (i !== apIndex) goToSlide(i);
      });
    });

    apPlayBtn?.addEventListener('click', () => {
      apPlaying = !apPlaying;
      syncDots();
      scheduleNext();
    });

    // Pause auto-advance cleanly while hovering over active slide
    apViewport.addEventListener('mouseenter', () => {
      if (apPlaying) clearTimeout(apTimer);
    });
    apViewport.addEventListener('mouseleave', () => {
      if (apPlaying) scheduleNext();
    });

    // Keyboard Left/Right navigation when Directions section is in view
    document.addEventListener('keydown', (e) => {
      if (modal?.classList.contains('is-open')) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const r = apViewport.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) {
        goToSlide(e.key === 'ArrowRight' ? apIndex + 1 : apIndex - 1);
      }
    });

    // Touch swipe support for mobile
    let touchStartX = 0;
    apViewport.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    apViewport.addEventListener('touchend', (e) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      if (Math.abs(dx) > 45) {
        goToSlide(dx < 0 ? apIndex + 1 : apIndex - 1);
      }
    }, { passive: true });

    window.addEventListener('resize', () => positionTrack(true), { passive: true });
    goToSlide(0, true);
  }

  // --- Segmented Liquid Glass Price List with Sliding iOS Pill ---
  const tabsEl = document.getElementById('priceTabs');
  const listEl = document.getElementById('priceList');
  let activeCat = data.categories[0].id;
  let thumbEl = null;

  const initTabs = () => {
    tabsEl.innerHTML =
      `<span class="seg-thumb" aria-hidden="true"></span>` +
      data.categories
        .map(
          (c) => `
          <button
            type="button"
            role="tab"
            aria-selected="${c.id === activeCat}"
            class="seg-btn ${c.id === activeCat ? 'is-active' : ''}"
            data-category="${c.id}"
          >${c.label}</button>`
        )
        .join('');
    thumbEl = tabsEl.querySelector('.seg-thumb');
  };

  const moveThumb = () => {
    const activeBtn = tabsEl?.querySelector('.seg-btn.is-active');
    if (!activeBtn || !thumbEl) return;
    thumbEl.style.width = `${activeBtn.offsetWidth}px`;
    thumbEl.style.height = `${activeBtn.offsetHeight}px`;
    thumbEl.style.transform = `translate3d(${activeBtn.offsetLeft}px, ${activeBtn.offsetTop}px, 0)`;
  };

  const renderCategory = (catId, animate = true) => {
    const cat = data.categories.find((c) => c.id === catId) || data.categories[0];
    activeCat = cat.id;

    tabsEl.querySelectorAll('.seg-btn').forEach((btn) => {
      const active = btn.dataset.category === activeCat;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    moveThumb();

    const paint = () => {
      listEl.innerHTML = cat.items
        .map(
          (item) => `
          <button type="button" class="price-row" data-open-booking data-service="${item.name.replace(/"/g, '&quot;')}">
            <span class="price-row__name">${item.name}</span>
            <span class="price-row__val">${item.price}</span>
          </button>`
        )
        .join('');
      listEl.classList.remove('is-switching');
    };

    if (animate) {
      listEl.classList.add('is-switching');
      setTimeout(paint, 150);
    } else {
      paint();
    }
  };

  tabsEl?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-category]');
    if (btn && btn.dataset.category !== activeCat) renderCategory(btn.dataset.category, true);
  });

  document.querySelectorAll('[data-jump-category]').forEach((card) => {
    card.addEventListener('click', () => {
      renderCategory(card.getAttribute('data-jump-category'), true);
      document.getElementById('price')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  initTabs();
  renderCategory(activeCat, false);
  window.addEventListener('resize', moveThumb, { passive: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveThumb);

  // --- Editorial Quote Spotlight (Reviews) ---
  const quoteText = document.getElementById('quoteText');
  const quoteAuthor = document.getElementById('quoteAuthor');
  const quoteCounter = document.getElementById('quoteCounter');
  const quotePrev = document.getElementById('quotePrev');
  const quoteNext = document.getElementById('quoteNext');
  let quoteIdx = 0;

  const renderQuote = (idx, animate = true) => {
    const total = data.reviews.length;
    quoteIdx = (idx + total) % total;
    const item = data.reviews[quoteIdx];

    const apply = () => {
      quoteText.textContent = `«${item.text}»`;
      quoteAuthor.textContent = item.author;
      quoteCounter.textContent = `${String(quoteIdx + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')}`;
      quoteText.classList.remove('is-fading');
    };

    if (animate) {
      quoteText.classList.add('is-fading');
      setTimeout(apply, 200);
    } else {
      apply();
    }
  };

  quotePrev?.addEventListener('click', () => renderQuote(quoteIdx - 1, true));
  quoteNext?.addEventListener('click', () => renderQuote(quoteIdx + 1, true));
  if (quoteText && data.reviews.length) renderQuote(0, false);

  // --- Liquid Glass Booking Modal ---
  const modal = document.getElementById('bookingModal');
  const form = document.getElementById('bookingForm');
  const nameInput = document.getElementById('bookingName');
  const serviceInput = document.getElementById('bookingService');
  const timeInput = document.getElementById('bookingTime');

  const openModal = (service = '') => {
    serviceInput.value = service || '';
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => (service ? nameInput.focus() : serviceInput.focus()), 100);
  };

  const closeModal = () => {
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-open-booking]');
    if (trigger) {
      e.preventDefault();
      openModal(trigger.getAttribute('data-service') || '');
      return;
    }
    if (e.target.closest('[data-close-booking]')) closeModal();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const parts = ['Здравствуйте! Хочу записаться в Estetic Lab.'];
    if (nameInput.value.trim()) parts.push(`Имя: ${nameInput.value.trim()}`);
    if (serviceInput.value.trim()) parts.push(`Процедура: ${serviceInput.value.trim()}`);
    if (timeInput.value.trim()) parts.push(`Время: ${timeInput.value.trim()}`);
    window.open(`${data.contacts.whatsappBase}?text=${encodeURIComponent(parts.join('\n'))}`, '_blank', 'noopener,noreferrer');
    closeModal();
  });

  // --- Ad-Free Apple-Style Interactive Map (Leaflet + Esri World Street Map — works on file:// & web, 0 ads) ---
  const mapEl = document.getElementById('esteticMap');
  if (mapEl && window.L) {
    const coords = [44.5485, 38.059121];
    const map = L.map(mapEl, {
      center: coords,
      zoom: 16,
      scrollWheelZoom: false,
      zoomControl: false,
      attributionControl: false,
    });

    L.control.zoom({ position: 'topright' }).addTo(map);
    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(map);

    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
      attribution: '© Esri',
      maxZoom: 19,
    }).addTo(map);

    const pinIcon = L.divIcon({
      className: '',
      html: `<div class="el-pin">
        <div class="el-pin__bubble">Estetic Lab</div>
        <div class="el-pin__dot"></div>
      </div>`,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    L.marker(coords, { icon: pinIcon }).addTo(map);
  }

  // --- Scroll Reveals (Blur on Titles, Crisp Rise on Content) ---
  const reveals = document.querySelectorAll('.reveal, .reveal-title');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('is-visible'));
  }
})();
