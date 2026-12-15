(() => {
  "use strict";

  const {
    gsap,
    ScrollTrigger,
    SplitText,
  } = window;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  const finePointer = window.matchMedia("(pointer: fine)").matches;

  if (gsap && ScrollTrigger && SplitText) {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    gsap.defaults({
      duration: 0.8,
      ease: "power3.out",
    });
  }

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => [
    ...scope.querySelectorAll(selector),
  ];
  const sectionIds = ["hero", "about", "work", "skills", "contact"];
  const navHeight = () =>
    Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue(
        "--nav-height",
      ),
    ) || 76;

  function updateClock() {
    const time = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    }).format(new Date());
    $$("[data-local-time]").forEach((node) => {
      node.textContent = time;
    });
  }

  function updateCountdown() {
    const target = new Date("2026-06-30T23:59:59+08:00").getTime();
    const distance = Math.max(0, target - Date.now());
    const units = {
      days: Math.floor(distance / 86_400_000),
      hours: Math.floor((distance / 3_600_000) % 24),
      minutes: Math.floor((distance / 60_000) % 60),
      seconds: Math.floor((distance / 1_000) % 60),
    };

    Object.entries(units).forEach(([unit, value]) => {
      const node = $(`[data-countdown="${unit}"]`);
      if (node) node.textContent = String(value).padStart(2, "0");
    });

    const status = $("[data-countdown-status]");
    if (status) {
      status.textContent =
        distance === 0 ? "已到达 2026.06.30" : "距 2026.06.30";
    }
  }

  function scrollToSection(id) {
    if (id === "hero") {
      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });
      return;
    }

    const section = document.getElementById(id);
    if (!section) return;
    const heading = $(".section-header, .contact-card", section);
    const anchor = heading || section;
    const top =
      anchor.getBoundingClientRect().top +
      window.scrollY -
      navHeight() -
      34;

    window.scrollTo({
      top: Math.max(0, top),
      behavior: reduceMotion ? "auto" : "smooth",
    });
  }

  function setActiveNav() {
    const currentLine = window.innerHeight * 0.42;
    let active = "hero";
    const scrollHint = $("[data-scroll-next]");

    sectionIds.forEach((id) => {
      const section = document.getElementById(id);
      if (section && section.getBoundingClientRect().top <= currentLine) {
        active = id;
      }
    });

    if (
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 6
    ) {
      active = "contact";
    }

    $$("[data-nav-section]").forEach((pill) => {
      const isActive = pill.dataset.navSection === active;
      pill.classList.toggle("is-active", isActive);
      if (isActive) pill.setAttribute("aria-current", "location");
      else pill.removeAttribute("aria-current");
    });

    if (scrollHint) {
      scrollHint.textContent = active === "contact" ? "top ↑" : "scroll ↓";
    }
  }

  function initNavigation() {
    $$("[data-scroll-to]").forEach((button) => {
      button.addEventListener("click", () => {
        scrollToSection(button.dataset.scrollTo);
      });
    });

    $("[data-scroll-next]")?.addEventListener("click", () => {
      const line = window.innerHeight * 0.42;
      const currentIndex = sectionIds.findLastIndex((id) => {
        const section = document.getElementById(id);
        return section && section.getBoundingClientRect().top <= line;
      });
      const nextIndex =
        currentIndex >= sectionIds.length - 1 ? 0 : currentIndex + 1;
      scrollToSection(sectionIds[nextIndex]);
    });

    let scrollFrame = 0;
    const onScroll = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        setActiveNav();
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    setActiveNav();
  }

  let toastTimer;
  const toast = $(".toast");
  const toastText = $("[data-toast-text]");

  function showToast(message) {
    if (!toast || !toastText) return;
    window.clearTimeout(toastTimer);
    toastText.textContent = message;

    if (gsap && !reduceMotion) {
      gsap.killTweensOf(toast);
      gsap
        .timeline()
        .fromTo(
          toast,
          { autoAlpha: 0, y: 12 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.28,
            ease: "power2.out",
          },
        )
        .to(toast, {
          autoAlpha: 0,
          y: 8,
          duration: 0.24,
          delay: 2.25,
          ease: "power2.in",
        });
    } else {
      toast.classList.add("is-visible");
      toastTimer = window.setTimeout(() => {
        toast.classList.remove("is-visible");
      }, 2500);
    }
  }

  function initPlaceholders() {
    $$("[data-placeholder]").forEach((button) => {
      button.addEventListener("click", () => {
        showToast(button.dataset.placeholder);
      });
    });
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard?.writeText && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to the selection-based copy method.
      }
    }

    const input = document.createElement("textarea");
    input.value = text;
    input.setAttribute("readonly", "");
    input.style.position = "fixed";
    input.style.opacity = "0";
    input.style.pointerEvents = "none";
    document.body.appendChild(input);
    input.select();

    let copied = false;
    try {
      copied = document.execCommand("copy");
    } finally {
      input.remove();
    }
    return copied;
  }

  function initContactActions() {
    const wechatButton = $("[data-copy-wechat]");
    if (!wechatButton) return;

    wechatButton.addEventListener("click", async () => {
      const wechatId = wechatButton.dataset.copyWechat;
      const copied = await copyToClipboard(wechatId);
      showToast(
        copied
          ? `微信号已复制：${wechatId}`
          : `微信号：${wechatId}`,
      );
    });
  }

  function releasePreviewVideo(previewVideo, card) {
    if (!previewVideo) return;
    const previewSource = $("source", previewVideo);
    previewVideo.pause();
    previewSource?.removeAttribute("src");
    previewVideo.removeAttribute("src");
    previewVideo.load();
    card?.classList.remove("is-previewing");
  }

  function waitForVideoMetadata(video, timeoutMs = 20000) {
    return new Promise((resolve) => {
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) {
        resolve(true);
        return;
      }

      let settled = false;
      let timeout;
      const finish = (ready) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(timeout);
        video.removeEventListener("loadedmetadata", onMetadata);
        video.removeEventListener("error", onError);
        resolve(ready);
      };

      const onMetadata = () => finish(true);
      const onError = () => finish(false);
      timeout = window.setTimeout(() => finish(false), timeoutMs);
      video.addEventListener("loadedmetadata", onMetadata);
      video.addEventListener("error", onError);
    });
  }

  async function loadAndPlayVideo(video, source, videoSrc, isActive) {
    source.src = videoSrc;
    const metadataReady = waitForVideoMetadata(video);
    video.load();
    const restoreMuted = video.muted;
    video.muted = true;
    let playbackError = null;
    const playback = video.play().catch((error) => {
      playbackError = error;
      return false;
    });
    const hasMetadata = await metadataReady;

    if (!isActive() || !source.getAttribute("src") || !hasMetadata) {
      video.pause();
      video.muted = restoreMuted;
      return false;
    }

    let playing = await playback;
    if (!playing && isActive()) {
      try {
        video.muted = true;
        await video.play();
        playing = true;
        playbackError = null;
      } catch (error) {
        playbackError = error;
      }
    }
    if (!playing || playbackError) {
      video.muted = restoreMuted;
      console.warn("Video playback was blocked or failed.", playbackError);
      return false;
    }
    video.muted = restoreMuted;
    return true;
  }

  function initVideoPlayer() {
    const cards = $$(".work-video-card[data-video]");
    const modal = $(".video-modal");
    const modalVideo = modal ? $("video", modal) : null;
    const modalSource = modalVideo ? $("source", modalVideo) : null;
    const closeButton = modal ? $(".close-btn", modal) : null;
    const modalTitle = modal ? $("#video-modal-title", modal) : null;
    if (
      !cards.length ||
      !modal ||
      !modalVideo ||
      !modalSource ||
      !closeButton ||
      !modalTitle
    ) {
      return;
    }

    let lastTrigger = null;
    let hoverRequest = 0;
    let modalRequest = 0;

    const openModal = (card) => {
      const videoSrc = card.dataset.video;
      if (!videoSrc) return;

      hoverRequest += 1;
      releasePreviewVideo($(".hover-preview", card), card);
      lastTrigger = card;
      const request = ++modalRequest;
      modalTitle.textContent =
        card.dataset.videoTitle || "Selected Work · Playback";
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("is-video-modal-open");
      modal.focus({ preventScroll: true });
      void loadAndPlayVideo(
        modalVideo,
        modalSource,
        videoSrc,
        () => request === modalRequest && modal.classList.contains("open"),
      ).then((playing) => {
        if (
          !playing &&
          request === modalRequest &&
          modal.classList.contains("open")
        ) {
          showToast("视频暂未开始播放，请稍后重试或使用播放器控件。");
        }
      });
    };

    const closeModal = () => {
      if (!modal.classList.contains("open")) return;
      modalRequest += 1;
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-video-modal-open");
      modalVideo.pause();
      modalSource.removeAttribute("src");
      modalVideo.removeAttribute("src");
      modalVideo.load();
      lastTrigger?.focus({ preventScroll: true });
      lastTrigger = null;
    };

    const previewHandlers = new Map();

    cards.forEach((card) => {
      const hoverVideo = $(".hover-preview", card);
      const hoverSource = hoverVideo ? $("source", hoverVideo) : null;
      if (!hoverVideo || !hoverSource) return;

      let previewActive = false;

      const startPreview = async () => {
        if (previewActive) return;
        previewActive = true;
        const videoSrc = card.dataset.video;
        if (!videoSrc) {
          previewActive = false;
          return;
        }

        const request = ++hoverRequest;
        $$(".work-video-card.is-previewing").forEach((otherCard) => {
          if (otherCard !== card) {
            releasePreviewVideo($(".hover-preview", otherCard), otherCard);
          }
        });

        card.classList.add("is-previewing");
        const playing = await loadAndPlayVideo(
          hoverVideo,
          hoverSource,
          videoSrc,
          () =>
            request === hoverRequest &&
            card.classList.contains("is-previewing"),
        );
        if (!playing && request === hoverRequest) {
          previewActive = false;
          card.classList.remove("is-previewing");
        }
      };

      const stopPreview = () => {
        previewActive = false;
        hoverRequest += 1;
        releasePreviewVideo(hoverVideo, card);
      };

      card.addEventListener("mouseenter", startPreview);
      card.addEventListener("pointerenter", (event) => {
        if (event.pointerType !== "touch") startPreview();
      });
      card.addEventListener("mouseleave", stopPreview);
      card.addEventListener("pointerleave", stopPreview);
      previewHandlers.set(card, { startPreview, stopPreview });

      card.addEventListener("click", () => {
        openModal(card);
      });

      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.code === "Space") {
          event.preventDefault();
          openModal(card);
        }
      });
    });

    document.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "touch") return;
        const hoveredCard = document
          .elementsFromPoint(event.clientX, event.clientY)
          .map((element) => element.closest(".work-video-card[data-video]"))
          .find(Boolean);
        const activePreview = $(".work-video-card.is-previewing");

        if (hoveredCard && previewHandlers.has(hoveredCard)) {
          previewHandlers.get(hoveredCard).startPreview();
        } else if (activePreview) {
          previewHandlers.get(activePreview)?.stopPreview();
        }
      },
      { passive: true },
    );

    closeButton.addEventListener("click", closeModal);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeModal();
    });

    document.addEventListener("keydown", (event) => {
      if (!modal.classList.contains("open")) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeModal();
        return;
      }

      if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        if (event.repeat) return;
        if (modalVideo.paused) {
          if (modalVideo.readyState >= HTMLMediaElement.HAVE_METADATA) {
            modalVideo.play().catch(() => {});
          }
        } else {
          modalVideo.pause();
        }
      }
    });
  }

  const workProjects = [
    {
      caption:
        "01 / 《同屋日常》原创慢生活观察类综艺策划 · 关注不同表达方式下的日常相处、生活体验与情感交流。",
      rotation: -2.1,
      clipCount: 12,
      countLabel: "12 页视觉提案",
    },
    {
      caption: "02 / 自制 AI 短剧 · 用生成影像搭起一个小小剧场。",
      rotation: -2.1,
      clipCount: 1,
    },
    {
      caption: "03 / 自剪 Vlog · 收集日常，也重新安排它们的呼吸。",
      rotation: -3.3,
      clipCount: 3,
    },
    {
      caption: "04 / 舞台表演 · 灯光亮起，让身体接住每一个节拍。",
      rotation: -3.8,
      clipCount: 4,
    },
    {
      caption: "05 / 舞蹈教学与队形设计 · 把动作整理成清晰结构，再让每个人一起完成。",
      rotation: -2.4,
      clipCount: 7,
    },
  ];

  function initWorkPreview() {
    const rows = $$(".work-row");
    const videoSets = $$(".work-video-set");
    const sheet = $(".contact-sheet");
    const caption = $("[data-work-caption]");
    const clipCount = $("[data-work-count]");
    const trailerVideo = $("[data-trailer-video]", sheet);
    if (!rows.length || !videoSets.length || !sheet || !caption) return;

    const projectCountLabel = (project) =>
      project.countLabel || `${project.clipCount} 个片段`;

    if (clipCount && workProjects[0]) {
      clipCount.textContent = projectCountLabel(workProjects[0]);
    }

    rows.forEach((row) => {
      row.addEventListener("click", () => {
        const index = Number(row.dataset.workIndex);
        const project = workProjects[index];
        const activeVideos = videoSets[index];
        if (!project || !activeVideos) return;
        if (index !== 0 && trailerVideo && !trailerVideo.paused) {
          trailerVideo.pause();
        }

        rows.forEach((item) => {
          const selected = item === row;
          item.classList.toggle("is-selected", selected);
          if (selected) item.setAttribute("aria-current", "true");
          else item.removeAttribute("aria-current");
        });

        caption.textContent = project.caption;
        if (clipCount) {
          clipCount.textContent = projectCountLabel(project);
        }

        $$(".work-video-card", sheet).forEach((card) => {
          releasePreviewVideo($(".hover-preview", card), card);
        });
        videoSets.forEach((videoSet, setIndex) => {
          videoSet.hidden = setIndex !== index;
        });

        const videoCards = $$(".work-video-card", activeVideos);

        if (gsap && !reduceMotion) {
          gsap.fromTo(
            videoCards,
            {
              autoAlpha: 0,
              y: 16,
              rotation: (cardIndex) => [-1.2, 1, -0.6][cardIndex % 3],
            },
            {
              autoAlpha: 1,
              y: 0,
              rotation: (cardIndex) => [0, 0.7, -0.6][cardIndex % 3],
              duration: 0.46,
              stagger: 0.045,
              ease: "power3.out",
              overwrite: "auto",
            },
          );
          gsap.to(sheet, {
            rotation: project.rotation,
            duration: 0.55,
            ease: "power3.out",
            overwrite: "auto",
          });
        }
      });
    });
  }

  function initRoommatesTrailer() {
    const trailer = $("[data-roommates-trailer]");
    if (!trailer) return;

    const video = $("[data-trailer-video]", trailer);
    const playOverlay = $("[data-trailer-play]", trailer);
    const label = $("[data-trailer-label]", trailer);
    const fullscreenButton = $("[data-trailer-fullscreen]", trailer);
    if (!video || !playOverlay || !label || !fullscreenButton) return;

    video.controls = false;
    let sourcesPrepared = false;
    let errorNotified = false;

    const prepareSources = () => {
      if (sourcesPrepared) return;
      $$("source[data-src]", video).forEach((source) => {
        source.src = source.dataset.src;
        source.removeAttribute("data-src");
      });
      sourcesPrepared = true;
      video.load();
    };

    const setOverlayReady = (labelText) => {
      playOverlay.disabled = false;
      playOverlay.tabIndex = 0;
      playOverlay.classList.remove("is-loading", "is-hidden");
      playOverlay.removeAttribute("aria-hidden");
      label.textContent = labelText;
    };

    const startPlayback = async () => {
      if (playOverlay.disabled) return;
      errorNotified = false;
      const wasEnded = video.ended;
      video.controls = true;
      prepareSources();
      if (wasEnded) video.currentTime = 0;

      playOverlay.disabled = true;
      playOverlay.classList.remove("is-hidden");
      playOverlay.removeAttribute("aria-hidden");
      playOverlay.classList.add("is-loading");
      label.textContent = "正在加载预告片…";
      trailer.dataset.state = "loading";

      try {
        await video.play();
      } catch (error) {
        sourcesPrepared = false;
        trailer.dataset.state = "error";
        if (!errorNotified) {
          errorNotified = true;
          showToast("预告片暂时无法播放，请稍后重试。");
        }
        setOverlayReady("点击重试播放项目预告片");
      }
    };

    playOverlay.addEventListener("click", () => {
      void startPlayback();
    });

    video.addEventListener("playing", () => {
      trailer.dataset.state = "playing";
      playOverlay.disabled = true;
      playOverlay.tabIndex = -1;
      playOverlay.classList.remove("is-loading");
      playOverlay.classList.add("is-hidden");
      playOverlay.setAttribute("aria-hidden", "true");
    });

    video.addEventListener("pause", () => {
      if (!video.ended && trailer.dataset.state === "playing") {
        trailer.dataset.state = "paused";
      }
    });

    video.addEventListener("ended", () => {
      trailer.dataset.state = "ended";
      setOverlayReady("重新播放项目预告片");
    });

    video.addEventListener("error", () => {
      if (!sourcesPrepared || errorNotified) return;
      errorNotified = true;
      sourcesPrepared = false;
      trailer.dataset.state = "error";
      showToast("预告片资源加载失败，请检查网络后重试。");
      setOverlayReady("点击重试播放项目预告片");
    });

    const requestFullscreen = () => {
      if (typeof video.requestFullscreen === "function") {
        video
          .requestFullscreen()
          .catch(() =>
            showToast("无法进入全屏，请使用播放器内的全屏按钮。"),
          );
      } else if (typeof video.webkitRequestFullscreen === "function") {
        video.webkitRequestFullscreen();
      } else if (typeof video.webkitEnterFullscreen === "function") {
        video.webkitEnterFullscreen();
      } else {
        showToast("当前浏览器请使用播放器内的全屏按钮。");
      }
    };

    fullscreenButton.addEventListener("click", () => {
      video.controls = true;
      prepareSources();
      requestFullscreen();
      if (video.paused) void startPlayback();
    });
  }

  function initProposalViewer() {
    const modal = $("#proposal-modal");
    const triggers = $$("[data-proposal-open]");
    if (!modal || !triggers.length || typeof modal.showModal !== "function") {
      return;
    }

    const stage = $("[data-proposal-stage]", modal);
    const surface = $("[data-proposal-surface]", modal);
    const image = $("[data-proposal-image]", modal);
    const status = $("[data-proposal-status]", modal);
    const caption = $("[data-proposal-caption]", modal);
    const currentLabel = $("[data-proposal-current-label]", modal);
    const currentCount = $("[data-proposal-current]", modal);
    const thumbsRoot = $("[data-proposal-thumbs]", modal);
    const previousButton = $("[data-proposal-prev]", modal);
    const nextButton = $("[data-proposal-next]", modal);
    const zoomOutButton = $("[data-proposal-zoom-out]", modal);
    const zoomInButton = $("[data-proposal-zoom-in]", modal);
    const zoomResetButton = $("[data-proposal-zoom-reset]", modal);
    const closeButton = $("[data-proposal-close]", modal);

    if (
      !stage ||
      !surface ||
      !image ||
      !status ||
      !caption ||
      !currentLabel ||
      !currentCount ||
      !thumbsRoot ||
      !previousButton ||
      !nextButton ||
      !zoomOutButton ||
      !zoomInButton ||
      !zoomResetButton ||
      !closeButton
    ) {
      return;
    }

    const assetBase = "./assets/portfolio/roommates-daily";
    const proposalSlides = [
      {
        label: "项目封面",
        alt: "《同屋日常》项目视觉提案封面",
      },
      {
        label: "视觉系统与传播延展",
        alt: "《同屋日常》视觉系统、主视觉与传播物料总览",
      },
      {
        label: "节目视觉概念总览",
        alt: "《同屋日常》节目视觉概念与场景氛围总览",
      },
      {
        label: "全案视觉应用概览",
        alt: "《同屋日常》策划信息与视觉应用综合展示",
      },
      {
        label: "生活场景：共同生活的空间",
        alt: "《同屋日常》暖色客厅与无障碍生活空间场景",
      },
      {
        label: "日常切片：相处与分工",
        alt: "《同屋日常》一起做饭、分工与相处的生活切片",
      },
      {
        label: "一页看懂《同屋日常》",
        alt: "《同屋日常》6个人、21天、1间屋与4条规则节目概览",
      },
      {
        label: "核心表达：先问一句，再一起过",
        alt: "《同屋日常》核心表达“先问一句，再一起过”",
      },
      {
        label: "四条规则，让生活可以被协商",
        alt: "《同屋日常》全员公约、先问一句、暂停卡与夜谈轮值四条规则",
      },
      {
        label: "21 天关系曲线",
        alt: "《同屋日常》从客气到把话说开的21天关系曲线",
      },
      {
        label: "节目模式",
        alt: "《同屋日常》6乘21乘1加4的节目模式",
      },
      {
        label: "封底 · 不同的身体，同一个家",
        alt: "《同屋日常》封底：不同的身体，同一个家",
      },
    ];
    const zoomSteps = [1, 1.25, 1.5, 1.75, 2, 2.5];
    const padNumber = (value) => String(value).padStart(2, "0");
    const slideImagePath = (index) =>
      `${assetBase}/preview/slide-${padNumber(index + 1)}-1920.webp`;

    let currentIndex = 0;
    let zoomIndex = 0;
    let lastTrigger = null;
    let loadRequest = 0;
    let didSwipe = false;
    let pointerStart = null;

    const thumbButtons = proposalSlides.map((slide, index) => {
      const button = document.createElement("button");
      const thumbImage = document.createElement("img");
      const number = document.createElement("span");
      button.type = "button";
      button.className = "proposal-thumb";
      button.setAttribute(
        "aria-label",
        `查看第 ${padNumber(index + 1)} 页：${slide.label}`,
      );
      thumbImage.src = `${assetBase}/thumbs/slide-${padNumber(index + 1)}.webp`;
      thumbImage.alt = "";
      thumbImage.width = 240;
      thumbImage.height = 135;
      thumbImage.loading = "lazy";
      thumbImage.decoding = "async";
      number.textContent = padNumber(index + 1);
      button.append(thumbImage, number);
      button.addEventListener("click", () => showSlide(index));
      thumbsRoot.append(button);
      return button;
    });

    const preloadSlide = (index) => {
      if (index < 0 || index >= proposalSlides.length) return;
      const preload = new Image();
      preload.src = slideImagePath(index);
    };

    const updateThumbState = () => {
      thumbButtons.forEach((button, index) => {
        const active = index === currentIndex;
        button.classList.toggle("is-active", active);
        if (active) button.setAttribute("aria-current", "true");
        else button.removeAttribute("aria-current");
      });

      const activeThumb = thumbButtons[currentIndex];
      if (activeThumb) {
        const rootRect = thumbsRoot.getBoundingClientRect();
        const thumbRect = activeThumb.getBoundingClientRect();
        const targetLeft =
          thumbsRoot.scrollLeft +
          thumbRect.left -
          rootRect.left -
          (thumbsRoot.clientWidth - thumbRect.width) / 2;
        thumbsRoot.scrollTo({
          left: Math.max(0, targetLeft),
          behavior: reduceMotion ? "auto" : "smooth",
        });
      }
    };

    const setZoom = (nextZoomIndex) => {
      const previousMaxX = stage.scrollWidth - stage.clientWidth;
      const previousMaxY = stage.scrollHeight - stage.clientHeight;
      const horizontalRatio =
        previousMaxX > 0 ? stage.scrollLeft / previousMaxX : 0.5;
      const verticalRatio =
        previousMaxY > 0 ? stage.scrollTop / previousMaxY : 0.18;

      zoomIndex = Math.max(0, Math.min(zoomSteps.length - 1, nextZoomIndex));
      const zoom = zoomSteps[zoomIndex];
      const zoomed = zoom > 1;
      const zoomPercent = Math.round(zoom * 100);
      stage.dataset.zoomed = String(zoomed);
      stage.style.setProperty("--proposal-zoom-width", `${zoomPercent}%`);
      zoomResetButton.textContent = `${zoomPercent}%`;
      zoomOutButton.disabled = zoomIndex === 0;
      zoomInButton.disabled = zoomIndex === zoomSteps.length - 1;

      requestAnimationFrame(() => {
        if (!zoomed) {
          stage.scrollLeft = 0;
          stage.scrollTop = 0;
          return;
        }
        const maxX = stage.scrollWidth - stage.clientWidth;
        const maxY = stage.scrollHeight - stage.clientHeight;
        stage.scrollLeft = Math.max(0, maxX * horizontalRatio);
        stage.scrollTop = Math.max(0, maxY * verticalRatio);
      });
    };

    const showSlide = (index) => {
      const nextIndex = Math.max(
        0,
        Math.min(proposalSlides.length - 1, index),
      );
      const slide = proposalSlides[nextIndex];
      const request = ++loadRequest;
      currentIndex = nextIndex;

      caption.textContent = slide.label;
      currentLabel.textContent = padNumber(currentIndex + 1);
      currentCount.textContent = padNumber(currentIndex + 1);
      previousButton.disabled = currentIndex === 0;
      nextButton.disabled = currentIndex === proposalSlides.length - 1;
      updateThumbState();
      setZoom(0);

      stage.dataset.loading = "true";
      stage.dataset.error = "false";
      stage.setAttribute("aria-busy", "true");
      status.textContent = `正在加载第 ${padNumber(currentIndex + 1)} 页…`;
      image.classList.add("is-loading");
      image.alt = slide.alt;

      const finishLoading = () => {
        if (request !== loadRequest) return;
        image.classList.remove("is-loading");
        stage.dataset.loading = "false";
        stage.removeAttribute("aria-busy");
      };

      image.onload = finishLoading;
      image.onerror = () => {
        if (request !== loadRequest) return;
        image.classList.remove("is-loading");
        stage.dataset.loading = "false";
        stage.dataset.error = "true";
        stage.removeAttribute("aria-busy");
        status.textContent =
          "本页加载失败，请刷新重试，或打开 PDF 原稿查看。";
      };
      image.src = slideImagePath(currentIndex);
      if (image.complete && image.naturalWidth > 0) finishLoading();

      preloadSlide(currentIndex - 1);
      preloadSlide(currentIndex + 1);
    };

    const openViewer = (trigger) => {
      lastTrigger = trigger;
      $("[data-trailer-video]")?.pause();
      document.body.classList.add("is-proposal-open");
      if (!modal.open) modal.showModal();
      showSlide(0);
      requestAnimationFrame(() => stage.focus({ preventScroll: true }));
    };

    const closeViewer = () => {
      if (modal.open) modal.close();
    };

    triggers.forEach((trigger) => {
      trigger.addEventListener("click", () => openViewer(trigger));
    });

    closeButton.addEventListener("click", closeViewer);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeViewer();
    });
    modal.addEventListener("close", () => {
      loadRequest += 1;
      document.body.classList.remove("is-proposal-open");
      image.classList.remove("is-loading");
      stage.dataset.loading = "false";
      stage.dataset.error = "false";
      stage.removeAttribute("aria-busy");
      lastTrigger?.focus({ preventScroll: true });
      lastTrigger = null;
    });

    previousButton.addEventListener("click", () =>
      showSlide(currentIndex - 1),
    );
    nextButton.addEventListener("click", () => showSlide(currentIndex + 1));
    zoomOutButton.addEventListener("click", () => setZoom(zoomIndex - 1));
    zoomInButton.addEventListener("click", () => setZoom(zoomIndex + 1));
    zoomResetButton.addEventListener("click", () => setZoom(0));

    stage.addEventListener("click", (event) => {
      if (didSwipe) {
        didSwipe = false;
        return;
      }
      if (event.detail > 1) return;
      if (event.target !== image && event.target !== surface) return;
      setZoom(zoomIndex > 0 ? 0 : 2);
    });

    stage.addEventListener("pointerdown", (event) => {
      if (event.pointerType !== "touch" || zoomIndex > 0) return;
      pointerStart = {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
    });
    stage.addEventListener("pointerup", (event) => {
      if (!pointerStart || event.pointerId !== pointerStart.id) return;
      const deltaX = event.clientX - pointerStart.x;
      const deltaY = event.clientY - pointerStart.y;
      pointerStart = null;
      if (
        Math.abs(deltaX) < 48 ||
        Math.abs(deltaX) < Math.abs(deltaY) * 1.25
      ) {
        return;
      }
      didSwipe = true;
      if (deltaX < 0) showSlide(currentIndex + 1);
      else showSlide(currentIndex - 1);
      window.setTimeout(() => {
        didSwipe = false;
      }, 260);
    });
    stage.addEventListener("pointercancel", () => {
      pointerStart = null;
    });

    document.addEventListener("keydown", (event) => {
      if (!modal.open || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      if (event.key === "Escape") {
        event.preventDefault();
        closeViewer();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        showSlide(currentIndex - 1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        showSlide(currentIndex + 1);
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        setZoom(zoomIndex + 1);
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        setZoom(zoomIndex - 1);
      } else if (event.key === "0") {
        event.preventDefault();
        setZoom(0);
      }
    });

    updateThumbState();
    setZoom(0);
  }

  function initCursor() {
    if (!gsap || !finePointer || reduceMotion) return;
    const cursor = $(".cursor");
    const dot = $(".cursor__dot");
    const ring = $(".cursor__ring");
    const label = $(".cursor__label");
    if (!cursor || !dot || !ring || !label) return;

    document.documentElement.classList.add("has-custom-cursor");
    gsap.set([dot, ring], { x: -100, y: -100, autoAlpha: 0 });

    const dotX = gsap.quickTo(dot, "x", {
      duration: 0.08,
      ease: "power2.out",
    });
    const dotY = gsap.quickTo(dot, "y", {
      duration: 0.08,
      ease: "power2.out",
    });
    const ringX = gsap.quickTo(ring, "x", {
      duration: 0.34,
      ease: "power3.out",
    });
    const ringY = gsap.quickTo(ring, "y", {
      duration: 0.34,
      ease: "power3.out",
    });

    document.addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      dotX(event.clientX);
      dotY(event.clientY);
      ringX(event.clientX);
      ringY(event.clientY);
      gsap.to([dot, ring], {
        autoAlpha: 1,
        duration: 0.18,
        overwrite: "auto",
      });
    });

    document.addEventListener("pointerleave", () => {
      gsap.to([dot, ring], {
        autoAlpha: 0,
        duration: 0.16,
        overwrite: "auto",
      });
    });

    const interactiveSelector =
      "a, button, [tabindex='0'], [data-cursor], .work-row";
    document.addEventListener("pointerover", (event) => {
      const target = event.target.closest(interactiveSelector);
      if (!target) return;
      cursor.classList.add("is-active");
      label.textContent =
        target.dataset.cursor ||
        (target.matches(".tag-list li")
          ? "TAG"
          : target.matches(".work-row")
            ? "PREVIEW"
            : "OPEN");
    });

    document.addEventListener("pointerout", (event) => {
      const target = event.target.closest(interactiveSelector);
      if (!target || target.contains(event.relatedTarget)) return;
      cursor.classList.remove("is-active");
    });

    document.addEventListener("pointerdown", () => {
      gsap.to(ring, {
        scale: 0.82,
        duration: 0.12,
        overwrite: "auto",
      });
    });

    document.addEventListener("pointerup", () => {
      gsap.to(ring, {
        scale: 1,
        duration: 0.32,
        ease: "back.out(2)",
        overwrite: "auto",
      });
    });
  }

  function initCardTilt() {
    if (!gsap || !finePointer || reduceMotion) return;
    $$("[data-tilt]").forEach((card) => {
      const rotationX = gsap.quickTo(card, "rotationX", {
        duration: 0.36,
        ease: "power3.out",
      });
      const rotationY = gsap.quickTo(card, "rotationY", {
        duration: 0.36,
        ease: "power3.out",
      });

      card.addEventListener("pointermove", (event) => {
        const bounds = card.getBoundingClientRect();
        const x = (event.clientX - bounds.left) / bounds.width - 0.5;
        const y = (event.clientY - bounds.top) / bounds.height - 0.5;
        rotationY(x * 7);
        rotationX(y * -7);
      });

      card.addEventListener("pointerleave", () => {
        rotationX(0);
        rotationY(0);
      });
    });
  }

  function initDepthScenes() {
    if (!gsap || !finePointer || reduceMotion) return;
    const clamp = gsap.utils.clamp(-1, 1);

    $$("[data-depth-scene]").forEach((scene) => {
      const strength = Number.parseFloat(scene.dataset.depthStrength) || 1;
      const maxRotation = 5.8 * strength;
      const rotationX = gsap.quickTo(scene, "rotationX", {
        duration: 0.58,
        ease: "power3.out",
      });
      const rotationY = gsap.quickTo(scene, "rotationY", {
        duration: 0.58,
        ease: "power3.out",
      });

      scene.addEventListener(
        "pointermove",
        (event) => {
          if (event.pointerType === "touch") return;
          const bounds = scene.getBoundingClientRect();
          const pointerX = clamp(
            ((event.clientX - bounds.left) / bounds.width - 0.5) * 2,
          );
          const pointerY = clamp(
            ((event.clientY - bounds.top) / bounds.height - 0.5) * 2,
          );
          rotationY(pointerX * maxRotation);
          rotationX(pointerY * maxRotation * -0.72);
        },
        { passive: true },
      );

      scene.addEventListener("pointerleave", () => {
        rotationX(0);
        rotationY(0);
      });
    });
  }

  function initAnimations() {
    if (!gsap || !ScrollTrigger || !SplitText) return;

    if (reduceMotion) {
      gsap.set(
        ".hero-title__line, .hero__eyebrow, .hero__intro, .hero__actions, .hero__notes, .timeline__line, .timeline__node",
        { clearProps: "all" },
      );
      return;
    }

    const heroTitle = $("#hero-title");
    const heroSplit = SplitText.create(heroTitle, {
      type: "lines",
      mask: "lines",
      linesClass: "hero-line-mask",
    });

    const introTimeline = gsap.timeline({
      delay: 0.08,
      defaults: { ease: "power3.out" },
    });

    introTimeline
      .from(heroSplit.lines, {
        yPercent: 120,
        rotation: 1.8,
        duration: 1.05,
        stagger: 0.1,
        ease: "power4.out",
      })
      .from(
        [".hero__eyebrow", ".hero__intro", ".hero__actions", ".hero__notes"],
        {
          y: 24,
          autoAlpha: 0,
          duration: 0.72,
          stagger: 0.09,
        },
        "-=0.66",
      )
      .from(
        [".countdown-card", ".film-stamp", ".sticky-note", ".scene-caption"],
        {
          y: 42,
          z: -80,
          autoAlpha: 0,
          rotation: (index) => [-6, 11, -10, 0][index],
          duration: 0.82,
          stagger: 0.1,
          ease: "back.out(1.25)",
        },
        "-=0.86",
      )
      .from(
        ".ghost-number--hero",
        {
          y: 48,
          autoAlpha: 0,
          duration: 1.2,
        },
        "-=0.94",
      );

    introTimeline.from(
      ".scene-backdrop span",
      {
        y: 24,
        z: -160,
        scale: 0.94,
        autoAlpha: 0,
        duration: 1,
        stagger: 0.12,
        ease: "power3.out",
      },
      "-=1.18",
    );

    gsap.from(".scene-illustration, .section-illustration", {
      autoAlpha: 0,
      duration: 0.72,
      delay: 0.5,
      stagger: 0.08,
      ease: "power2.out",
    });

    gsap.utils.toArray(".section-title").forEach((title) => {
      const split = SplitText.create(title, {
        type: "lines",
        mask: "lines",
      });
      gsap.from(split.lines, {
        yPercent: 115,
        duration: 0.9,
        stagger: 0.08,
        ease: "power3.out",
        scrollTrigger: {
          trigger: title,
          start: "top 86%",
          once: true,
        },
      });
    });

    $$(".ghost-number").forEach((number) => {
      const section = number.closest("section");
      gsap.fromTo(
        number,
        { yPercent: 8 },
        {
          yPercent: -14,
          ease: "none",
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.2,
          },
        },
      );
    });

    gsap.fromTo(
      ".hero-scene",
      { y: 0 },
      {
        y: -42,
        ease: "none",
        scrollTrigger: {
          trigger: ".hero",
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
      },
    );

    [
      [".photo-board", ".about", 26, -30],
      [".contact-sheet-wrap", ".work", 20, -22],
      [".skills__grid", ".skills", 16, -18],
    ].forEach(([target, trigger, fromY, toY]) => {
      gsap.fromTo(
        target,
        { y: fromY },
        {
          y: toY,
          ease: "none",
          scrollTrigger: {
            trigger,
            start: "top bottom",
            end: "bottom top",
            scrub: 1.25,
          },
        },
      );
    });

    const aboutRevealItems = $$(".about .reveal-item");
    gsap.set(aboutRevealItems, { autoAlpha: 0, y: 22 });
    ScrollTrigger.batch(aboutRevealItems, {
      start: "top 87%",
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, {
          y: 0,
          autoAlpha: 1,
          duration: 0.72,
          stagger: 0.08,
        }),
    });

    $$(".polaroid").forEach((card, index) => {
      const baseRotation = [-7, 8, -1][index];
      gsap.from(card, {
        y: 90,
        z: -110,
        autoAlpha: 0,
        rotation: baseRotation + (index % 2 === 0 ? -5 : 5),
        duration: 0.92,
        delay: index * 0.08,
        ease: "power3.out",
        scrollTrigger: {
          trigger: ".photo-board",
          start: "top 82%",
          once: true,
        },
      });
      gsap.to(card, {
        y: (index === 1 ? 30 : -20) * (index % 2 === 0 ? 1 : -1),
        ease: "none",
        scrollTrigger: {
          trigger: ".about",
          start: "top bottom",
          end: "bottom top",
          scrub: 1.5,
        },
      });
    });

    gsap.from(".contact-sheet", {
      x: -44,
      z: -96,
      rotation: -7,
      autoAlpha: 0,
      duration: 1,
      ease: "power3.out",
      scrollTrigger: {
        trigger: ".contact-sheet",
        start: "top 84%",
        once: true,
      },
    });

    gsap.from(".work-video-set:first-of-type .work-video-card", {
      y: 34,
      z: -42,
      rotation: (index) => [-3, 3, -2, 1][index % 4],
      autoAlpha: 0,
      duration: 0.72,
      stagger: 0.09,
      ease: "power2.out",
      scrollTrigger: {
        trigger: ".contact-sheet",
        start: "top 82%",
        once: true,
      },
    });

    gsap.from(".work-row", {
      x: 30,
      autoAlpha: 0,
      duration: 0.62,
      stagger: 0.08,
      ease: "power2.out",
      scrollTrigger: {
        trigger: ".work-list",
        start: "top 84%",
        once: true,
      },
    });

    gsap.from(".skill-card", {
      y: 44,
      z: -84,
      autoAlpha: 0,
      duration: 0.82,
      stagger: 0.12,
      ease: "power3.out",
      scrollTrigger: {
        trigger: ".skills__grid",
        start: "top 82%",
        once: true,
      },
    });

    gsap.from(".timeline__line", {
      scaleY: 0,
      duration: 1.15,
      ease: "power2.out",
      scrollTrigger: {
        trigger: ".timeline",
        start: "top 82%",
        once: true,
      },
    });

    gsap.from(".timeline__node", {
      scale: 0,
      duration: 0.45,
      stagger: 0.2,
      ease: "back.out(2.4)",
      scrollTrigger: {
        trigger: ".timeline",
        start: "top 82%",
        once: true,
      },
    });

    gsap.from(".contact-card", {
      y: 54,
      z: -92,
      scale: 0.97,
      autoAlpha: 0,
      duration: 0.95,
      ease: "power3.out",
      scrollTrigger: {
        trigger: ".contact-card",
        start: "top 84%",
        once: true,
      },
    });

    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh();
    });
  }

  function init() {
    updateClock();
    window.setInterval(updateClock, 1_000);
    updateCountdown();
    window.setInterval(updateCountdown, 1_000);
    initNavigation();
    initPlaceholders();
    initContactActions();
    initVideoPlayer();
    initWorkPreview();
    initRoommatesTrailer();
    initProposalViewer();
    initCursor();
    initCardTilt();
    initDepthScenes();
    initAnimations();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
