(() => {
  const SITE_CONFIG = window.SITE_CONFIG;
  const { hydrateIcons, renderIcon } = window.IvanQuestIcons;
  const sound = window.IvanQuestSound;

  const state = {
    screen: "intro",
    activeYear: "2025",
    lightboxPhotos: [],
    lightboxIndex: 0,
  };

  const els = {
    headerTicketId: document.getElementById("header-ticket-id"),
    headerBrandTitle: document.getElementById("header-brand-title"),
    headerStepLabel: document.getElementById("header-step-label"),
    soundToggle: document.getElementById("sound-toggle"),

    introSerial: document.getElementById("intro-serial"),
    introRecipient: document.getElementById("intro-recipient"),
    introTitle: document.getElementById("intro-title"),
    introSubtitle: document.getElementById("intro-subtitle"),
    btnOpenArchive: document.getElementById("btn-open-archive"),

    tab2025: document.getElementById("tab-2025"),
    tab2024: document.getElementById("tab-2024"),
    archiveSummary: document.getElementById("archive-summary"),
    archiveYearBadge: document.getElementById("archive-year-badge"),
    mediaGallery: document.getElementById("media-gallery"),
    archiveFinalClue: document.getElementById("archive-final-clue"),

    photoLightbox: document.getElementById("photo-lightbox"),
    lightboxCounter: document.getElementById("lightbox-counter"),
    lightboxClose: document.getElementById("lightbox-close"),
    lightboxPrev: document.getElementById("lightbox-prev"),
    lightboxNext: document.getElementById("lightbox-next"),
    lightboxImg: document.getElementById("lightbox-img"),
    lightboxCaption: document.getElementById("lightbox-caption"),
  };

  function showScreen(name) {
    state.screen = name;
    const screens = document.querySelectorAll(".screen");
    for (const s of screens) {
      const isTarget = s.dataset.screen === name;
      s.hidden = !isTarget;
      s.classList.toggle("is-active", isTarget);
    }

    els.headerStepLabel.textContent = name === "intro" ? "Старт" : state.activeYear;
  }

  function updateSoundIcon() {
    const icon = sound.enabled ? "volume-2" : "volume-x";
    els.soundToggle.innerHTML = renderIcon(icon, 18);
    els.soundToggle.setAttribute("aria-pressed", String(sound.enabled));
  }

  function initStaticCopy() {
    els.headerTicketId.textContent = SITE_CONFIG.ticketNumber;
    els.headerBrandTitle.textContent = SITE_CONFIG.brandTitle;
    els.introSerial.textContent = SITE_CONFIG.serial;
    els.introRecipient.textContent = SITE_CONFIG.recipientTag;
    els.introTitle.textContent = SITE_CONFIG.intro.title;
    els.introSubtitle.textContent = SITE_CONFIG.intro.subtitle;
    els.archiveFinalClue.textContent = SITE_CONFIG.finalClue;

    els.lightboxClose.innerHTML = renderIcon("x", 20);
    els.lightboxPrev.innerHTML = renderIcon("chevron-left", 20);
    els.lightboxNext.innerHTML = renderIcon("chevron-right", 20);
  }

  function pauseAllVideos() {
    const videos = els.mediaGallery.querySelectorAll("video");
    for (const v of videos) {
      if (!v.paused) v.pause();
    }
  }

  function renderYear(yearKey) {
    state.activeYear = yearKey;
    pauseAllVideos();

    const yearData = SITE_CONFIG.years[yearKey];
    if (!yearData) return;

    els.tab2025.classList.toggle("is-active", yearKey === "2025");
    els.tab2025.setAttribute("aria-selected", String(yearKey === "2025"));
    els.tab2024.classList.toggle("is-active", yearKey === "2024");
    els.tab2024.setAttribute("aria-selected", String(yearKey === "2024"));

    els.archiveSummary.textContent = yearData.summary;
    els.archiveYearBadge.textContent = yearData.label;
    if (state.screen === "archive") {
      els.headerStepLabel.textContent = yearData.label;
    }

    const photos = yearData.items.filter((item) => item.type === "image");
    state.lightboxPhotos = photos;

    els.mediaGallery.innerHTML = "";
    yearData.items.forEach((item, idx) => {
      if (item.type === "image") {
        const photoIdx = photos.indexOf(item);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "photo-card-btn";
        btn.style.setProperty("--item-i", String(idx));
        btn.setAttribute("aria-label", `Открыть фото: ${item.caption}`);
        btn.innerHTML = `
          <div class="photo-thumb-wrap">
            <img src="${item.src}" alt="${item.caption}" loading="lazy" />
          </div>
          <span class="mono media-caption">${item.caption}</span>
        `;
        btn.addEventListener("click", () => openLightbox(photoIdx));
        els.mediaGallery.appendChild(btn);
      } else if (item.type === "video") {
        const card = document.createElement("div");
        card.className = "video-card";
        card.style.setProperty("--item-i", String(idx));
        card.innerHTML = `
          <video controls playsinline preload="metadata" src="${item.src}"></video>
          <div class="video-card-footer">
            <span class="mono media-caption">${item.caption}</span>
            <span class="mono video-badge">Видео</span>
          </div>
        `;
        els.mediaGallery.appendChild(card);
      }
    });
  }

  function openLightbox(index) {
    if (!state.lightboxPhotos.length) return;
    state.lightboxIndex = Math.max(0, Math.min(state.lightboxPhotos.length - 1, index));
    updateLightbox();
    els.photoLightbox.hidden = false;
  }

  function updateLightbox() {
    const item = state.lightboxPhotos[state.lightboxIndex];
    if (!item) return;
    els.lightboxImg.src = item.src;
    els.lightboxImg.alt = item.caption;
    els.lightboxCaption.textContent = item.caption;
    els.lightboxCounter.textContent = `${state.lightboxIndex + 1} / ${state.lightboxPhotos.length}`;
    const showNav = state.lightboxPhotos.length > 1;
    els.lightboxPrev.hidden = !showNav;
    els.lightboxNext.hidden = !showNav;
  }

  function stepLightbox(delta) {
    const len = state.lightboxPhotos.length;
    if (len <= 1) return;
    state.lightboxIndex = (state.lightboxIndex + delta + len) % len;
    updateLightbox();
  }

  function bindEvents() {
    els.soundToggle.addEventListener("click", () => {
      sound.toggle();
      updateSoundIcon();
      if (sound.enabled) sound.click();
    });

    els.btnOpenArchive.addEventListener("click", () => {
      sound.click();
      renderYear("2025");
      showScreen("archive");
    });

    els.tab2025.addEventListener("click", () => {
      if (state.activeYear === "2025") return;
      sound.switchTab();
      renderYear("2025");
    });

    els.tab2024.addEventListener("click", () => {
      if (state.activeYear === "2024") return;
      sound.switchTab();
      renderYear("2024");
    });

    els.lightboxClose.addEventListener("click", () => {
      els.photoLightbox.hidden = true;
    });

    els.lightboxPrev.addEventListener("click", () => stepLightbox(-1));
    els.lightboxNext.addEventListener("click", () => stepLightbox(1));

    els.photoLightbox.addEventListener("click", (e) => {
      if (e.target === els.photoLightbox) {
        els.photoLightbox.hidden = true;
      }
    });

    window.addEventListener("keydown", (e) => {
      if (els.photoLightbox.hidden) return;
      if (e.key === "Escape") {
        els.photoLightbox.hidden = true;
      } else if (e.key === "ArrowLeft") {
        stepLightbox(-1);
      } else if (e.key === "ArrowRight") {
        stepLightbox(1);
      }
    });
  }

  hydrateIcons();
  updateSoundIcon();
  initStaticCopy();
  bindEvents();
  showScreen("intro");
})();
