(() => {
  "use strict";

  /* ============================================================
     基础配置与状态
     ============================================================ */
  const DEFAULT_SITE = {
    title: "我们之间的回忆",
    subtitle: "把散落在时光里的星光，收进同一片宇宙",
    enterLabel: "开启回忆",
    kicker: "A LITTLE UNIVERSE FOR YOU",
  };

  const config = window.MEMORY_CONFIG || {};
  const site = Object.assign({}, DEFAULT_SITE, config.site || {});

  const WORLD_SIZE = 1280;
  const CENTER = WORLD_SIZE / 2;
  let galaxyStretch = 1;
  let stageHeight = WORLD_SIZE;
  let stageCenterY = WORLD_SIZE / 2;
  const SPIRAL = {
    armBases: [-25, 95, 215],
    innerRadius: 220,
    radiusStep: 90,
    angleStep: 75,
    visualInner: 84,
    visualOuter: 604,
  };
  const ORBIT_SPEED = 0.00082; // 度 / 毫秒，约 7.3 分钟一圈

  const dom = {
    cover: document.getElementById("coverView"),
    coverKicker: document.getElementById("coverKicker"),
    coverTitle: document.getElementById("coverTitle"),
    coverSubtitle: document.getElementById("coverSubtitle"),
    enterButton: document.getElementById("enterButton"),
    enterButtonLabel: document.getElementById("enterButtonLabel"),
    galaxy: document.getElementById("galaxyView"),
    galaxyTitle: document.getElementById("galaxyTitle"),
    galaxyViewport: document.getElementById("galaxyViewport"),
    galaxyStage: document.getElementById("galaxyStage"),
    galaxyArt: document.getElementById("galaxyArt"),
    galaxyDust: document.getElementById("galaxyDust"),
    spiralSvg: document.getElementById("spiralSvg"),
    galaxyEmpty: document.getElementById("galaxyEmpty"),
    photoLayer: document.getElementById("photoLayer"),
    memoryCount: document.getElementById("memoryCount"),
    zoomIn: document.getElementById("zoomIn"),
    zoomOut: document.getElementById("zoomOut"),
    zoomFit: document.getElementById("zoomFit"),
    zoomControls: document.querySelector(".zoom-controls"),
    detail: document.getElementById("detailView"),
    detailScroll: document.getElementById("detailScroll"),
    detailBack: document.getElementById("detailBack"),
    detailMedia: document.getElementById("detailMedia"),
    detailDate: document.getElementById("detailDate"),
    detailTitle: document.getElementById("detailTitle"),
    detailCaption: document.getElementById("detailCaption"),
    detailIndex: document.getElementById("detailIndex"),
    detailCounterCurrent: document.getElementById("detailCounterCurrent"),
    detailCounterTotal: document.getElementById("detailCounterTotal"),
    detailMemory: document.querySelector(".detail__memory"),
    detailFigure: document.querySelector(".detail__figure"),
    prevMemory: document.getElementById("prevMemory"),
    nextMemory: document.getElementById("nextMemory"),
    starCanvas: document.getElementById("starCanvas"),
    warp: document.getElementById("warp"),
    warpStreaks: document.getElementById("warpStreaks"),
    bootVeil: document.getElementById("bootVeil"),
    liveRegion: document.getElementById("liveRegion"),
  };

  const state = {
    view: "cover",
    detailIndex: null,
    lastViewedIndex: 0,
    currentRouteKey: "",
    transitioning: false,
    interacting: false,
    pauseOrbitUntil: 0,
  };

  const camera = {
    initialized: false,
    fit: 0.3,
    scale: 0.3,
    panX: 0,
    panY: 0,
    max: 1.6,
    width: 0,
    height: 0,
  };

  const pointers = new Map();
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  let reduceMotion = prefersReducedMotion.matches;
  let photos = [];
  let photoNodes = [];
  let orbitAngle = 0;

  let dragOrigin = null;
  let pinchOrigin = null;
  let dragMoved = false;
  let pinchMoved = false;
  let suppressClickUntil = 0;
  let stageEaseTimer = 0;
  let enteredTimer = 0;
  let detailSwapTimer = 0;
  let detailSwipeStart = null;
  let detailFocusTimer = 0;
  let fallbackCloseTimer = 0;
  let detailRenderToken = 0;

  let lastFrame = 0;
  let lastStarPaint = 0;
  let nextShootingAt = 0;
  let shootingStar = null;
  let starResizeFrame = 0;
  let stars = [];

  const starContext = dom.starCanvas ? dom.starCanvas.getContext("2d") : null;
  const reduceQueryListener = (event) => {
    reduceMotion = event.matches;
    if (reduceMotion) {
      state.interacting = false;
      layoutGalaxy();
      paintStars(performance.now(), true);
    }
  };

  if (typeof prefersReducedMotion.addEventListener === "function") {
    prefersReducedMotion.addEventListener("change", reduceQueryListener);
  } else if (typeof prefersReducedMotion.addListener === "function") {
    prefersReducedMotion.addListener(reduceQueryListener);
  }

  /* ============================================================
     通用小工具
     ============================================================ */
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const padNumber = (value) => String(value).padStart(2, "0");

  function createElement(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (typeof text === "string") element.textContent = text;
    return element;
  }

  function setInert(element, value) {
    if (!element) return;
    if ("inert" in element) element.inert = value;
    if (value) {
      element.setAttribute("aria-hidden", "true");
    }
  }

  function blurIfInside(element) {
    if (!element) return;
    const active = document.activeElement;
    if (active instanceof HTMLElement && element.contains(active) && typeof active.blur === "function") {
      active.blur();
    }
  }

  function safePushState(payload, hash) {
    try {
      const url = hash || window.location.pathname + window.location.search;
      window.history.pushState(payload, "", url);
    } catch (error) {
      /* 某些本地预览环境可能限制 History API，页面本身仍然可用 */
    }
  }

  function safeReplaceState(payload, hash) {
    try {
      const url = hash || window.location.pathname + window.location.search;
      window.history.replaceState(payload, "", url);
    } catch (error) {
      /* 忽略本地文件协议下的个别限制 */
    }
  }

  function escapeHash(value) {
    try {
      return encodeURIComponent(value);
    } catch (error) {
      return value;
    }
  }

  function parseDate(value) {
    if (value === null || value === undefined) return null;
    const text = String(value).trim();
    if (!text) return null;
    const normalized = text
      .replace(/[年/.]/g, "-")
      .replace(/月/g, "-")
      .replace(/日/g, "")
      .replace(/\s+/g, " ")
      .trim();
    const timestamp = Date.parse(normalized);
    return Number.isNaN(timestamp) ? null : timestamp;
  }

  function formatDate(value) {
    const text = value === null || value === undefined ? "" : String(value).trim();
    if (!text) return "";
    const match = text.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})/);
    if (match) {
      return `${match[1]}.${padNumber(match[2])}.${padNumber(match[3])}`;
    }
    return text;
  }

  function titleCaseMemory(index) {
    return `第 ${padNumber(index + 1)} 段回忆`;
  }

  function getPhotoByHash(id) {
    return photos.findIndex((photo) => photo.id === id);
  }

  function getDetailHash(photo) {
    return `#memory-${escapeHash(photo.id)}`;
  }

  /* ============================================================
     配置整理、排序与卡片
     ============================================================ */
  function normalizePhotos() {
    const source = Array.isArray(config.photos) ? config.photos : [];
    const normalized = [];

    source.forEach((raw, sourceIndex) => {
      if (!raw || raw.hidden === true) return;
      const angleIsSet =
        raw.angle !== "" &&
        raw.angle !== null &&
        raw.angle !== undefined &&
        Number.isFinite(Number(raw.angle));
      const radiusIsSet =
        raw.radius !== "" &&
        raw.radius !== null &&
        raw.radius !== undefined &&
        Number.isFinite(Number(raw.radius)) &&
        Number(raw.radius) > 0;

      normalized.push({
        id: String(raw.id || `memory-${sourceIndex + 1}`),
        src: typeof raw.src === "string" ? raw.src.trim() : "",
        title: typeof raw.title === "string" ? raw.title.trim() : "",
        caption: typeof raw.caption === "string" ? raw.caption.trim() : "",
        date: raw.date === null || raw.date === undefined ? "" : String(raw.date).trim(),
        angle: angleIsSet ? Number(raw.angle) : null,
        radius: radiusIsSet ? Number(raw.radius) : null,
        alt: typeof raw.alt === "string" ? raw.alt.trim() : "",
        sourceIndex,
      });
    });

    normalized.sort((a, b) => {
      const timeA = parseDate(a.date);
      const timeB = parseDate(b.date);
      if (timeA !== null && timeB !== null && timeA !== timeB) return timeA - timeB;
      if (timeA !== null && timeB === null) return -1;
      if (timeA === null && timeB !== null) return 1;
      return a.sourceIndex - b.sourceIndex;
    });

    normalized.forEach((photo, index) => {
      if (photo.angle === null || photo.radius === null) {
        const ring = Math.floor(index / 3);
        const arm = index % 3;
        photo.angle = SPIRAL.armBases[arm] + ring * SPIRAL.angleStep;
        photo.radius = SPIRAL.innerRadius + ring * SPIRAL.radiusStep;
      }
      photo.angle = ((photo.angle % 360) + 360) % 360;
    });

    return normalized;
  }

  function createConstellation(seed) {
    const random = mulberry32((seed + 17) * 92821);
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("class", "photo-placeholder__constellation");
    svg.setAttribute("viewBox", "0 0 100 125");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");

    const total = 6 + Math.floor(random() * 3);
    const points = [];
    for (let i = 0; i < total; i += 1) {
      points.push({
        x: 13 + random() * 74,
        y: 9 + random() * 76,
        r: 0.6 + random() * 0.9,
      });
    }

    const lineCount = Math.max(2, total - 2);
    for (let i = 0; i < lineCount; i += 1) {
      const nextIndex = i + 1 < points.length ? i + 1 : 0;
      const line = document.createElementNS(namespace, "line");
      line.setAttribute("x1", points[i].x.toFixed(1));
      line.setAttribute("y1", points[i].y.toFixed(1));
      line.setAttribute("x2", points[nextIndex].x.toFixed(1));
      line.setAttribute("y2", points[nextIndex].y.toFixed(1));
      svg.appendChild(line);
    }

    if (points.length > 3 && random() > 0.4) {
      const line = document.createElementNS(namespace, "line");
      line.setAttribute("x1", points[0].x.toFixed(1));
      line.setAttribute("y1", points[0].y.toFixed(1));
      line.setAttribute("x2", points[points.length - 2].x.toFixed(1));
      line.setAttribute("y2", points[points.length - 2].y.toFixed(1));
      svg.appendChild(line);
    }

    const brightIndex = Math.floor(random() * points.length);
    points.forEach((point, index) => {
      const circle = document.createElementNS(namespace, "circle");
      circle.setAttribute("cx", point.x.toFixed(1));
      circle.setAttribute("cy", point.y.toFixed(1));
      circle.setAttribute("r", (index === brightIndex ? point.r + 0.7 : point.r).toFixed(1));
      if (index === brightIndex) circle.setAttribute("class", "is-bright");
      svg.appendChild(circle);
    });

    return svg;
  }

  function createPlaceholder(photo, index) {
    const tones = [
      [232, 264],
      [242, 276],
      [224, 258],
      [258, 292],
      [218, 250],
      [250, 282],
      [236, 270],
      [228, 260],
    ];
    const tone = tones[index % tones.length];
    const placeholder = document.createElement("span");
    placeholder.className = "photo-placeholder";
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.style.setProperty("--ph-a", tone[0]);
    placeholder.style.setProperty("--ph-b", tone[1]);

    placeholder.appendChild(createConstellation(index));

    const orb = document.createElement("span");
    orb.className = "photo-placeholder__orb";
    placeholder.appendChild(orb);

    const label = document.createElement("span");
    label.className = "photo-placeholder__label";
    label.textContent = "待上传照片";
    placeholder.appendChild(label);

    return placeholder;
  }

  function createCardImage(photo, media) {
    const image = document.createElement("img");
    image.className = "photo-card__image";
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.draggable = false;
    image.addEventListener("load", () => {
      if (!image.naturalWidth || image.parentElement !== media) return;
      media.classList.add("has-image");
    });
    image.addEventListener("error", () => {
      image.remove();
    });
    media.appendChild(image);
    image.src = photo.src;
    return image;
  }

  function createArrowIcon() {
    const namespace = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(namespace, "svg");
    svg.setAttribute("class", "photo-card__arrow");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(namespace, "path");
    path.setAttribute("d", "M5 12h13m-5-5 5 5-5 5");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "1.4");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.appendChild(path);
    return svg;
  }

  function renderCards() {
    dom.photoLayer.replaceChildren();
    photoNodes = [];

    if (!photos.length) {
      dom.galaxyEmpty.hidden = false;
      dom.zoomControls.hidden = true;
      dom.memoryCount.textContent = "0";
      return;
    }

    dom.galaxyEmpty.hidden = true;
    dom.zoomControls.hidden = false;

    photos.forEach((photo, index) => {
      const node = document.createElement("button");
      node.type = "button";
      node.className = "photo-node";
      node.dataset.index = String(index);
      node.style.setProperty("--reveal-delay", `${Math.min(index * 70, 680)}ms`);
      node.style.transform = "translate3d(0, 0, 0) translate(-50%, -50%)";
      node.setAttribute(
        "aria-label",
        photo.title
          ? `打开${titleCaseMemory(index)}：${photo.title}`
          : `打开${titleCaseMemory(index)}，${photo.date ? formatDate(photo.date) : "待填写时间"}`
      );

      const card = createElement("span", "photo-card");
      const media = createElement("span", "photo-card__media");
      media.appendChild(createPlaceholder(photo, index));

      if (photo.src) createCardImage(photo, media);

      const number = createElement(
        "span",
        "photo-card__number",
        `NO. ${padNumber(index + 1)}`
      );
      media.appendChild(number);
      card.appendChild(media);

      const meta = createElement("span", "photo-card__meta");
      const date = createElement(
        "span",
        "photo-card__date",
        formatDate(photo.date) || "待填写时间"
      );
      if (!photo.date) date.classList.add("is-placeholder");
      meta.appendChild(date);
      meta.appendChild(createArrowIcon());
      card.appendChild(meta);

      node.appendChild(card);
      node.addEventListener("click", () => {
        if (performance.now() < suppressClickUntil) return;
        openDetail(index);
      });

      dom.photoLayer.appendChild(node);
      photoNodes.push(node);
    });

    dom.memoryCount.textContent = String(photos.length);
    layoutGalaxy();
  }

  /* ============================================================
     星云视觉：螺旋、星尘、核心
     ============================================================ */
  function createSpiral() {
    if (!dom.spiralSvg) return;
    const namespace = "http://www.w3.org/2000/svg";
    dom.spiralSvg.replaceChildren();

    const defs = document.createElementNS(namespace, "defs");
    defs.innerHTML = `
      <radialGradient id="armGradient" gradientUnits="userSpaceOnUse" cx="640" cy="640" r="585">
        <stop offset="0" stop-color="#fff2d4" stop-opacity="0.92"/>
        <stop offset="0.2" stop-color="#e8d6ff" stop-opacity="0.62"/>
        <stop offset="0.55" stop-color="#aa91d9" stop-opacity="0.28"/>
        <stop offset="0.82" stop-color="#8c9bd0" stop-opacity="0.11"/>
        <stop offset="1" stop-color="#7f91c4" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="armGradientSoft" gradientUnits="userSpaceOnUse" cx="640" cy="640" r="600">
        <stop offset="0" stop-color="#fff4da" stop-opacity="0.5"/>
        <stop offset="0.35" stop-color="#cbb3ec" stop-opacity="0.26"/>
        <stop offset="0.75" stop-color="#a39fd8" stop-opacity="0.08"/>
        <stop offset="1" stop-color="#93a2ce" stop-opacity="0"/>
      </radialGradient>
      <filter id="armSoftBlur" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="9"/>
      </filter>
      <filter id="armFineBlur" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="1.8"/>
      </filter>
    `;
    dom.spiralSvg.appendChild(defs);

    SPIRAL.armBases.forEach((base) => {
      const pathData = buildSpiralPath(base);
      const wide = document.createElementNS(namespace, "path");
      wide.setAttribute("d", pathData);
      wide.setAttribute("fill", "none");
      wide.setAttribute("stroke", "url(#armGradientSoft)");
      wide.setAttribute("stroke-width", "84");
      wide.setAttribute("stroke-linecap", "round");
      wide.setAttribute("opacity", "0.34");
      wide.setAttribute("filter", "url(#armSoftBlur)");
      dom.spiralSvg.appendChild(wide);

      const middle = document.createElementNS(namespace, "path");
      middle.setAttribute("d", pathData);
      middle.setAttribute("fill", "none");
      middle.setAttribute("stroke", "url(#armGradient)");
      middle.setAttribute("stroke-width", "21");
      middle.setAttribute("stroke-linecap", "round");
      middle.setAttribute("opacity", "0.4");
      middle.setAttribute("filter", "url(#armFineBlur)");
      dom.spiralSvg.appendChild(middle);

      const fine = document.createElementNS(namespace, "path");
      fine.setAttribute("d", pathData);
      fine.setAttribute("fill", "none");
      fine.setAttribute("stroke", "url(#armGradient)");
      fine.setAttribute("stroke-width", "1.15");
      fine.setAttribute("stroke-linecap", "round");
      fine.setAttribute("stroke-dasharray", "1 8");
      fine.setAttribute("opacity", "0.48");
      dom.spiralSvg.appendChild(fine);
    });
  }

  function buildSpiralPath(baseAngle) {
    let path = "";
    const start = SPIRAL.visualInner;
    const end = SPIRAL.visualOuter;
    for (let radius = start; radius <= end; radius += 4) {
      const angle =
        baseAngle + (radius - SPIRAL.innerRadius) * (SPIRAL.angleStep / SPIRAL.radiusStep);
      const radians = (angle * Math.PI) / 180;
      const x = CENTER + radius * Math.cos(radians);
      const y = CENTER + radius * Math.sin(radians);
      path += `${radius === start ? "M" : " L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return path;
  }

  function createDust() {
    if (!dom.galaxyDust) return;
    const random = mulberry32(39017);
    const fragment = document.createDocumentFragment();
    const colors = [
      ["rgba(247, 241, 255, 0.86)", "rgba(196, 180, 240, 0.25)"],
      ["rgba(255, 242, 213, 0.9)", "rgba(240, 207, 158, 0.26)"],
      ["rgba(197, 211, 255, 0.78)", "rgba(133, 157, 216, 0.24)"],
      ["rgba(220, 203, 255, 0.68)", "rgba(166, 139, 211, 0.2)"],
    ];

    for (let i = 0; i < 88; i += 1) {
      let radius;
      let angle;
      if (i < 60) {
        const arm = i % SPIRAL.armBases.length;
        radius = 120 + random() * 470;
        angle =
          SPIRAL.armBases[arm] +
          (radius - SPIRAL.innerRadius) * (SPIRAL.angleStep / SPIRAL.radiusStep) +
          (random() - 0.5) * 18;
      } else {
        radius = 170 + Math.sqrt(random()) * 390;
        angle = random() * 360;
      }

      const radians = (angle * Math.PI) / 180;
      const x = CENTER + radius * Math.cos(radians);
      const y = CENTER + radius * Math.sin(radians);
      const dot = document.createElement("span");
      dot.className = "galaxy__dust-dot";
      const color = colors[Math.floor(random() * colors.length)];
      dot.style.left = `${((x / WORLD_SIZE) * 100).toFixed(3)}%`;
      dot.style.top = `${((y / WORLD_SIZE) * 100).toFixed(3)}%`;
      dot.style.setProperty("--size", `${(0.7 + random() * 2.1).toFixed(1)}px`);
      dot.style.setProperty("--alpha", (0.2 + random() * 0.62).toFixed(2));
      dot.style.setProperty("--star-color", color[0]);
      dot.style.setProperty("--star-glow", color[1]);
      dot.style.setProperty("--twinkle-duration", `${(4.5 + random() * 7).toFixed(1)}s`);
      dot.style.setProperty("--twinkle-delay", `${(-random() * 9).toFixed(1)}s`);
      fragment.appendChild(dot);
    }
    dom.galaxyDust.replaceChildren(fragment);
  }

  function calculateGalaxyStretch() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);

    // 桌面端保持完整的圆形星系；竖屏手机把星系轻轻展开成倾斜的椭圆，
    // 既保留“缓慢自转的星云”感觉，也能更充分地利用手机的长屏幕。
    if (width >= 900) return 1;

    const byAspect = (height / width) * 0.82;
    const byAvailableHeight = (height - 96) / Math.max(1, width - 32);
    return clamp(Math.min(1.8, byAspect, byAvailableHeight), 1, 1.8);
  }

  function updateGalaxyGeometry() {
    galaxyStretch = calculateGalaxyStretch();
    stageHeight = WORLD_SIZE * galaxyStretch;
    stageCenterY = stageHeight / 2;

    if (dom.galaxyStage) {
      dom.galaxyStage.style.height = `${stageHeight.toFixed(2)}px`;
      dom.galaxyStage.style.marginTop = `${(-stageHeight / 2).toFixed(2)}px`;
    }
    layoutGalaxy();
  }

  function layoutGalaxy() {
    const rotation = orbitAngle;
    if (dom.galaxyArt) {
      dom.galaxyArt.style.transform = `scaleY(${galaxyStretch.toFixed(4)}) rotate(${rotation.toFixed(3)}deg)`;
    }
    if (!photos.length) return;

    photos.forEach((photo, index) => {
      const node = photoNodes[index];
      if (!node) return;
      const radians = ((photo.angle + rotation) * Math.PI) / 180;
      const x = CENTER + photo.radius * Math.cos(radians);
      const y = stageCenterY + photo.radius * Math.sin(radians) * galaxyStretch;
      node.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%)`;
      node.style.zIndex = String(100 + Math.round(y));
    });
  }

  /* ============================================================
     相机：全景、缩放、拖拽
     ============================================================ */
  function computeFitScale() {
    const rect = dom.galaxyViewport.getBoundingClientRect();
    const width = rect.width || window.innerWidth;
    const height = rect.height || window.innerHeight;
    const padX = Math.max(16, Math.min(52, width * 0.045));
    const padY = Math.max(24, Math.min(82, height * 0.085));
    return Math.max(
      0.12,
      Math.min((width - padX * 2) / WORLD_SIZE, (height - padY * 2) / stageHeight)
    );
  }

  function updateCameraMetrics({ initial = false } = {}) {
    const rect = dom.galaxyViewport.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const wasHome =
      !camera.initialized ||
      (Math.abs(camera.scale - camera.fit) < 0.0015 &&
        Math.abs(camera.panX) < 1 &&
        Math.abs(camera.panY) < 1);

    updateGalaxyGeometry();
    camera.width = rect.width;
    camera.height = rect.height;
    camera.fit = computeFitScale();
    camera.max = Math.min(2.2, Math.max(1.35, camera.fit * 6));

    if (wasHome || initial) {
      camera.scale = camera.fit;
      camera.panX = 0;
      camera.panY = 0;
    } else {
      camera.scale = clamp(camera.scale, camera.fit, camera.max);
      clampPan();
    }
    camera.initialized = true;
    applyCamera();
  }

  function clampPan() {
    const halfWidth = (WORLD_SIZE * camera.scale) / 2;
    const halfHeight = (stageHeight * camera.scale) / 2;
    const limitX = Math.max(0, halfWidth - camera.width / 2);
    const limitY = Math.max(0, halfHeight - camera.height / 2);
    camera.panX = clamp(camera.panX, -limitX, limitX);
    camera.panY = clamp(camera.panY, -limitY, limitY);
  }

  function applyCamera() {
    if (!dom.galaxyStage) return;
    dom.galaxyStage.style.transform = `translate3d(${camera.panX.toFixed(2)}px, ${camera.panY.toFixed(2)}px, 0) scale(${camera.scale.toFixed(5)})`;
    updateZoomButtons();
  }

  function updateZoomButtons() {
    if (!dom.zoomIn) return;
    const atHome =
      Math.abs(camera.scale - camera.fit) < 0.0015 &&
      Math.abs(camera.panX) < 1 &&
      Math.abs(camera.panY) < 1;
    dom.zoomIn.disabled = camera.scale >= camera.max - 0.001;
    dom.zoomOut.disabled = camera.scale <= camera.fit + 0.001;
    dom.zoomFit.disabled = atHome;
  }

  function clearStageEase() {
    if (stageEaseTimer) {
      window.clearTimeout(stageEaseTimer);
      stageEaseTimer = 0;
    }
    dom.galaxyStage.classList.remove("is-eased");
  }

  function useStageEase() {
    dom.galaxyStage.classList.add("is-eased");
    if (stageEaseTimer) window.clearTimeout(stageEaseTimer);
    stageEaseTimer = window.setTimeout(() => {
      dom.galaxyStage.classList.remove("is-eased");
      stageEaseTimer = 0;
    }, reduceMotion ? 30 : 760);
  }

  function zoomAtPoint(targetScale, screenX, screenY, smooth = false) {
    const rect = dom.galaxyViewport.getBoundingClientRect();
    const nextScale = clamp(targetScale, camera.fit, camera.max);
    const pointX = screenX - rect.left;
    const pointY = screenY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const worldX = CENTER + (pointX - centerX - camera.panX) / camera.scale;
    const worldY = stageCenterY + (pointY - centerY - camera.panY) / camera.scale;

    if (smooth) useStageEase();
    else clearStageEase();

    camera.scale = nextScale;
    camera.panX = pointX - centerX - nextScale * (worldX - CENTER);
    camera.panY = pointY - centerY - nextScale * (worldY - stageCenterY);
    clampPan();
    applyCamera();
  }

  function zoomBy(factor, smooth = false) {
    const rect = dom.galaxyViewport.getBoundingClientRect();
    zoomAtPoint(
      camera.scale * factor,
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      smooth
    );
  }

  function resetCamera(smooth = true) {
    updateCameraMetrics();
    if (smooth && !reduceMotion) useStageEase();
    else clearStageEase();
    camera.scale = camera.fit;
    camera.panX = 0;
    camera.panY = 0;
    applyCamera();
  }

  function distBetweenPoints(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function midpoint(a, b) {
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  function beginPinchIfPossible() {
    if (pointers.size < 2) return;
    const [first, second] = Array.from(pointers.values());
    const rect = dom.galaxyViewport.getBoundingClientRect();
    const mid = midpoint(first, second);
    pinchOrigin = {
      distance: Math.max(1, distBetweenPoints(first, second)),
      scale: camera.scale,
      worldX: CENTER + (mid.x - rect.left - rect.width / 2 - camera.panX) / camera.scale,
      worldY: stageCenterY + (mid.y - rect.top - rect.height / 2 - camera.panY) / camera.scale,
    };
    dragOrigin = null;
    pinchMoved = false;
  }

  function markInteraction() {
    state.interacting = true;
    state.pauseOrbitUntil = performance.now() + 1100;
  }

  function resetPointerState() {
    pointers.clear();
    dragOrigin = null;
    pinchOrigin = null;
    state.interacting = false;
    dom.galaxyViewport.classList.remove("is-grabbing");
  }

  function endPointerInteraction(event) {
    if (event && pointers.has(event.pointerId)) pointers.delete(event.pointerId);

    if (pointers.size === 1) {
      const remaining = Array.from(pointers.values())[0];
      dragOrigin = {
        x: remaining.x,
        y: remaining.y,
        panX: camera.panX,
        panY: camera.panY,
      };
      pinchOrigin = null;
    }

    if (pointers.size === 0) {
      state.interacting = false;
      state.pauseOrbitUntil = performance.now() + 950;
      if (dragMoved || pinchMoved) suppressClickUntil = performance.now() + 360;
      dom.galaxyViewport.classList.remove("is-grabbing");
      dragOrigin = null;
      pinchOrigin = null;
    }
  }

  /* ============================================================
     页面显示与路由
     ============================================================ */
  function readRoute() {
    let hash = "";
    try {
      hash = decodeURIComponent(window.location.hash.replace(/^#\/?/, ""));
    } catch (error) {
      hash = window.location.hash.replace(/^#\/?/, "");
    }

    if (hash === "galaxy") return { view: "galaxy" };
    if (hash.startsWith("memory-")) {
      return { view: "detail", id: hash.slice("memory-".length) };
    }
    return { view: "cover" };
  }

  function routeKey(route) {
    if (route.view === "detail") return `detail:${route.id}`;
    return route.view;
  }

  function showCoverUI({ focusEnter = false } = {}) {
    state.view = "cover";
    state.detailIndex = null;
    resetPointerState();
    blurIfInside(dom.galaxy);
    blurIfInside(dom.detail);
    dom.cover.classList.add("is-active");
    dom.cover.setAttribute("aria-hidden", "false");
    setInert(dom.cover, false);
    dom.galaxy.classList.remove("is-active", "is-behind");
    dom.galaxy.setAttribute("aria-hidden", "true");
    setInert(dom.galaxy, true);
    dom.detail.classList.remove("is-active");
    dom.detail.setAttribute("aria-hidden", "true");
    setInert(dom.detail, true);
    dom.enterButton.disabled = false;
    document.title = site.title;
    state.interacting = false;

    if (focusEnter) {
      window.setTimeout(() => {
        if (state.view === "cover") dom.enterButton.focus({ preventScroll: true });
      }, 360);
    }
  }

  function ensureGalaxyEntered() {
    if (dom.galaxy.classList.contains("is-entered")) return;
    if (enteredTimer) window.clearTimeout(enteredTimer);
    enteredTimer = window.setTimeout(() => {
      dom.galaxy.classList.add("is-entered");
      enteredTimer = 0;
    }, reduceMotion ? 30 : 180);
  }

  function showGalaxyUI({ restoreFocus = false } = {}) {
    const cameFromDetail = state.view === "detail";
    state.view = "galaxy";
    state.detailIndex = null;
    resetPointerState();

    blurIfInside(dom.cover);
    blurIfInside(dom.detail);
    dom.cover.classList.remove("is-active");
    dom.cover.setAttribute("aria-hidden", "true");
    setInert(dom.cover, true);

    dom.galaxy.classList.add("is-active");
    dom.galaxy.classList.remove("is-behind");
    dom.galaxy.setAttribute("aria-hidden", "false");
    setInert(dom.galaxy, false);

    dom.detail.classList.remove("is-active");
    dom.detail.setAttribute("aria-hidden", "true");
    setInert(dom.detail, true);

    ensureGalaxyEntered();
    document.title = site.title;
    state.interacting = false;

    if ((restoreFocus || cameFromDetail) && photoNodes.length) {
      const focusIndex = clamp(state.lastViewedIndex, 0, photoNodes.length - 1);
      window.setTimeout(() => {
        if (state.view !== "galaxy") return;
        photoNodes[focusIndex].focus({ preventScroll: true });
      }, 220);
    }
  }

  function renderDetail(index, { animate = false } = {}) {
    const photo = photos[index];
    if (!photo) return;

    state.detailIndex = index;
    state.lastViewedIndex = index;

    if (animate) {
      dom.detailMemory.classList.remove("is-changing");
      void dom.detailMemory.offsetWidth;
      dom.detailMemory.classList.add("is-changing");
      if (detailSwapTimer) window.clearTimeout(detailSwapTimer);
      detailSwapTimer = window.setTimeout(() => {
        dom.detailMemory.classList.remove("is-changing");
        detailSwapTimer = 0;
      }, 650);
    }

    dom.detailMedia.replaceChildren();
    dom.detailMedia.className = "detail__media";
    dom.detailMedia.style.removeProperty("--media-ratio");
    dom.detailMedia.appendChild(createPlaceholder(photo, index));
    const renderToken = ++detailRenderToken;

    if (photo.src) {
      const image = document.createElement("img");
      image.className = "detail__image";
      image.alt = photo.alt || photo.title || `${titleCaseMemory(index)}的照片`;
      image.decoding = "async";
      image.addEventListener("load", () => {
        if (
          renderToken !== detailRenderToken ||
          !image.isConnected ||
          image.parentElement !== dom.detailMedia ||
          !image.naturalWidth ||
          !image.naturalHeight
        ) {
          return;
        }
        const ratio = clamp(image.naturalWidth / image.naturalHeight, 0.68, 1.85);
        dom.detailMedia.style.setProperty("--media-ratio", ratio.toFixed(4));
        dom.detailMedia.classList.add("has-image");
      });
      image.addEventListener("error", () => {
        if (image.parentElement === dom.detailMedia) image.remove();
      });
      dom.detailMedia.appendChild(image);
      image.src = photo.src;
    }

    const dateLabel = formatDate(photo.date);
    dom.detailDate.textContent = dateLabel || "待填写时间";
    dom.detailDate.classList.toggle("is-placeholder", !dateLabel);

    dom.detailTitle.textContent = photo.title;
    dom.detailTitle.hidden = !photo.title;

    const hasCaption = Boolean(photo.caption);
    dom.detailCaption.textContent = hasCaption ? photo.caption : "待填写配文";
    dom.detailCaption.classList.toggle("is-placeholder", !hasCaption);

    dom.detailIndex.textContent = `MEMORY ${padNumber(index + 1)}`;
    dom.detailCounterCurrent.textContent = padNumber(index + 1);
    dom.detailCounterTotal.textContent = padNumber(photos.length);

    dom.prevMemory.disabled = index <= 0;
    dom.nextMemory.disabled = index >= photos.length - 1;
    dom.prevMemory.setAttribute("aria-disabled", String(index <= 0));
    dom.nextMemory.setAttribute("aria-disabled", String(index >= photos.length - 1));

    dom.detail.setAttribute("aria-label", `${titleCaseMemory(index)}详情`);
    document.title = photo.title ? `${photo.title} · ${site.title}` : `${titleCaseMemory(index)} · ${site.title}`;

    if (dom.detailScroll) dom.detailScroll.scrollTop = 0;
  }

  function showDetailUI(index, { focus = true, animate = false } = {}) {
    if (!photos[index]) return;
    state.view = "detail";
    state.lastViewedIndex = index;
    resetPointerState();

    blurIfInside(dom.cover);
    blurIfInside(dom.galaxy);
    dom.cover.classList.remove("is-active");
    dom.cover.setAttribute("aria-hidden", "true");
    setInert(dom.cover, true);

    dom.galaxy.classList.add("is-active", "is-behind");
    dom.galaxy.setAttribute("aria-hidden", "true");
    setInert(dom.galaxy, true);
    ensureGalaxyEntered();

    dom.detail.classList.add("is-active");
    dom.detail.setAttribute("aria-hidden", "false");
    setInert(dom.detail, false);

    renderDetail(index, { animate });
    state.interacting = false;

    if (detailFocusTimer) window.clearTimeout(detailFocusTimer);
    if (focus) {
      detailFocusTimer = window.setTimeout(() => {
        if (state.view === "detail") dom.detail.focus({ preventScroll: true });
        detailFocusTimer = 0;
      }, reduceMotion ? 30 : 220);
    }

    dom.liveRegion.textContent = `已打开${titleCaseMemory(index)}，共 ${photos.length} 段回忆。`;
  }

  function openDetail(index, { updateHistory = true, focus = true, animate = false } = {}) {
    if (!photos[index]) return;
    const wasDetail = state.view === "detail";
    showDetailUI(index, { focus, animate: animate || wasDetail });

    if (!updateHistory) return;
    const photo = photos[index];
    if (wasDetail) {
      safeReplaceState(
        { memoryView: "detail", index, id: photo.id },
        getDetailHash(photo)
      );
    } else {
      safePushState(
        { memoryView: "detail", index, id: photo.id },
        getDetailHash(photo)
      );
    }
    state.currentRouteKey = `detail:${photo.id}`;
  }

  function closeDetailDirect({ restoreFocus = true } = {}) {
    if (state.view !== "detail") return;
    showGalaxyUI({ restoreFocus });
    safeReplaceState({ memoryView: "galaxy" }, "#galaxy");
    state.currentRouteKey = "galaxy";
  }

  function requestCloseDetail() {
    if (state.view !== "detail") return;
    const historyState = window.history.state;
    const shouldGoBack =
      historyState && historyState.memoryView === "detail" && window.history.length > 1;

    if (shouldGoBack) {
      try {
        window.history.back();
        if (fallbackCloseTimer) window.clearTimeout(fallbackCloseTimer);
        fallbackCloseTimer = window.setTimeout(() => {
          if (state.view === "detail") closeDetailDirect({ restoreFocus: true });
          fallbackCloseTimer = 0;
        }, 700);
        return;
      } catch (error) {
        /* fall through */
      }
    }
    closeDetailDirect({ restoreFocus: true });
  }

  function goToDetail(index) {
    if (state.view !== "detail") return;
    if (index < 0 || index >= photos.length) return;
    openDetail(index, { updateHistory: true, focus: false, animate: true });
    const photo = photos[index];
    dom.liveRegion.textContent = photo.title
      ? `第 ${index + 1} 段回忆，${photo.title}`
      : `第 ${index + 1} 段回忆，共 ${photos.length} 段`;
  }

  function handleRouteChange() {
    if (state.transitioning) return;
    const route = readRoute();
    const nextKey = routeKey(route);
    if (nextKey === state.currentRouteKey) return;

    const cameFromDetail = state.view === "detail";

    if (route.view === "detail") {
      const index = getPhotoByHash(route.id);
      if (index < 0) {
        safeReplaceState({ memoryView: "galaxy" }, "#galaxy");
        showGalaxyUI({ restoreFocus: false });
        state.currentRouteKey = "galaxy";
        return;
      }
      if (state.view === "cover") {
        showGalaxyUI({ restoreFocus: false });
      }
      openDetail(index, { updateHistory: false, focus: true, animate: false });
      state.currentRouteKey = `detail:${photos[index].id}`;
      return;
    }

    if (route.view === "galaxy") {
      showGalaxyUI({ restoreFocus: cameFromDetail });
      state.currentRouteKey = "galaxy";
      return;
    }

    showCoverUI({ focusEnter: true });
    state.currentRouteKey = "cover";
  }

  function finishEnterTransition() {
    state.transitioning = false;
    dom.enterButton.disabled = false;
    document.body.classList.remove("is-warping");
    dom.warp.classList.remove("is-active");
    if (state.view === "galaxy") {
      dom.galaxyViewport.focus({ preventScroll: true });
      dom.liveRegion.textContent = photos.length
        ? `已进入回忆星云，共 ${photos.length} 段回忆。`
        : "已进入回忆星云，暂时还没有照片。";
    }
  }

  function enterGalaxy() {
    if (state.transitioning) return;
    state.transitioning = true;
    dom.enterButton.disabled = true;
    clearStageEase();

    if (reduceMotion) {
      showGalaxyUI({ restoreFocus: false });
      safePushState({ memoryView: "galaxy" }, "#galaxy");
      state.currentRouteKey = "galaxy";
      window.setTimeout(finishEnterTransition, 260);
      return;
    }

    document.body.classList.add("is-warping");
    dom.warp.classList.remove("is-active");
    void dom.warp.offsetWidth;
    dom.warp.classList.add("is-active");

    window.setTimeout(() => {
      showGalaxyUI({ restoreFocus: false });
    }, 620);

    window.setTimeout(() => {
      safePushState({ memoryView: "galaxy" }, "#galaxy");
      state.currentRouteKey = "galaxy";
    }, 980);

    window.setTimeout(finishEnterTransition, 1320);
  }

  /* ============================================================
     星光穿越粒子
     ============================================================ */
  function buildWarpStreaks() {
    if (!dom.warpStreaks) return;
    const fragment = document.createDocumentFragment();
    for (let i = 0; i < 44; i += 1) {
      const streak = document.createElement("span");
      streak.className = "warp__streak";
      streak.style.setProperty("--angle", `${(Math.random() * 360).toFixed(2)}deg`);
      streak.style.setProperty("--length", `${(18 + Math.random() * 33).toFixed(1)}vmax`);
      streak.style.setProperty("--thickness", `${(0.5 + Math.random() * 1.4).toFixed(2)}px`);
      streak.style.setProperty("--duration", `${(1.15 + Math.random() * 0.75).toFixed(2)}s`);
      streak.style.setProperty("--delay", `${(Math.random() * 0.22).toFixed(2)}s`);
      streak.style.setProperty("--opacity", (0.28 + Math.random() * 0.6).toFixed(2));
      fragment.appendChild(streak);
    }
    dom.warpStreaks.replaceChildren(fragment);
  }

  /* ============================================================
     背景星星
     ============================================================ */
  function mulberry32(seed) {
    let value = seed >>> 0;
    return function random() {
      value |= 0;
      value = (value + 0x6d2b79f5) | 0;
      let result = Math.imul(value ^ (value >>> 15), 1 | value);
      result = (result + Math.imul(result ^ (result >>> 7), 61 | result)) ^ result;
      return ((result ^ (result >>> 14)) >>> 0) / 4294967296;
    };
  }

  function resizeStarCanvas() {
    if (!dom.starCanvas || !starContext) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    dom.starCanvas.width = Math.max(1, Math.round(width * dpr));
    dom.starCanvas.height = Math.max(1, Math.round(height * dpr));
    dom.starCanvas.style.width = `${width}px`;
    dom.starCanvas.style.height = `${height}px`;
    starContext.setTransform(dpr, 0, 0, dpr, 0, 0);

    const areaCount = Math.round((width * height) / 10500);
    const count = clamp(areaCount, 54, 138);
    const random = mulberry32(94731 + Math.round(width * 3 + height));
    const palette = [
      "rgba(255, 247, 229, 0.9)",
      "rgba(226, 219, 255, 0.84)",
      "rgba(197, 211, 245, 0.76)",
      "rgba(255, 236, 198, 0.72)",
      "rgba(244, 239, 255, 0.9)",
    ];
    stars = [];
    for (let i = 0; i < count; i += 1) {
      stars.push({
        x: random() * width,
        y: random() * height,
        radius: 0.35 + random() * 1.05,
        baseAlpha: 0.22 + random() * 0.6,
        phase: random() * Math.PI * 2,
        speed: 0.00022 + random() * 0.00072,
        color: palette[Math.floor(random() * palette.length)],
        glint: random() > 0.88,
      });
    }
    paintStars(performance.now(), true);
  }

  function paintStars(now, forceStatic = false) {
    if (!starContext || !dom.starCanvas) return;
    const width = window.innerWidth;
    const height = window.innerHeight;
    starContext.clearRect(0, 0, width, height);
    starContext.globalCompositeOperation = "lighter";

    const staticMode = reduceMotion || forceStatic;

    for (const star of stars) {
      const twinkle = staticMode
        ? 0.8
        : 0.58 + 0.42 * Math.sin(now * star.speed + star.phase);
      const alpha = star.baseAlpha * twinkle;
      starContext.globalAlpha = alpha;
      starContext.fillStyle = star.color;
      starContext.beginPath();
      starContext.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      starContext.fill();

      if (star.glint) {
        starContext.globalAlpha = alpha * 0.42;
        starContext.strokeStyle = star.color;
        starContext.lineWidth = 0.6;
        const glow = star.radius * 3.2;
        starContext.beginPath();
        starContext.moveTo(star.x - glow, star.y);
        starContext.lineTo(star.x + glow, star.y);
        starContext.moveTo(star.x, star.y - glow);
        starContext.lineTo(star.x, star.y + glow);
        starContext.stroke();
      }
    }

    if (!staticMode) {
      drawShootingStar(now, width, height);
    }

    starContext.globalAlpha = 1;
    starContext.globalCompositeOperation = "source-over";
  }

  function drawShootingStar(now, width, height) {
    if (!shootingStar && now >= nextShootingAt) {
      const startX = width * (0.16 + Math.random() * 0.68);
      const startY = height * (0.08 + Math.random() * 0.3);
      const angle = (25 + Math.random() * 20) * (Math.PI / 180);
      shootingStar = {
        start: now,
        duration: 1300 + Math.random() * 650,
        x: startX,
        y: startY,
        angle,
        length: 90 + Math.random() * 95,
        travel: 120 + Math.random() * 110,
      };
    }

    if (!shootingStar) return;
    const progress = (now - shootingStar.start) / shootingStar.duration;
    if (progress >= 1) {
      shootingStar = null;
      nextShootingAt = now + 16000 + Math.random() * 19000;
      return;
    }

    const eased = 1 - Math.pow(1 - progress, 3);
    const headX = shootingStar.x + Math.cos(shootingStar.angle) * shootingStar.travel * eased;
    const headY = shootingStar.y + Math.sin(shootingStar.angle) * shootingStar.travel * eased;
    const tailX = headX - Math.cos(shootingStar.angle) * shootingStar.length;
    const tailY = headY - Math.sin(shootingStar.angle) * shootingStar.length;
    const opacity = Math.sin(progress * Math.PI) * 0.6;

    const gradient = starContext.createLinearGradient(tailX, tailY, headX, headY);
    gradient.addColorStop(0, "rgba(189, 173, 255, 0)");
    gradient.addColorStop(0.7, `rgba(220, 207, 255, ${opacity * 0.55})`);
    gradient.addColorStop(1, `rgba(255, 245, 221, ${opacity})`);

    starContext.globalAlpha = 1;
    starContext.strokeStyle = gradient;
    starContext.lineWidth = 1.2;
    starContext.lineCap = "round";
    starContext.beginPath();
    starContext.moveTo(tailX, tailY);
    starContext.lineTo(headX, headY);
    starContext.stroke();

    starContext.fillStyle = `rgba(255, 248, 228, ${opacity})`;
    starContext.beginPath();
    starContext.arc(headX, headY, 1.4, 0, Math.PI * 2);
    starContext.fill();
  }

  /* ============================================================
     动画循环
     ============================================================ */
  function tick(now) {
    if (!lastFrame || document.hidden) {
      lastFrame = now;
    } else {
      const delta = Math.min(80, now - lastFrame);
      lastFrame = now;

      if (
        state.view === "galaxy" &&
        !reduceMotion &&
        !state.interacting &&
        now >= state.pauseOrbitUntil
      ) {
        orbitAngle = (orbitAngle + delta * ORBIT_SPEED) % 360;
        layoutGalaxy();
      }
    }

    if (!document.hidden && !reduceMotion && now - lastStarPaint > 42) {
      paintStars(now);
      lastStarPaint = now;
    }

    window.requestAnimationFrame(tick);
  }

  /* ============================================================
     事件绑定
     ============================================================ */
  function bindEvents() {
    dom.enterButton.addEventListener("click", enterGalaxy);

    dom.zoomIn.addEventListener("click", () => {
      if (state.interacting) return;
      zoomBy(1.42, true);
    });

    dom.zoomOut.addEventListener("click", () => {
      if (state.interacting) return;
      zoomBy(1 / 1.42, true);
    });

    dom.zoomFit.addEventListener("click", () => {
      if (state.interacting) return;
      resetCamera(true);
    });

    dom.galaxyViewport.addEventListener(
      "wheel",
      (event) => {
        if (state.view !== "galaxy") return;
        event.preventDefault();
        clearStageEase();
        const delta = clamp(event.deltaY, -120, 120);
        const factor = Math.exp(-delta * 0.00135);
        zoomAtPoint(camera.scale * factor, event.clientX, event.clientY, false);
        state.pauseOrbitUntil = performance.now() + 700;
      },
      { passive: false }
    );

    dom.galaxyViewport.addEventListener("pointerdown", (event) => {
      if (state.view !== "galaxy") return;
      if (event.target.closest(".zoom-controls")) return;
      if (event.pointerType === "mouse" && event.button !== 0) return;

      clearStageEase();
      markInteraction();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      dom.galaxyViewport.classList.add("is-grabbing");

      if (pointers.size === 1) {
        dragOrigin = {
          x: event.clientX,
          y: event.clientY,
          panX: camera.panX,
          panY: camera.panY,
        };
        pinchOrigin = null;
        dragMoved = false;
      } else {
        beginPinchIfPossible();
        dragMoved = true;
      }
    });

    window.addEventListener(
      "pointermove",
      (event) => {
        if (!pointers.has(event.pointerId) || state.view !== "galaxy") return;
        pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

        if (pointers.size >= 2) {
          if (!pinchOrigin) beginPinchIfPossible();
          if (!pinchOrigin) return;
          const values = Array.from(pointers.values());
          const distance = Math.max(1, distBetweenPoints(values[0], values[1]));
          const mid = midpoint(values[0], values[1]);
          const ratio = distance / pinchOrigin.distance;
          if (Math.abs(ratio - 1) > 0.008) {
            pinchMoved = true;
            suppressClickUntil = performance.now() + 420;
          }

          const rect = dom.galaxyViewport.getBoundingClientRect();
          const nextScale = clamp(pinchOrigin.scale * ratio, camera.fit, camera.max);
          camera.scale = nextScale;
          camera.panX =
            mid.x - rect.left - rect.width / 2 - nextScale * (pinchOrigin.worldX - CENTER);
          camera.panY =
            mid.y - rect.top - rect.height / 2 - nextScale * (pinchOrigin.worldY - stageCenterY);
          clampPan();
          applyCamera();
          return;
        }

        if (dragOrigin) {
          const deltaX = event.clientX - dragOrigin.x;
          const deltaY = event.clientY - dragOrigin.y;
          if (Math.hypot(deltaX, deltaY) > 8) {
            dragMoved = true;
            suppressClickUntil = performance.now() + 260;
          }
          camera.panX = dragOrigin.panX + deltaX;
          camera.panY = dragOrigin.panY + deltaY;
          clampPan();
          applyCamera();
        }
      },
      { passive: true }
    );

    window.addEventListener("pointerup", endPointerInteraction);
    window.addEventListener("pointercancel", (event) => {
      detailSwipeStart = null;
      endPointerInteraction(event);
    });
    window.addEventListener("blur", () => {
      pointers.clear();
      state.interacting = false;
      dragOrigin = null;
      pinchOrigin = null;
      dom.galaxyViewport.classList.remove("is-grabbing");
    });

    dom.galaxyViewport.addEventListener(
      "click",
      (event) => {
        if (performance.now() < suppressClickUntil) {
          event.preventDefault();
          event.stopPropagation();
        }
      },
      true
    );

    dom.detailBack.addEventListener("click", requestCloseDetail);
    dom.prevMemory.addEventListener("click", () => goToDetail((state.detailIndex ?? 0) - 1));
    dom.nextMemory.addEventListener("click", () => goToDetail((state.detailIndex ?? 0) + 1));

    dom.detailFigure.addEventListener("pointerdown", (event) => {
      if (state.view !== "detail") return;
      if (event.pointerType === "mouse" && event.button !== 0) return;
      detailSwipeStart = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
      };
    });

    window.addEventListener("pointerup", (event) => {
      if (!detailSwipeStart || detailSwipeStart.pointerId !== event.pointerId) return;
      const start = detailSwipeStart;
      detailSwipeStart = null;
      if (state.view !== "detail") return;
      const deltaX = event.clientX - start.x;
      const deltaY = event.clientY - start.y;
      if (Math.abs(deltaX) < 58 || Math.abs(deltaX) < Math.abs(deltaY) * 1.35) return;
      if (deltaX < 0) {
        if (state.detailIndex < photos.length - 1) goToDetail(state.detailIndex + 1);
      } else if (state.detailIndex > 0) {
        goToDetail(state.detailIndex - 1);
      }
    });

    window.addEventListener("keydown", (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;

      if (event.key === "Escape" && state.view === "detail") {
        event.preventDefault();
        requestCloseDetail();
        return;
      }

      if (state.view === "detail") {
        if (event.key === "ArrowLeft") {
          event.preventDefault();
          goToDetail((state.detailIndex ?? 0) - 1);
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          goToDetail((state.detailIndex ?? 0) + 1);
        }
        return;
      }

      if (state.view === "galaxy") {
        if (event.key === "+" || event.key === "=") {
          event.preventDefault();
          zoomBy(1.42, true);
        } else if (event.key === "-" || event.key === "_") {
          event.preventDefault();
          zoomBy(1 / 1.42, true);
        } else if (event.key === "0") {
          event.preventDefault();
          resetCamera(true);
        }
      }
    });

    window.addEventListener("resize", handleResize);
    window.addEventListener("orientationchange", handleResize);
    window.addEventListener("popstate", handleRouteChange);
    window.addEventListener("hashchange", handleRouteChange);

    document.addEventListener("visibilitychange", () => {
      lastFrame = 0;
      if (!document.hidden) {
        paintStars(performance.now());
      }
    });

    if ("ResizeObserver" in window) {
      const observer = new ResizeObserver(() => {
        updateCameraMetrics();
      });
      observer.observe(dom.galaxyViewport);
    }
  }

  function handleResize() {
    if (starResizeFrame) return;
    starResizeFrame = window.requestAnimationFrame(() => {
      starResizeFrame = 0;
      resizeStarCanvas();
      updateCameraMetrics();
      if (state.view === "galaxy") layoutGalaxy();
    });
  }

  /* ============================================================
     初始化
     ============================================================ */
  function applySiteCopy() {
    if (site.title) {
      dom.coverTitle.textContent = site.title;
      if (dom.galaxyTitle) dom.galaxyTitle.textContent = site.title;
      document.title = site.title;
    }
    if (site.subtitle) dom.coverSubtitle.textContent = site.subtitle;
    if (site.enterLabel) dom.enterButtonLabel.textContent = site.enterLabel;

    if (site.kicker) {
      const kickerText = Array.from(dom.coverKicker.children).find(
        (child) => !child.classList.contains("cover__kicker-line")
      );
      if (kickerText) kickerText.textContent = site.kicker;
    }
  }

  function initRouting() {
    const route = readRoute();

    if (route.view === "detail") {
      const index = getPhotoByHash(route.id);
      if (index >= 0) {
        showGalaxyUI({ restoreFocus: false });
        showDetailUI(index, { focus: false });
        state.currentRouteKey = `detail:${photos[index].id}`;
        return;
      }
      showGalaxyUI({ restoreFocus: false });
      safeReplaceState({ memoryView: "galaxy" }, "#galaxy");
      state.currentRouteKey = "galaxy";
      return;
    }

    if (route.view === "galaxy") {
      showGalaxyUI({ restoreFocus: false });
      state.currentRouteKey = "galaxy";
      return;
    }

    showCoverUI();
    state.currentRouteKey = "cover";
  }

  function init() {
    applySiteCopy();
    photos = normalizePhotos();
    createSpiral();
    createDust();
    buildWarpStreaks();
    renderCards();
    bindEvents();
    resizeStarCanvas();
    updateCameraMetrics({ initial: true });
    initRouting();
    nextShootingAt = performance.now() + 14000 + Math.random() * 12000;
    paintStars(performance.now(), true);

    window.requestAnimationFrame(() => {
      dom.bootVeil.classList.add("is-hidden");
    });

    window.requestAnimationFrame(tick);
  }

  try {
    init();
  } catch (error) {
    console.error("回忆星云初始化失败：", error);
    if (dom.bootVeil) dom.bootVeil.classList.add("is-hidden");
  }
})();
