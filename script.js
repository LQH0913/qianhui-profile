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
    input.style.top = "0";
    input.style.left = "-9999px";
    input.style.opacity = "0";
    input.style.fontSize = "16px";
    input.style.pointerEvents = "none";
    document.body.appendChild(input);
    input.focus({ preventScroll: true });
    input.select();
    input.setSelectionRange(0, text.length);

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
      showToast(copied ? "已复制微信号" : `复制失败，请手动复制：${wechatId}`);
      wechatButton.focus({ preventScroll: true });
    });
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
    const cards = $$(".work-video-card[data-video]").filter(
      (card) => !card.dataset.bilibiliBvid,
    );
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

    const backgroundRegions = [
      $(".site-header"),
      $("#main-content"),
      $(".page-status"),
    ].filter(Boolean);
    let lastTrigger = null;
    let modalRequest = 0;

    const setBackgroundInert = (inert) => {
      backgroundRegions.forEach((region) => {
        region.inert = inert;
      });
    };

    const getFocusableElements = () =>
      $$(
        "button:not([disabled]), a[href], video[controls], [tabindex]:not([tabindex='-1'])",
        modal,
      ).filter(
        (element) =>
          !element.hidden &&
          element.getClientRects().length > 0 &&
          getComputedStyle(element).visibility !== "hidden",
      );

    const openModal = (card) => {
      const videoSrc = card.dataset.video;
      if (!videoSrc) return;

      lastTrigger = card;
      const request = ++modalRequest;
      const poster = $(".hover-preview", card)?.getAttribute("poster");
      modalTitle.textContent =
        card.dataset.videoTitle || "Selected Work · Playback";
      if (poster) modalVideo.poster = poster;
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("is-video-modal-open");
      setBackgroundInert(true);
      modal.focus({ preventScroll: true });
      window.requestAnimationFrame(() => {
        if (modal.classList.contains("open")) {
          closeButton.focus({ preventScroll: true });
        }
      });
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
      setBackgroundInert(false);
      modalVideo.pause();
      modalSource.removeAttribute("src");
      modalVideo.removeAttribute("src");
      modalVideo.load();
      lastTrigger?.focus({ preventScroll: true });
      lastTrigger = null;
    };

    cards.forEach((card) => {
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

      if (event.key === "Tab") {
        const focusable = getFocusableElements();
        if (!focusable.length) {
          event.preventDefault();
          modal.focus({ preventScroll: true });
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        const active = document.activeElement;
        if (
          (event.shiftKey && (active === first || !modal.contains(active))) ||
          (!event.shiftKey && (active === last || !modal.contains(active)))
        ) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
        return;
      }

      if (event.key === " " || event.code === "Space") {
        if (
          event.target instanceof Element &&
          event.target.closest("button, a, input, select, textarea, video")
        ) {
          return;
        }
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

  const portfolioAssetBase = new URL(
    "./assets/portfolio/roommates-daily/",
    document.baseURI,
  );
  const padNumber = (value) => String(value).padStart(2, "0");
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
  const workProjects = [
    {
      title: "《同屋日常》原创慢生活观察类综艺策划",
      caption:
        "01 / 《同屋日常》原创慢生活观察类综艺策划 · 关注不同表达方式下的日常相处、生活体验与情感交流。",
      category: "proposal",
      type: "Plan",
      year: "2026",
      countMode: "pages",
      rotation: -2.1,
    },
    {
      title: "自制 AI 短剧",
      caption: "02 / 自制 AI 短剧 · 用生成影像搭起一个小小剧场。",
      category: "screen",
      type: "AI Film",
      year: "2026",
      countMode: "clips",
      rotation: -2.1,
    },
    {
      title: "自剪 Vlog",
      caption: "03 / 自剪 Vlog · 收集日常，也重新安排它们的呼吸。",
      category: "screen",
      type: "Video",
      year: "2026",
      countMode: "clips",
      rotation: -3.3,
    },
    {
      title: "舞台表演",
      caption: "04 / 舞台表演 · 灯光亮起，让身体接住每一个节拍。",
      category: "stage",
      type: "Stage",
      year: "2025",
      countMode: "clips",
      rotation: -3.8,
    },
    {
      title: "舞蹈教学与队形设计",
      caption: "05 / 舞蹈教学与队形设计 · 把动作整理成清晰结构，再让每个人一起完成。",
      category: "stage",
      type: "Dance",
      year: "2025",
      countMode: "clips",
      rotation: -2.4,
    },
  ];
  const portfolioState = {
    selectedIndex: 0,
    selectProject: null,
  };

  const projectCountLabel = (project) =>
    project.countMode === "pages"
      ? `${project.count} 页视觉提案`
      : `${project.count} 个片段`;

  const projectMeta = (project) =>
    `${project.type} · ${project.year} · ${project.count} ${
      project.countMode === "pages"
        ? "pages"
        : project.count === 1
          ? "clip"
          : "clips"
    }`;

  const hydrateWorkProjectCounts = () => {
    const videoSets = $$(".work-video-set");
    workProjects.forEach((project, index) => {
      const videoSet = videoSets[index];
      project.count =
        project.countMode === "pages"
          ? proposalSlides.length
          : videoSet
            ? $$(".work-video-card[data-video]", videoSet).length
            : 0;
    });
    return videoSets;
  };

  const matchingProjectIndexes = (filter) =>
    workProjects
      .map((project, index) => ({ project, index }))
      .filter(
        ({ project }) => filter === "all" || project.category === filter,
      )
      .map(({ index }) => index);

  const updateFilterCounts = () => {
    const filterCounts = { all: workProjects.length };
    workProjects.forEach((project) => {
      filterCounts[project.category] =
        (filterCounts[project.category] || 0) + 1;
    });
    $$("[data-filter-count]").forEach((node) => {
      const value = filterCounts[node.dataset.filterCount] || 0;
      node.textContent = padNumber(value);
    });
  };

  const updateProposalCountLabels = () => {
    const pageCount = proposalSlides.length;
    $$("[data-proposal-total]").forEach((node) => {
      node.textContent = `/ ${padNumber(pageCount)}`;
    });
    $$("[data-proposal-count-label]").forEach((node) => {
      node.textContent = `${pageCount} Pages · 16:9`;
    });
    $$("[data-proposal-card-label]").forEach((node) => {
      node.textContent = `${pageCount} PAGES · VISUAL PROPOSAL`;
    });
  };

  let scrollRefreshFrame = 0;
  const refreshScrollLayout = () => {
    if (!ScrollTrigger || typeof ScrollTrigger.refresh !== "function") return;
    window.cancelAnimationFrame(scrollRefreshFrame);
    scrollRefreshFrame = window.requestAnimationFrame(() => {
      scrollRefreshFrame = window.requestAnimationFrame(() => {
        scrollRefreshFrame = 0;
        try {
          ScrollTrigger.refresh();
        } catch (error) {
          console.error("[portfolio:scroll] Unable to refresh layout.", error);
        }
      });
    });
  };

  function initPortfolioStats() {
    const videoSets = hydrateWorkProjectCounts();
    const metrics = {
      categories: workProjects.length,
      clips: workProjects
        .filter((project) => project.countMode === "clips")
        .reduce((total, project) => total + project.count, 0),
      pages: workProjects
        .filter((project) => project.countMode === "pages")
        .reduce((total, project) => total + project.count, 0),
      trailers: $$("[data-roommates-trailer]").length,
    };

    $$("[data-hero-metric]").forEach((node) => {
      const value = metrics[node.dataset.heroMetric];
      if (Number.isFinite(value)) node.textContent = padNumber(value);
    });
    updateFilterCounts();
    updateProposalCountLabels();
    if (videoSets.length !== workProjects.length) {
      console.warn(
        `[portfolio:stats] Expected ${workProjects.length} work sets, found ${videoSets.length}.`,
      );
    }
  }

  function initWorkPreview() {
    const videoSets = hydrateWorkProjectCounts();
    const rows = $$(".work-row");
    const projectRows = rows.map((row) => ({
      row,
      item: row.closest("li"),
    }));
    const sheet = $(".contact-sheet");
    const caption = $("[data-work-caption]");
    const clipCount = $("[data-work-count]");
    const workIndexCounter = $("[data-work-index-counter]");
    if (
      !rows.length ||
      rows.length !== workProjects.length ||
      videoSets.length !== workProjects.length ||
      !sheet ||
      !caption
    ) {
      throw new Error(
        "Work preview markup is incomplete or does not match project data.",
      );
    }

    projectRows.forEach(({ row, item }, index) => {
      const project = workProjects[index];
      const meta = $("[data-work-meta]", row);
      item.dataset.workCategory = project.category;
      if (meta) meta.textContent = projectMeta(project);
      row.setAttribute(
        "aria-label",
        project.category === "proposal"
          ? `查看${project.title}，${project.count} 页视觉提案`
          : `预览作品：${project.title}，${project.count} 个片段`,
      );
    });

    let selectedIndex = Math.max(
      0,
      rows.findIndex((row) => row.classList.contains("is-selected")),
    );

    const selectProject = (index, { animate = true } = {}) => {
      const project = workProjects[index];
      const activeVideos = videoSets[index];
      if (!project || !activeVideos) return;
      selectedIndex = index;
      portfolioState.selectedIndex = index;
      rows.forEach((item, itemIndex) => {
        const selected = itemIndex === index;
        item.classList.toggle("is-selected", selected);
        if (selected) item.setAttribute("aria-current", "true");
        else item.removeAttribute("aria-current");
      });

      caption.textContent = project.caption;
      if (clipCount) clipCount.textContent = projectCountLabel(project);
      if (workIndexCounter) {
        workIndexCounter.textContent = `${padNumber(index + 1)} / ${padNumber(
          workProjects.length,
        )}`;
      }

      videoSets.forEach((videoSet, setIndex) => {
        videoSet.hidden = setIndex !== index;
      });

      const revealTargets =
        index === 0
          ? $$(".roommates-trailer, .project-entry-card", activeVideos)
          : $$(".work-video-card", activeVideos);
      const usesCardRotation = index !== 0;

      if (gsap && !reduceMotion && animate) {
        gsap.fromTo(
          revealTargets,
          {
            autoAlpha: 0,
            y: 16,
            rotation: usesCardRotation
              ? (cardIndex) => [-1.2, 1, -0.6][cardIndex % 3]
              : 0,
          },
          {
            autoAlpha: 1,
            y: 0,
            rotation: usesCardRotation
              ? (cardIndex) => [0, 0.7, -0.6][cardIndex % 3]
              : 0,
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
      refreshScrollLayout();
    };

    rows.forEach((row, index) => {
      row.addEventListener("click", () => selectProject(index));
    });

    portfolioState.selectProject = selectProject;
    selectProject(selectedIndex, { animate: false });
  }

  function initWorkFilters() {
    const filterButtons = $$("[data-work-filter]");
    const rows = $$(".work-row");
    const items = rows.map((row) => row.closest("li"));
    if (!filterButtons.length || !rows.length) return;

    let activeFilter = "all";
    updateFilterCounts();

    const applyFilter = (filter) => {
      const available = matchingProjectIndexes(filter);
      if (!available.length) return;
      activeFilter = filter;
      filterButtons.forEach((button) => {
        const active = button.dataset.workFilter === activeFilter;
        button.classList.toggle("is-active", active);
        button.setAttribute("aria-pressed", String(active));
      });

      items.forEach((item, index) => {
        if (item) item.hidden = !available.includes(index);
      });
      if (!available.includes(portfolioState.selectedIndex)) {
        if (typeof portfolioState.selectProject === "function") {
          portfolioState.selectProject(available[0]);
        } else {
          portfolioState.selectedIndex = available[0];
          rows.forEach((row, index) => {
            const selected = index === available[0];
            row.classList.toggle("is-selected", selected);
            if (selected) row.setAttribute("aria-current", "true");
            else row.removeAttribute("aria-current");
          });
        }
      }

      if (gsap && !reduceMotion) {
        const visibleItems = available
          .map((index) => items[index])
          .filter(Boolean);
        gsap.fromTo(
          visibleItems,
          { autoAlpha: 0, y: 12 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.36,
            stagger: 0.05,
            ease: "power2.out",
            overwrite: "auto",
            clearProps: "transform,opacity,visibility",
          },
        );
      }
      refreshScrollLayout();
    };

    filterButtons.forEach((button) => {
      button.addEventListener("click", () => {
        applyFilter(button.dataset.workFilter || "all");
      });
    });
    applyFilter(activeFilter);
  }

  function initBilibiliPlayers() {
    const PLAYER_BASE = "https://player.bilibili.com/player.html";
    const VIDEO_BASE = "https://www.bilibili.com/video/";
    const modal = $("[data-bilibili-modal]");
    const hosts = $$("[data-bilibili-bvid]");
    if (!modal || !hosts.length) return;

    const trailer = $("[data-roommates-trailer]");
    const player = $("[data-bilibili-player]", modal);
    const closeButton = $("[data-bilibili-close]", modal);
    const openInBilibili = $(".bilibili-open-link", modal);
    const modalTitle = $("#bilibili-modal-title", modal);
    if (
      !player ||
      !closeButton ||
      !openInBilibili ||
      !modalTitle
    ) {
      throw new Error("Bilibili player markup is incomplete.");
    }

    const backgroundRegions = [
      $(".site-header"),
      $("#main-content"),
      $(".page-status"),
    ].filter(Boolean);
    let frame = null;
    let lastTrigger = null;
    let activeHost = null;

    const setBackgroundInert = (inert) => {
      backgroundRegions.forEach((region) => {
        region.inert = inert;
      });
    };

    const destroyPlayer = () => {
      if (!frame) return;
      frame.src = "about:blank";
      frame.removeAttribute("src");
      frame.remove();
      frame = null;
      player.replaceChildren();
    };

    const createPlayer = (bvid, title) => {
      destroyPlayer();
      frame = document.createElement("iframe");
      frame.src = `${PLAYER_BASE}?bvid=${encodeURIComponent(
        bvid,
      )}&high_quality=1&danmaku=0`;
      frame.title = `${title} · B站播放器`;
      frame.className = "bilibili-player__iframe";
      frame.setAttribute(
        "allow",
        "autoplay; fullscreen; picture-in-picture; web-share",
      );
      frame.setAttribute("allowfullscreen", "");
      frame.setAttribute("webkitallowfullscreen", "true");
      frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
      player.append(frame);
    };

    const getFocusableElements = () =>
      $$("button:not([disabled]), a[href], iframe", modal).filter(
        (element) =>
          !element.hidden &&
          element.getClientRects().length > 0 &&
          getComputedStyle(element).visibility !== "hidden",
      );

    const openPlayer = (trigger, host) => {
      const bvid = String(host.dataset.bilibiliBvid || "").trim();
      if (!/^BV[0-9A-Za-z]+$/.test(bvid)) return;
      const title = host.dataset.bilibiliTitle || `${bvid} · B站播放`;

      activeHost = host;
      lastTrigger = trigger;
      modalTitle.textContent = title;
      openInBilibili.href = `${VIDEO_BASE}${bvid}/`;
      createPlayer(bvid, title);
      modal.classList.add("open");
      modal.setAttribute("aria-hidden", "false");
      document.body.classList.add("is-video-modal-open");
      if (host === trailer) host.dataset.state = "playing";
      else host.dataset.bilibiliOpen = "true";
      setBackgroundInert(true);
      modal.focus({ preventScroll: true });
      window.requestAnimationFrame(() => {
        if (modal.classList.contains("open")) {
          closeButton.focus({ preventScroll: true });
        }
      });
    };

    const closePlayer = () => {
      if (!modal.classList.contains("open")) return;
      destroyPlayer();
      modal.classList.remove("open");
      modal.setAttribute("aria-hidden", "true");
      document.body.classList.remove("is-video-modal-open");
      if (activeHost === trailer) delete trailer.dataset.state;
      else if (activeHost) delete activeHost.dataset.bilibiliOpen;
      activeHost = null;
      setBackgroundInert(false);
      lastTrigger?.focus({ preventScroll: true });
      lastTrigger = null;
    };

    hosts.forEach((host) => {
      const triggers =
        host === trailer
          ? $$("[data-trailer-play], [data-trailer-fullscreen]", host)
          : host.matches(".work-video-card")
            ? [host]
            : $$("[data-bilibili-trigger]", host);

      triggers.forEach((trigger) => {
        trigger.addEventListener("click", () => openPlayer(trigger, host));
        if (trigger.matches("[role='button']")) {
          trigger.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.code === "Space") {
              event.preventDefault();
              openPlayer(trigger, host);
            }
          });
        }
      });
    });

    closeButton.addEventListener("click", closePlayer);
    openInBilibili.addEventListener("click", closePlayer);
    modal.addEventListener("click", (event) => {
      if (event.target === modal) closePlayer();
    });

    document.addEventListener("keydown", (event) => {
      if (!modal.classList.contains("open")) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closePlayer();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = getFocusableElements();
      if (!focusable.length) {
        event.preventDefault();
        modal.focus({ preventScroll: true });
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (
        (event.shiftKey && (active === first || !modal.contains(active))) ||
        (!event.shiftKey && (active === last || !modal.contains(active)))
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    });

    window.addEventListener("pagehide", destroyPlayer);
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
    const statusText = $("[data-proposal-status-text]", modal);
    const retryButton = $("[data-proposal-retry]", modal);
    const caption = $("[data-proposal-caption]", modal);
    const currentLabel = $("[data-proposal-current-label]", modal);
    const currentCount = $("[data-proposal-current]", modal);
    const totalCount = $("[data-proposal-total]", modal);
    const countLabel = $("[data-proposal-count-label]", modal);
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
      !statusText ||
      !retryButton ||
      !caption ||
      !currentLabel ||
      !currentCount ||
      !totalCount ||
      !countLabel ||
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

    const zoomSteps = [1, 1.25, 1.5, 1.75, 2, 2.5];
    const resolveProposalAsset = (relativePath) =>
      new URL(relativePath, portfolioAssetBase).href;
    const slideImagePath = (index, cacheBust) => {
      const src = resolveProposalAsset(
        `preview/slide-${padNumber(index + 1)}-1600.webp`,
      );
      return cacheBust ? `${src}?retry=${cacheBust}` : src;
    };
    const firstSlidePreviewUrl = resolveProposalAsset(
      "preview/slide-01-1280.webp",
    );
    updateProposalCountLabels();

    let currentIndex = 0;
    let zoomIndex = 0;
    let lastTrigger = null;
    let loadRequest = 0;
    let didSwipe = false;
    let pointerStart = null;
    const slidePreloads = new Map();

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
      thumbImage.src = resolveProposalAsset(
        `thumbs/slide-${padNumber(index + 1)}.webp`,
      );
      thumbImage.alt = "";
      thumbImage.width = 240;
      thumbImage.height = 135;
      thumbImage.loading = "lazy";
      thumbImage.decoding = "async";
      thumbImage.draggable = false;
      number.textContent = padNumber(index + 1);
      button.append(thumbImage, number);
      button.addEventListener("click", () => showSlide(index));
      thumbsRoot.append(button);
      return button;
    });

    const preloadSlide = (index) => {
      if (index < 0 || index >= proposalSlides.length) return null;
      if (slidePreloads.has(index)) return slidePreloads.get(index);
      const preload = new Image();
      preload.decoding = "async";
      preload.src = slideImagePath(index);
      slidePreloads.set(index, preload);
      return preload;
    };

    const preloadNeighbors = (index) => {
      [-1, 1, -2, 2].forEach((offset) => {
        preloadSlide(index + offset);
      });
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

    const showSlide = (
      index,
      { retry = false, preview = false } = {},
    ) => {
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
      image.alt = slide.alt;

      if (preview && currentIndex === 0 && !retry) {
        image.onload = null;
        image.onerror = null;
        image.classList.remove("is-loading");
        stage.dataset.loading = "false";
        stage.dataset.error = "false";
        stage.removeAttribute("aria-busy");
        statusText.textContent = "第 01 页已加载";
        retryButton.hidden = true;
        image.src = firstSlidePreviewUrl;

        let fullImage = slidePreloads.get(0);
        if (fullImage?.complete && fullImage.naturalWidth === 0) {
          slidePreloads.delete(0);
          fullImage = null;
        }
        fullImage = preloadSlide(0);
        const swapToFullResolution = () => {
          if (
            request !== loadRequest ||
            !modal.open ||
            currentIndex !== 0
          ) {
            return;
          }
          if (fullImage?.naturalWidth > 0) image.src = fullImage.src;
        };
        if (fullImage?.complete && fullImage.naturalWidth > 0) {
          swapToFullResolution();
        } else {
          fullImage?.addEventListener("load", swapToFullResolution, {
            once: true,
          });
        }
        preloadNeighbors(0);
        return;
      }

      stage.dataset.loading = "true";
      stage.dataset.error = "false";
      stage.setAttribute("aria-busy", "true");
      statusText.textContent = `正在加载第 ${padNumber(currentIndex + 1)} 页…`;
      retryButton.hidden = true;
      image.classList.add("is-loading");

      const finishLoading = () => {
        if (request !== loadRequest) return;
        image.classList.remove("is-loading");
        stage.dataset.loading = "false";
        stage.dataset.error = "false";
        stage.removeAttribute("aria-busy");
        statusText.textContent = `第 ${padNumber(currentIndex + 1)} 页已加载`;
        retryButton.hidden = true;
      };

      const showError = () => {
        if (request !== loadRequest) return;
        slidePreloads.delete(currentIndex);
        image.classList.remove("is-loading");
        stage.dataset.loading = "false";
        stage.dataset.error = "true";
        stage.removeAttribute("aria-busy");
        statusText.textContent =
          "这一页暂时没有加载成功，请点击重试，或打开 PDF 原稿查看。";
        retryButton.hidden = false;
      };

      image.onload = finishLoading;
      image.onerror = showError;

      if (retry) slidePreloads.delete(currentIndex);
      const cached = slidePreloads.get(currentIndex);
      const slideSrc = slideImagePath(
        currentIndex,
        retry ? Date.now() : undefined,
      );
      if (cached?.complete && cached.naturalWidth > 0) {
        image.src = cached.src;
        finishLoading();
      } else {
        image.src = slideSrc;
        if (image.complete && image.naturalWidth > 0) finishLoading();
      }

      preloadNeighbors(currentIndex);
    };

    const openViewer = (trigger) => {
      lastTrigger = trigger;
      document.body.classList.add("is-proposal-open");
      if (!modal.open) modal.showModal();
      showSlide(0, { preview: true });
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
    modal.addEventListener("cancel", (event) => {
      event.preventDefault();
      closeViewer();
    });
    modal.addEventListener("close", () => {
      loadRequest += 1;
      document.body.classList.remove("is-proposal-open");
      image.classList.remove("is-loading");
      stage.dataset.loading = "false";
      stage.dataset.error = "false";
      stage.removeAttribute("aria-busy");
      retryButton.hidden = true;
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
    retryButton.addEventListener("click", (event) => {
      event.stopPropagation();
      showSlide(currentIndex, { retry: true });
    });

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
    const warmFirstSlide = () => preloadSlide(0);
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(warmFirstSlide, { timeout: 1200 });
    } else {
      window.setTimeout(warmFirstSlide, 500);
    }
  }

  function initLazyCarousel() {
    const mount = $("#arch-carousel-root");
    const entryHost = mount?.closest("[data-carousel-entry]");
    const entry = entryHost?.dataset.carouselEntry;
    if (!mount || !entryHost || !entry) return;

    let started = false;
    let observer;
    const load = () => {
      if (started) return;
      started = true;
      observer?.disconnect();
      const moduleUrl = new URL(entry, document.baseURI).href;
      import(moduleUrl)
        .then(() => {
          entryHost.dataset.carouselState = "loaded";
        })
        .catch((error) => {
          console.error("[portfolio:carousel] Failed to load gallery.", error);
          entryHost.dataset.carouselState = "error";
        });
    };

    if (!("IntersectionObserver" in window)) {
      load();
      return;
    }

    entryHost.dataset.carouselState = "pending";
    observer = new IntersectionObserver(
      (records) => {
        if (records.some((record) => record.isIntersecting)) load();
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(mount);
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

    const initialWorkReveal = gsap.utils.toArray(
      ".work-video-set:not([hidden]) .work-video-card, .work-video-set:not([hidden]) .roommates-trailer, .work-video-set:not([hidden]) .project-entry-card",
    );
    if (initialWorkReveal.length) {
      gsap.from(initialWorkReveal, {
        y: 34,
        z: -42,
        rotation: (index, element) =>
          element.matches(".work-video-card")
            ? [-3, 3, -2, 1][index % 4]
            : 0,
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
    }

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

  const initStatus = {};

  function runInitializer(name, initializer) {
    try {
      initializer();
      initStatus[name] = "ok";
    } catch (error) {
      initStatus[name] = "error";
      console.error(`[portfolio:${name}] Initialization failed.`, error);
    }
  }

  function init() {
    window.portfolioInitStatus = initStatus;
    [
      ["navigation", initNavigation],
      ["contact", initContactActions],
      ["stats", initPortfolioStats],
      ["video", initVideoPlayer],
      ["workPreview", initWorkPreview],
      ["workFilters", initWorkFilters],
      ["carousel", initLazyCarousel],
      ["bilibili", initBilibiliPlayers],
      ["proposal", initProposalViewer],
      ["cursor", initCursor],
      ["tilt", initCardTilt],
      ["depth", initDepthScenes],
      ["animations", initAnimations],
    ].forEach(([name, initializer]) => {
      runInitializer(name, initializer);
    });
    refreshScrollLayout();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
