document.addEventListener("DOMContentLoaded", () => {
  // Dark / Light Mode Toggle (Default: Light)
  const themeToggle = document.getElementById("themeToggle");
  const rootEl = document.documentElement;

  const applyTheme = (theme) => {
    const isDark = theme === "dark";
    if (isDark) rootEl.setAttribute("data-theme", "dark");
    else rootEl.removeAttribute("data-theme");

    if (themeToggle) {
      const label = isDark ? "Switch to light mode" : "Switch to dark mode";
      themeToggle.setAttribute("aria-label", label);
      themeToggle.setAttribute("title", label);
    }
  };

  const savedTheme = localStorage.getItem("theme");
  applyTheme(savedTheme === "dark" ? "dark" : "light");

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = rootEl.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
      localStorage.setItem("theme", next);
    });
  }

  const header = document.getElementById("siteHeader");
  const menuToggle = document.getElementById("menuToggle");
  const drawerNav = document.getElementById("drawerNav");

  // Header scroll state
  const updateHeader = () => {
    header.classList.toggle("scrolled", window.scrollY > 24);
  };
  window.addEventListener("scroll", updateHeader, { passive: true });
  updateHeader();

  // Drawer menu toggle
  if (menuToggle && drawerNav) {
    menuToggle.addEventListener("click", () => {
      const isOpen = drawerNav.classList.toggle("open");
      menuToggle.setAttribute("aria-expanded", String(isOpen));
      drawerNav.setAttribute("aria-hidden", String(!isOpen));
    });

    drawerNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        drawerNav.classList.remove("open");
        menuToggle.setAttribute("aria-expanded", "false");
        drawerNav.setAttribute("aria-hidden", "true");
      });
    });
  }

  // Auto-Playing Slideshow
  const slides = Array.from(document.querySelectorAll("#slideshowTrack .slide"));
  const slideTitle = document.getElementById("slideTitle");
  const slideCaption = document.getElementById("slideCaption");
  const slidePrev = document.getElementById("slidePrev");
  const slideNext = document.getElementById("slideNext");
  const slideToggle = document.getElementById("slideToggle");
  const slideDotsWrap = document.getElementById("slideDots");
  const slideshowStage = document.getElementById("slideshowStage");

  if (slides.length && slideDotsWrap) {
    let slideIndex = 0;
    let isPlaying = true;
    let timerId = null;

    const dots = slides.map((_, idx) => {
      const dot = document.createElement("button");
      dot.className = idx === 0 ? "slide-dot active" : "slide-dot";
      dot.setAttribute("aria-label", `Go to slide ${idx + 1}`);
      dot.addEventListener("click", () => {
        goToSlide(idx);
        restartTimer();
      });
      slideDotsWrap.appendChild(dot);
      return dot;
    });

    const goToSlide = (nextIdx) => {
      slides[slideIndex].classList.remove("active");
      dots[slideIndex].classList.remove("active");

      slideIndex = (nextIdx + slides.length) % slides.length;

      const activeSlide = slides[slideIndex];
      activeSlide.classList.add("active");
      dots[slideIndex].classList.add("active");

      if (slideTitle) slideTitle.textContent = activeSlide.dataset.title || "";
      if (slideCaption) slideCaption.innerHTML = activeSlide.dataset.caption || "";
    };

    const startTimer = () => {
      stopTimer();
      if (!isPlaying) return;
      timerId = window.setInterval(() => goToSlide(slideIndex + 1), 4200);
    };

    const stopTimer = () => {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    const restartTimer = () => {
      if (isPlaying) startTimer();
    };

    if (slidePrev) {
      slidePrev.addEventListener("click", () => {
        goToSlide(slideIndex - 1);
        restartTimer();
      });
    }

    if (slideNext) {
      slideNext.addEventListener("click", () => {
        goToSlide(slideIndex + 1);
        restartTimer();
      });
    }

    if (slideToggle) {
      slideToggle.addEventListener("click", () => {
        isPlaying = !isPlaying;
        slideToggle.textContent = isPlaying ? "Pause" : "Play";
        slideToggle.setAttribute("aria-label", isPlaying ? "Pause slideshow" : "Play slideshow");
        if (isPlaying) startTimer();
        else stopTimer();
      });
    }

    if (slideshowStage) {
      slideshowStage.addEventListener("mouseenter", stopTimer);
      slideshowStage.addEventListener("mouseleave", () => {
        if (isPlaying) startTimer();
      });
    }

    startTimer();
  }

  // Gallery Filtering
  const filterButtons = document.querySelectorAll(".filter-btn");
  const frameCards = Array.from(document.querySelectorAll(".frame-card"));

  const getVisibleCards = () =>
    frameCards.filter((card) => !card.classList.contains("is-hidden"));

  filterButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const filter = btn.dataset.filter;

      filterButtons.forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-selected", String(isActive));
      });

      frameCards.forEach((card) => {
        const matches = filter === "all" || card.dataset.category === filter;
        card.classList.toggle("is-hidden", !matches);
      });

      if (typeof rebuildCoverflow === "function") {
        rebuildCoverflow();
      }
    });
  });

  // 3D Stacked Coverflow Carousel for Collections (1s auto-play, pause on hover)
  const coverflowStage = document.getElementById("coverflowStage");
  const coverflowWrap = document.getElementById("coverflowWrap");
  const coverflowTitle = document.getElementById("coverflowTitle");
  const coverflowMeta = document.getElementById("coverflowMeta");
  const coverflowPrev = document.getElementById("coverflowPrev");
  const coverflowNext = document.getElementById("coverflowNext");
  const coverflowToggle = document.getElementById("coverflowToggle");

  let coverflowNodes = [];
  let coverflowItems = [];
  let cfIndex = 0;
  let cfPlaying = true;
  let cfTimer = null;

  const getCoverflowOffset = (index, active, total) => {
    let diff = index - active;
    if (diff > total / 2) diff -= total;
    if (diff < -total / 2) diff += total;
    return diff;
  };

  const layoutCoverflow = () => {
    const total = coverflowNodes.length;
    if (!total) return;

    const isMobile = window.innerWidth < 640;
    const step1 = isMobile ? 46 : 58;
    const step2 = isMobile ? 76 : 98;
    const step3 = isMobile ? 96 : 128;

    coverflowNodes.forEach((btn, idx) => {
      const diff = getCoverflowOffset(idx, cfIndex, total);
      const absDiff = Math.abs(diff);

      btn.classList.toggle("is-active", diff === 0);

      if (diff === 0) {
        btn.style.transform = "translate(-50%, -50%) translateX(0%) scale(1)";
        btn.style.zIndex = "10";
        btn.style.opacity = "1";
        btn.style.filter = "brightness(1)";
        btn.style.pointerEvents = "auto";
      } else if (absDiff === 1) {
        const dir = diff > 0 ? 1 : -1;
        btn.style.transform = `translate(-50%, -50%) translateX(${dir * step1}%) scale(0.86)`;
        btn.style.zIndex = "8";
        btn.style.opacity = "0.94";
        btn.style.filter = "brightness(0.8)";
        btn.style.pointerEvents = "auto";
      } else if (absDiff === 2) {
        const dir = diff > 0 ? 1 : -1;
        btn.style.transform = `translate(-50%, -50%) translateX(${dir * step2}%) scale(0.73)`;
        btn.style.zIndex = "6";
        btn.style.opacity = "0.8";
        btn.style.filter = "brightness(0.62)";
        btn.style.pointerEvents = "auto";
      } else if (absDiff === 3) {
        const dir = diff > 0 ? 1 : -1;
        btn.style.transform = `translate(-50%, -50%) translateX(${dir * step3}%) scale(0.6)`;
        btn.style.zIndex = "4";
        btn.style.opacity = "0.58";
        btn.style.filter = "brightness(0.46)";
        btn.style.pointerEvents = "auto";
      } else {
        const dir = diff > 0 ? 1 : -1;
        btn.style.transform = `translate(-50%, -50%) translateX(${dir * 140}%) scale(0.48)`;
        btn.style.zIndex = "1";
        btn.style.opacity = "0";
        btn.style.filter = "brightness(0.35)";
        btn.style.pointerEvents = "none";
      }
    });

    const activeCard = coverflowItems[cfIndex];
    if (activeCard && coverflowTitle && coverflowMeta) {
      coverflowTitle.textContent = (activeCard.dataset.title || "").toUpperCase();
      const cat = (activeCard.dataset.category || "").replace("-", " ").toUpperCase();
      coverflowMeta.textContent = `${cat} • ${cfIndex + 1} / ${total}`;
    }
  };

  const stopCfTimer = () => {
    if (cfTimer) {
      clearInterval(cfTimer);
      cfTimer = null;
    }
  };

  const startCfTimer = () => {
    stopCfTimer();
    if (!cfPlaying || coverflowNodes.length <= 1) return;
    cfTimer = window.setInterval(() => {
      cfIndex = (cfIndex + 1) % coverflowNodes.length;
      layoutCoverflow();
    }, 1000);
  };

  const rebuildCoverflow = () => {
    if (!coverflowStage) return;
    coverflowItems = getVisibleCards();
    coverflowStage.innerHTML = "";
    coverflowNodes = [];
    cfIndex = 0;

    coverflowItems.forEach((sourceCard, idx) => {
      const img = sourceCard.querySelector("img");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "coverflow-card";
      btn.setAttribute("aria-label", `View ${sourceCard.dataset.title || "photo"}`);

      const imgEl = document.createElement("img");
      imgEl.src = img.getAttribute("src");
      imgEl.alt = img.alt || "";
      btn.appendChild(imgEl);

      btn.addEventListener("click", () => {
        if (idx === cfIndex) {
          const trigger = sourceCard.querySelector(".frame-trigger");
          openLightbox(sourceCard, trigger || btn);
        } else {
          cfIndex = idx;
          layoutCoverflow();
          startCfTimer();
        }
      });

      coverflowStage.appendChild(btn);
      coverflowNodes.push(btn);
    });

    layoutCoverflow();
    startCfTimer();
  };

  if (coverflowPrev) {
    coverflowPrev.addEventListener("click", () => {
      if (!coverflowNodes.length) return;
      cfIndex = (cfIndex - 1 + coverflowNodes.length) % coverflowNodes.length;
      layoutCoverflow();
      startCfTimer();
    });
  }

  if (coverflowNext) {
    coverflowNext.addEventListener("click", () => {
      if (!coverflowNodes.length) return;
      cfIndex = (cfIndex + 1) % coverflowNodes.length;
      layoutCoverflow();
      startCfTimer();
    });
  }

  if (coverflowToggle) {
    coverflowToggle.addEventListener("click", () => {
      cfPlaying = !cfPlaying;
      coverflowToggle.textContent = cfPlaying ? "Pause" : "Play";
      coverflowToggle.setAttribute("aria-label", cfPlaying ? "Pause slideshow" : "Play slideshow");
      if (cfPlaying) startCfTimer();
      else stopCfTimer();
    });
  }

  window.addEventListener("resize", layoutCoverflow, { passive: true });
  rebuildCoverflow();

  // Lightbox Modal
  const lightbox = document.getElementById("lightbox");
  const lightboxBackdrop = document.getElementById("lightboxBackdrop");
  const lightboxClose = document.getElementById("lightboxClose");
  const lightboxPrev = document.getElementById("lightboxPrev");
  const lightboxNext = document.getElementById("lightboxNext");
  const lightboxImage = document.getElementById("lightboxImage");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxMeta = document.getElementById("lightboxMeta");
  const lightboxCounter = document.getElementById("lightboxCounter");

  let currentIndex = 0;
  let lastTrigger = null;

  const renderLightbox = () => {
    const visibleCards = getVisibleCards();
    if (!visibleCards.length) return;

    currentIndex = (currentIndex + visibleCards.length) % visibleCards.length;
    const card = visibleCards[currentIndex];
    const img = card.querySelector("img");

    lightboxImage.src = img.src;
    lightboxImage.alt = img.alt;
    lightboxTitle.textContent = card.dataset.title || "";
    lightboxMeta.textContent = `${card.dataset.location || ""} — ${card.dataset.medium || ""}`;
    lightboxCounter.textContent = `${currentIndex + 1} / ${visibleCards.length}`;
  };

  const openLightbox = (card, triggerEl) => {
    const visibleCards = getVisibleCards();
    currentIndex = Math.max(0, visibleCards.indexOf(card));
    lastTrigger = triggerEl;

    renderLightbox();
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
    lightboxClose.focus();
  };

  const closeLightbox = () => {
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    if (lastTrigger) {
      lastTrigger.focus();
      lastTrigger = null;
    }
  };

  frameCards.forEach((card) => {
    const trigger = card.querySelector(".frame-trigger");
    trigger.addEventListener("click", () => openLightbox(card, trigger));
  });

  lightboxClose.addEventListener("click", closeLightbox);
  lightboxBackdrop.addEventListener("click", closeLightbox);
  lightboxPrev.addEventListener("click", () => {
    currentIndex -= 1;
    renderLightbox();
  });
  lightboxNext.addEventListener("click", () => {
    currentIndex += 1;
    renderLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") {
      currentIndex -= 1;
      renderLightbox();
    }
    if (e.key === "ArrowRight") {
      currentIndex += 1;
      renderLightbox();
    }
  });

  // Pre-select collection from Investment cards
  const packageSelect = document.getElementById("packageSelect");
  document.querySelectorAll(".select-package").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (packageSelect && btn.dataset.package) {
        packageSelect.value = btn.dataset.package;
      }
    });
  });

  // Inquiry Form Handling
  const inquireForm = document.getElementById("inquireForm");
  const formFeedback = document.getElementById("formFeedback");

  if (inquireForm) {
    inquireForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const names = document.getElementById("coupleNames").value.trim();
      const email = document.getElementById("email").value.trim();
      const message = document.getElementById("message").value.trim();

      if (!names || !email || !message) {
        formFeedback.textContent = "Please complete all required fields before sending.";
        formFeedback.className = "form-feedback error";
        return;
      }

      formFeedback.textContent = `Thank you, ${names}! Your inquiry for Samadhi Akash Photography (Photo Bakery) has been received.`;
      formFeedback.className = "form-feedback success";
      inquireForm.reset();
    });
  }

  // About Section 2-Second Background Slideshow (All Gallery Images, Pause on Hover)
  const aboutSection = document.getElementById("about");
  const aboutBgA = document.getElementById("aboutBgA");
  const aboutBgB = document.getElementById("aboutBgB");
  const allGallerySrcs = Array.from(document.querySelectorAll("#galleryGrid .frame-card img")).map(
    (img) => img.getAttribute("src")
  );

  if (aboutSection && aboutBgA && aboutBgB && allGallerySrcs.length > 1) {
    let aboutIdx = 0;
    let showingA = true;
    let aboutTimer = null;

    const advanceAboutBg = () => {
      aboutIdx = (aboutIdx + 1) % allGallerySrcs.length;
      const nextSrc = allGallerySrcs[aboutIdx];

      if (showingA) {
        aboutBgB.src = nextSrc;
        aboutBgB.classList.add("is-active");
        aboutBgA.classList.remove("is-active");
      } else {
        aboutBgA.src = nextSrc;
        aboutBgA.classList.add("is-active");
        aboutBgB.classList.remove("is-active");
      }
      showingA = !showingA;
    };

    const startAboutBg = () => {
      if (aboutTimer) clearInterval(aboutTimer);
      aboutTimer = window.setInterval(advanceAboutBg, 2000);
    };

    const stopAboutBg = () => {
      if (aboutTimer) {
        clearInterval(aboutTimer);
        aboutTimer = null;
      }
    };

    aboutSection.addEventListener("mouseenter", stopAboutBg);
    aboutSection.addEventListener("mouseleave", startAboutBg);
    startAboutBg();
  }

  // Wedding Films: Native HTML5 video streaming from Google Drive
  // - Muted auto-play on scroll/load (zero black screen, poster shown until frame ready)
  // - Mouse hover attempts to unmute & play with sound
  // - Click opens full-screen modal with sound & full controls
  const filmCards = Array.from(document.querySelectorAll(".film-card"));
  const filmModal = document.getElementById("filmModal");
  const filmModalBackdrop = document.getElementById("filmModalBackdrop");
  const filmModalClose = document.getElementById("filmModalClose");
  const filmModalTitle = document.getElementById("filmModalTitle");
  const filmModalVideo = document.getElementById("filmModalVideo");
  const filmModalIframe = document.getElementById("filmModalIframe");
  const filmModalPopoutMask = document.getElementById("filmModalPopoutMask");

  const openFilmModal = (opts) => {
    if (!filmModal) return;
    filmCards.forEach((c) => {
      const v = c.querySelector("video.film-video");
      if (v) {
        v.muted = true;
        v.pause();
      }
      c.classList.remove("has-sound");
    });

    filmModalTitle.textContent = opts.title || "Wedding Reel";

    if (opts.src && filmModalVideo) {
      if (filmModalIframe) {
        filmModalIframe.src = "";
        filmModalIframe.style.display = "none";
      }
      if (filmModalPopoutMask) filmModalPopoutMask.style.display = "none";
      filmModalVideo.style.display = "block";
      filmModalVideo.poster = opts.poster || "";
      filmModalVideo.src = opts.src;
      filmModalVideo.muted = false;
      if (opts.startTime && Number.isFinite(opts.startTime)) {
        filmModalVideo.addEventListener(
          "loadedmetadata",
          () => {
            filmModalVideo.currentTime = opts.startTime;
          },
          { once: true }
        );
      }
      filmModalVideo.play().catch(() => {});
    } else if (opts.driveId && filmModalIframe) {
      if (filmModalVideo) {
        filmModalVideo.pause();
        filmModalVideo.removeAttribute("src");
        filmModalVideo.style.display = "none";
      }
      filmModalIframe.style.display = "block";
      filmModalIframe.src = `https://drive.google.com/file/d/${opts.driveId}/preview?autoplay=1`;
      if (filmModalPopoutMask) filmModalPopoutMask.style.display = "block";
    }

    filmModal.classList.add("open");
    filmModal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  };

  const closeFilmModal = () => {
    if (!filmModal) return;
    if (filmModalVideo) {
      filmModalVideo.pause();
      filmModalVideo.removeAttribute("src");
      filmModalVideo.load();
    }
    if (filmModalIframe) {
      filmModalIframe.src = "";
      filmModalIframe.style.display = "none";
    }
    if (filmModalPopoutMask) filmModalPopoutMask.style.display = "none";
    filmModal.classList.remove("open");
    filmModal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";

    filmCards.forEach((c) => {
      const v = c.querySelector("video.film-video");
      if (v) {
        v.muted = true;
        v.play().catch(() => {});
      }
    });
  };

  if (filmModalClose) filmModalClose.addEventListener("click", closeFilmModal);
  if (filmModalBackdrop) filmModalBackdrop.addEventListener("click", closeFilmModal);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && filmModal && filmModal.classList.contains("open")) {
      closeFilmModal();
    }
  });

  filmCards.forEach((card) => {
    const video = card.querySelector("video.film-video");
    const badge = card.querySelector(".film-badge");
    const src = card.dataset.videoSrc;
    const driveId = card.dataset.driveId;
    const poster = card.dataset.poster;
    const titleEl = card.querySelector("h3");
    const title = titleEl ? titleEl.textContent : "Wedding Reel";

    if (video) {
      video.muted = true;
      video.play().catch(() => {});

      card.addEventListener("mouseenter", () => {
        video.muted = false;
        video
          .play()
          .then(() => {
            card.classList.add("has-sound");
            if (badge) badge.textContent = "Sound on";
          })
          .catch(() => {
            video.muted = true;
            video.play().catch(() => {});
            card.classList.remove("has-sound");
            if (badge) badge.textContent = "Click for sound";
          });
      });

      card.addEventListener("mouseleave", () => {
        video.muted = true;
        card.classList.remove("has-sound");
        if (badge) badge.textContent = "Hover for sound";
      });
    }

    const triggerOpen = () =>
      openFilmModal({
        src,
        driveId,
        poster,
        title,
        startTime: video ? video.currentTime : 0,
      });

    const stage = card.querySelector(".film-stage");
    if (stage) {
      stage.addEventListener("click", triggerOpen);
      stage.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerOpen();
        }
      });
    }

    const openBtn = card.querySelector(".film-link");
    if (openBtn) {
      openBtn.addEventListener("click", (e) => {
        e.preventDefault();
        triggerOpen();
      });
    }
  });

  if ("IntersectionObserver" in window && filmCards.length) {
    const filmObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const video = entry.target.querySelector("video.film-video");
          if (!video) return;
          if (entry.isIntersecting) {
            video.play().catch(() => {});
          } else {
            video.muted = true;
            video.pause();
            entry.target.classList.remove("has-sound");
          }
        });
      },
      { threshold: 0.15 }
    );
    filmCards.forEach((card) => filmObserver.observe(card));
  }

  // Auto-sync any newly added Google Drive reels on refresh (reels.php on XAMPP, reels.json on GitHub Pages)
  const filmsGrid = document.querySelector("#films .films-grid");
  if (filmsGrid) {
    const existingIds = new Set();
    filmCards.forEach((card) => {
      if (card.dataset.driveId) existingIds.add(card.dataset.driveId);
      const link = card.querySelector(".film-link");
      if (link && link.href) {
        const m = link.href.match(/\/d\/([a-zA-Z0-9_-]{25,40})/);
        if (m) existingIds.add(m[1]);
      }
    });

    const appendNewReelCard = (reel) => {
      if (!reel || !reel.id || existingIds.has(reel.id)) return;
      existingIds.add(reel.id);

      const title = reel.title || "Wedding Reel";
      const subtitle = (reel.subtitle || "New Upload").toUpperCase();
      const poster = reel.poster || `https://drive.google.com/thumbnail?id=${reel.id}&sz=w1000`;

      const article = document.createElement("article");
      article.className = "film-card reveal visible";
      article.dataset.driveId = reel.id;
      article.dataset.poster = poster;

      article.innerHTML = `
        <div class="film-stage" role="button" tabindex="0" aria-label="Play ${title} full-screen with sound">
          <img class="film-video" src="${poster}" alt="${title} preview frame" loading="lazy" />
          <div class="film-overlay">
            <span class="film-badge" aria-hidden="true">Click to watch</span>
          </div>
        </div>
        <div class="film-meta">
          <div>
            <h3>${title.toUpperCase()}</h3>
            <span>${subtitle} &bull; PHOTO BAKERY</span>
          </div>
          <a href="https://drive.google.com/file/d/${reel.id}/view" target="_blank" rel="noopener noreferrer" class="film-link">Watch &#8599;</a>
        </div>
      `;

      const triggerOpen = () => openFilmModal({ driveId: reel.id, poster, title });
      const stage = article.querySelector(".film-stage");
      stage.addEventListener("click", triggerOpen);
      stage.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          triggerOpen();
        }
      });
      article.querySelector(".film-link").addEventListener("click", (e) => {
        e.preventDefault();
        triggerOpen();
      });

      filmsGrid.appendChild(article);
    };

    const syncReels = async () => {
      let list = null;
      // Try live PHP sync first (works on XAMPP / PHP servers)
      try {
        const res = await fetch("reels.php", { cache: "no-store" });
        const ct = res.headers.get("content-type") || "";
        if (res.ok && ct.includes("application/json")) {
          const data = await res.json();
          if (data && Array.isArray(data.reels)) list = data.reels;
        }
      } catch (_) {}

      // Fallback to reels.json (updated by GitHub Action for GitHub Pages)
      if (!list) {
        try {
          const res = await fetch("reels.json", { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) list = data;
          }
        } catch (_) {}
      }

      if (list) list.forEach(appendNewReelCard);
    };

    syncReels();
  }

  // Auto-update curved hero accordion strip (8 newest) AND Collections 3D coverflow (all photos)
  const accordionPanels = Array.from(document.querySelectorAll("#accordionStrip .strip-panel img"));
  const galleryGridEl = document.getElementById("galleryGrid");

  const syncGalleryPhotos = (allPhotos) => {
    if (!galleryGridEl || !Array.isArray(allPhotos) || !allPhotos.length) return;

    const currentSet = new Set(allPhotos);
    // Remove cards whose photo was deleted in admin.php
    for (let i = frameCards.length - 1; i >= 0; i--) {
      const card = frameCards[i];
      const img = card.querySelector("img");
      const src = img ? img.getAttribute("src") : "";
      if (src && !currentSet.has(src)) {
        card.remove();
        frameCards.splice(i, 1);
      }
    }

    const existingSrcs = new Set(
      frameCards.map((c) => c.querySelector("img")?.getAttribute("src")).filter(Boolean)
    );

    const activeFilterBtn = document.querySelector(".filter-btn.active");
    const activeFilter = activeFilterBtn ? activeFilterBtn.dataset.filter : "all";

    // Prepend newly uploaded photos so they appear first in Collections
    const newOnes = allPhotos.filter((p) => !existingSrcs.has(p));
    newOnes.reverse().forEach((photoPath, idx) => {
      const article = document.createElement("article");
      article.className = "frame-card reveal visible";
      if (activeFilter !== "all" && activeFilter !== "portraits") {
        article.classList.add("is-hidden");
      }
      const num = existingSrcs.size + idx + 1;
      article.dataset.category = "portraits";
      article.dataset.title = `Featured Moment ${num}`;
      article.dataset.location = "Samadhi Akash Photography";
      article.dataset.medium = "Photo Bakery";

      article.innerHTML = `
        <button class="frame-trigger" aria-label="Open Featured Moment ${num} in lightbox">
          <div class="frame-image">
            <img src="${photoPath}" alt="Featured wedding moment" loading="lazy" />
          </div>
          <div class="frame-meta">
            <h3>FEATURED MOMENT ${num}</h3>
            <span>PORTRAITS &bull; PHOTO BAKERY</span>
          </div>
        </button>
      `;

      const trigger = article.querySelector(".frame-trigger");
      trigger.addEventListener("click", () => openLightbox(article, trigger));

      galleryGridEl.prepend(article);
      frameCards.unshift(article);
    });

    // Update "All (N)" label
    const allBtn = document.querySelector('.filter-btn[data-filter="all"]');
    if (allBtn) {
      allBtn.textContent = `All (${frameCards.length})`;
    }

    if (newOnes.length || currentSet.size !== existingSrcs.size) {
      rebuildCoverflow();
    }
  };

  if (accordionPanels.length || galleryGridEl) {
    const syncHeroPhotos = async () => {
      let photos = null;
      let allPhotos = null;
      try {
        const res = await fetch("hero-photos.php", { cache: "no-store" });
        const ct = res.headers.get("content-type") || "";
        if (res.ok && ct.includes("application/json")) {
          const data = await res.json();
          if (data && Array.isArray(data.photos) && data.photos.length) {
            photos = data.photos;
          }
          if (data && Array.isArray(data.allPhotos) && data.allPhotos.length) {
            allPhotos = data.allPhotos;
          }
        }
      } catch (_) {}

      if (!photos) {
        try {
          const res = await fetch("hero-photos.json", { cache: "no-store" });
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data) && data.length) photos = data;
          }
        } catch (_) {}
      }

      if (photos) {
        accordionPanels.forEach((img, idx) => {
          if (photos[idx] && img.getAttribute("src") !== photos[idx]) {
            img.setAttribute("src", photos[idx]);
          }
        });
      }

      if (allPhotos) {
        syncGalleryPhotos(allPhotos);
      }
    };

    syncHeroPhotos();
  }

  // Apply Admin Panel edits from site-data.json (works on both XAMPP & GitHub Pages)
  const applySiteData = async () => {
    try {
      const res = await fetch("site-data.json", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();

      const setText = (sel, val) => {
        if (!val) return;
        const el = document.querySelector(sel);
        if (el) el.textContent = val;
      };

      setText(".brand-name", data.studioName);
      setText(".brand-sub", data.studioSub);
      setText(".hero-kicker", data.heroKicker);
      setText(".hero-subtitle", data.heroSubtitle);
      setText(".statement-sub", data.aboutSub);

      const heroLines = document.querySelectorAll(".hero-headline .hero-line");
      if (heroLines[0] && data.heroLine1) heroLines[0].textContent = data.heroLine1;
      if (heroLines[1] && data.heroLine2Prefix && data.heroLine2Highlight) {
        const oval = heroLines[1].querySelector(".sketch-oval");
        const ovalHtml = oval ? oval.outerHTML : "";
        heroLines[1].innerHTML = `${data.heroLine2Prefix} <span class="circled-word">${data.heroLine2Highlight}${ovalHtml}</span>`;
      }

      if (data.whatsappNumber) {
        document.querySelectorAll('a[href^="https://wa.me/"]').forEach((a) => {
          a.href = `https://wa.me/${data.whatsappNumber}`;
          if (a.textContent.includes("+") && data.whatsappDisplay) {
            a.textContent = data.whatsappDisplay;
          }
        });
      }

      if (data.facebookUrl) {
        document.querySelectorAll('a[href*="facebook.com"]').forEach((a) => {
          a.href = data.facebookUrl;
        });
      }

      setText("#team .team-role", data.founderRole);
      setText("#team .team-body h3", data.founderName);
      setText("#team .team-body p", data.founderBio);

      if (Array.isArray(data.events)) {
        const eventsGrid = document.querySelector("#events .events-grid");
        if (eventsGrid) {
          eventsGrid.innerHTML = "";
          data.events.forEach((ev) => {
            const article = document.createElement("article");
            article.className = "event-card reveal visible";
            article.innerHTML = `
              <div class="event-media">
                <img src="${ev.image || "assets/images/film-thumb-3.jpg"}" alt="${ev.title || "Event"}" loading="lazy" />
                <span class="event-tag">${ev.tag || "Event"}</span>
              </div>
              <div class="event-body">
                <h3>${ev.title || ""}</h3>
                <p>${ev.description || ""}</p>
                <a href="#inquire" class="event-link">Book Event &#8599;</a>
              </div>
            `;
            eventsGrid.appendChild(article);
          });
        }
      }
    } catch (_) {}
  };
  applySiteData();

  // Scroll Reveal Animations
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }

  // Festive December Snowfall (automatically active ONLY during December; auto-removed from Jan 1)
  const isDecember = new Date().getMonth() === 11;
  const prefersReducedMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (isDecember && !prefersReducedMotion) {
    const canvas = document.createElement("canvas");
    canvas.className = "snow-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);

    const ctx = canvas.getContext("2d");
    let width = 0;
    let height = 0;
    const flakeCount = window.innerWidth < 640 ? 45 : 75;
    const flakes = [];

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize, { passive: true });

    for (let i = 0; i < flakeCount; i++) {
      const isIcon = i % 4 === 0;
      flakes.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 2.8 + 1.1,
        size: Math.random() * 10 + 12,
        isIcon,
        angle: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 0.015,
        speedY: isIcon ? Math.random() * 0.75 + 0.4 : Math.random() * 0.9 + 0.45,
        drift: Math.random() * 0.6 - 0.3,
        phase: Math.random() * Math.PI * 2,
        opacity: isIcon ? Math.random() * 0.35 + 0.55 : Math.random() * 0.55 + 0.35,
      });
    }

    // Pre-render snowflake emoji ONCE to an offscreen canvas sprite for 60fps performance
    const snowSprite = document.createElement("canvas");
    snowSprite.width = 48;
    snowSprite.height = 48;
    const sCtx = snowSprite.getContext("2d");
    sCtx.font = '34px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';
    sCtx.textAlign = "center";
    sCtx.textBaseline = "middle";
    sCtx.fillText("❄️", 24, 25);

    const drawSnow = () => {
      ctx.clearRect(0, 0, width, height);
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.phase += 0.01;
        f.angle += f.spin;
        f.y += f.speedY;
        f.x += f.drift + Math.sin(f.phase) * 0.35;

        if (f.y > height + 24) {
          f.y = -24;
          f.x = Math.random() * width;
        }
        if (f.x > width + 24) f.x = -24;
        if (f.x < -24) f.x = width + 24;

        if (f.isIcon) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.angle);
          ctx.globalAlpha = f.opacity;
          ctx.drawImage(snowSprite, -f.size / 2, -f.size / 2, f.size, f.size);
          ctx.restore();
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
          ctx.fillStyle = isDark
            ? `rgba(255, 252, 248, ${f.opacity})`
            : `rgba(182, 166, 152, ${f.opacity * 0.8})`;
          ctx.fill();
        }
      }

      window.requestAnimationFrame(drawSnow);
    };

    window.requestAnimationFrame(drawSnow);
  }
});
