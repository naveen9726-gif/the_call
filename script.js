/* ==========================================================================
   THE CALL — Personalized Anniversary Surprise Website
   ==========================================================================
   HOW TO PERSONALIZE:
   Edit ONLY the `anniversaryData` object below. All names, dates, photos,
   captions, timeline milestones, letter text, and optional music update
   automatically across all six scenes.
   ========================================================================== */

const anniversaryData = {
  senderName: "Mia",
  receiverName: "Alex",

  // ISO date format: YYYY-MM-DD (used for Scene 1 display & Scene 4 live counter)
  anniversaryDate: "2023-12-25",

  // Scene 1 header subtitle
  subtitle: "Anniversary Surprise",

  // Scene 1 circular caller portrait (distinct from the 6 memory photos)
  profileImage:
    "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=600&q=80&auto=format&fit=crop",

  // Scene 1 playful decline copy
  declineMessage: "Wait... you're really going to ignore me today? \u{1F97A}",

  // Scene 2 prompt
  connectionQuestion: "Do you remember how our story started?",

  // Scene 3 — Six distinct memories (keep 6 unique URLs)
  memories: [
    {
      image: "https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?w=1000",
      caption: "The day our story began.",
      style: "bleed",
      alt: "Romantic couple sharing a warm embrace"
    },
    {
      image: "https://images.unsplash.com/photo-1522673607200-164d1b6ce486?w=1000",
      caption: "Our first picture together.",
      style: "polaroid-left",
      stamp: "Chapter II",
      alt: "Couple holding hands outdoors"
    },
    {
      image: "https://images.unsplash.com/photo-1519741497674-611481863552?w=1000",
      caption: "That unforgettable day.",
      style: "arch",
      alt: "Romantic outdoor celebration moment"
    },
    {
      image: "https://images.unsplash.com/photo-1529636798458-92182e662485?w=1000",
      caption: "My favourite smile.",
      style: "polaroid-right",
      stamp: "Always you",
      alt: "Couple laughing and enjoying a moment together"
    },
    {
      image: "https://images.unsplash.com/photo-1511988617509-a57c8a288659?w=1000",
      caption: "A thousand little memories.",
      style: "bleed",
      alt: "Warm celebratory evening memory"
    },
    {
      image: "https://images.unsplash.com/photo-1518199266791-5375a83190b7?w=1000",
      caption: "And my favourite person is still you.",
      style: "mat",
      alt: "Romantic couple close together in golden light"
    }
  ],

  // Scene 5 — Personal letter (line breaks are preserved automatically)
  finalLetter: `Dear Alex,

Sometimes I wonder how an ordinary day turned into the beginning of something so beautiful.

Every photograph holds a memory, every memory holds a smile, and every moment reminds me how lucky I am to have you.

I don't know what the future holds, but I know one thing: I want to create many more memories with you.

Happy Anniversary, my favourite person.

Forever yours,

Mia \u2665`,

  // Scene 6 — Final question & keepsake message
  surpriseQuestion: "Will you make another beautiful memory with me?",
  finalMessage: "Here's to our next chapter. Happy Anniversary!",

  // Optional background music URL (MP3/OGG/M4A).
  // Leave blank "" to use the built-in soft ambient chord soundscape (low volume, toggleable).
  musicUrl: ""
};

/* ==========================================================================
   CONSTANTS & STATE
   ========================================================================== */

const FALLBACK_AVATAR = "assets/fallback-avatar.svg";
const FALLBACK_MEMORY = "assets/fallback-memory.svg";
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const HAS_GSAP = () => typeof window.gsap !== "undefined" && !REDUCED_MOTION;

const state = {
  currentScene: 1,
  currentMemory: 0,
  isTransitioningMemory: false,
  callAccepted: false,
  callSeconds: 0,
  callTimerId: null,
  letterOpened: false,
  letterTypingDone: false,
  letterTypeTimer: null,
  surpriseAccepted: false,
  sceneTimers: [],
  audioEnabled: false,
  audioInitialized: false,
  synthTimer: null,
  audioCtx: null,
  masterGain: null,
  toastTimer: null
};

const el = {};

/* ==========================================================================
   INITIALIZATION
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
  cacheElements();
  hydrateContent();
  buildProgressBar();
  bindEvents();
  initCanvasFX();
  preloadMemoriesLater();
});

function cacheElements() {
  const ids = [
    "phoneShell", "appViewport", "fxCanvas", "audioToggle", "statusToast", "bgAudio",
    "scene1", "scene2", "scene3", "scene4", "scene5", "scene6",
    "callSubtitle", "callDate", "ringStage", "callerAvatar", "callerName", "callStatus",
    "callActions", "declineBtn", "acceptBtn", "declineSheet", "declineTitle", "recallBtn",
    "connectedCaller", "callTimer", "connectLine1", "connectLine2", "audioWave",
    "waveCaption", "startMemoriesBtn",
    "storyProgress", "memoryCounter", "memoryStage", "memoryCardSlot", "tapPrev", "tapNext",
    "memoryCaption", "prevMemoryBtn", "nextMemoryBtn", "nextMemoryLabel",
    "journeySince", "totalDaysNum", "yearsVal", "yearsLabel", "monthsVal", "monthsLabel",
    "daysVal", "daysLabel", "miniTimeline", "toLetterBtn",
    "letterHeader", "envelopeStage", "envelope", "sealInitial", "openLetterBtn",
    "letterPaperWrap", "letterDateLabel", "letterScroll", "letterBody", "letterSkipBtn",
    "toSurpriseBtn",
    "surpriseAsk", "surpriseLead", "surpriseQuestion", "surpriseCtaWrap", "yesMemoryBtn",
    "surpriseFinal", "finalMessage", "finalSignoff", "replayBtn"
  ];
  ids.forEach((id) => {
    el[id] = document.getElementById(id);
  });
}

/* ==========================================================================
   DATE UTILITIES (timezone-safe local parsing)
   ========================================================================== */

function parseLocalDate(iso) {
  const [y, m, d] = (iso || "2023-12-25").split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

function formatDayMonth(date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
}

function formatFullDate(date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function formatShortDate(date) {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function calculateDuration(startDate, endDate = new Date()) {
  const start = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
  const end = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

  if (end < start) {
    return { years: 0, months: 0, days: 0, totalDays: 0 };
  }

  const totalDays = Math.round((end - start) / 86400000);

  let years = end.getFullYear() - start.getFullYear();
  let months = end.getMonth() - start.getMonth();
  let days = end.getDate() - start.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthEnd = new Date(end.getFullYear(), end.getMonth(), 0);
    days += prevMonthEnd.getDate();
  }

  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { years, months, days, totalDays };
}

/* ==========================================================================
   HYDRATION FROM CENTRALIZED CONFIG
   ========================================================================== */

function hydrateContent() {
  const annivDate = parseLocalDate(anniversaryData.anniversaryDate);
  const dayMonth = formatDayMonth(annivDate);
  const fullDate = formatFullDate(annivDate);

  document.title = `The Call — ${anniversaryData.senderName} & ${anniversaryData.receiverName}`;

  // Scene 1
  el.callSubtitle.textContent = anniversaryData.subtitle;
  el.callDate.textContent = dayMonth;
  el.callerName.innerHTML = `${escapeHtml(anniversaryData.senderName)} <span class="soft-heart" aria-hidden="true">&hearts;</span>`;
  el.callerAvatar.alt = `${anniversaryData.senderName}'s portrait`;
  setSafeImage(el.callerAvatar, anniversaryData.profileImage, FALLBACK_AVATAR);
  el.declineTitle.textContent = anniversaryData.declineMessage;

  // Scene 2
  el.connectedCaller.textContent = anniversaryData.senderName;
  el.connectLine1.textContent = `Hey ${anniversaryData.receiverName}\u2026`;
  el.connectLine2.textContent = anniversaryData.connectionQuestion;

  // Scene 4
  el.journeySince.textContent = `Since ${fullDate}`;
  buildTimeline(annivDate);

  // Scene 5
  el.sealInitial.textContent = (anniversaryData.senderName || "A").charAt(0).toUpperCase();
  el.letterDateLabel.textContent = dayMonth;

  // Scene 6
  el.surpriseQuestion.innerHTML = `${escapeHtml(anniversaryData.surpriseQuestion)} <span class="soft-heart" aria-hidden="true">&hearts;</span>`;
  el.finalMessage.textContent = anniversaryData.finalMessage;
  el.finalSignoff.textContent = `With love, ${anniversaryData.senderName} \u00B7 ${dayMonth}`;

  // Optional custom audio URL
  if (anniversaryData.musicUrl && anniversaryData.musicUrl.trim() !== "") {
    el.bgAudio.src = anniversaryData.musicUrl.trim();
    el.bgAudio.volume = 0.28;
  }
}

function buildTimeline(annivDate) {
  const now = new Date();
  const firstAnniv = new Date(annivDate.getFullYear() + 1, annivDate.getMonth(), annivDate.getDate());
  const milestones = [
    { title: "Beginning", date: formatShortDate(annivDate) },
    {
      title: firstAnniv <= now ? "Year One" : "First Chapter",
      date: formatShortDate(firstAnniv <= now ? firstAnniv : new Date(annivDate.getTime() + (now - annivDate) / 2))
    },
    { title: "Today", date: formatShortDate(now) }
  ];

  el.miniTimeline.innerHTML = milestones
    .map(
      (m) => `
      <div class="tl-node">
        <span class="tl-dot" aria-hidden="true"></span>
        <span class="tl-title">${escapeHtml(m.title)}</span>
        <span class="tl-date">${escapeHtml(m.date)}</span>
      </div>`
    )
    .join("");
}

function buildProgressBar() {
  const total = anniversaryData.memories.length;
  el.storyProgress.style.gridTemplateColumns = `repeat(${total}, 1fr)`;
  el.storyProgress.innerHTML = anniversaryData.memories
    .map(
      (_, i) =>
        `<div class="progress-seg" data-index="${i}"><div class="progress-seg-fill"></div></div>`
    )
    .join("");
}

function setSafeImage(img, src, fallback) {
  img.onerror = () => {
    if (img.src.endsWith(fallback)) return;
    img.src = fallback;
    const wrap = img.closest(".memory-photo-wrap");
    if (wrap) wrap.classList.add("is-loaded");
  };
  img.src = src || fallback;
}

function preloadMemoriesLater() {
  // Prioritize first memory immediately, queue others gently
  if (anniversaryData.memories[0]) {
    const first = new Image();
    first.src = anniversaryData.memories[0].image;
  }
  const preloadRest = () => {
    anniversaryData.memories.slice(1).forEach((mem) => {
      const im = new Image();
      im.src = mem.image;
    });
  };
  if ("requestIdleCallback" in window) {
    requestIdleCallback(preloadRest, { timeout: 1800 });
  } else {
    setTimeout(preloadRest, 900);
  }
}

/* ==========================================================================
   EVENT BINDINGS
   ========================================================================== */

function bindEvents() {
  // Scene 1
  el.acceptBtn.addEventListener("click", handleAcceptCall);
  el.declineBtn.addEventListener("click", handleDeclineCall);
  el.recallBtn.addEventListener("click", handleRecall);

  // Audio toggle
  el.audioToggle.addEventListener("click", toggleAudio);

  // Scene 2
  el.startMemoriesBtn.addEventListener("click", () => {
    goToScene(3);
    renderMemory(0, "enter");
  });

  // Scene 3
  el.nextMemoryBtn.addEventListener("click", handleNextMemory);
  el.prevMemoryBtn.addEventListener("click", handlePrevMemory);
  el.tapNext.addEventListener("click", handleNextMemory);
  el.tapPrev.addEventListener("click", handlePrevMemory);
  bindMemoryGestures();

  // Scene 4
  el.toLetterBtn.addEventListener("click", () => goToScene(5));

  // Scene 5
  el.openLetterBtn.addEventListener("click", openEnvelope);
  el.envelope.addEventListener("click", openEnvelope);
  el.envelope.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openEnvelope();
    }
  });
  el.letterSkipBtn.addEventListener("click", completeLetterImmediately);
  el.toSurpriseBtn.addEventListener("click", () => goToScene(6));

  // Scene 6
  el.yesMemoryBtn.addEventListener("click", handleFinalYes);
  el.replayBtn.addEventListener("click", resetExperience);

  // Keyboard support for desktop testing & accessibility
  document.addEventListener("keydown", (e) => {
    if (state.currentScene === 3) {
      if (e.key === "ArrowRight") handleNextMemory();
      if (e.key === "ArrowLeft") handlePrevMemory();
    }
  });
}

/* ==========================================================================
   SCENE CONTROLLER
   ========================================================================== */

function clearSceneTimers() {
  state.sceneTimers.forEach((id) => clearTimeout(id));
  state.sceneTimers = [];
}

function schedule(fn, delay) {
  const id = setTimeout(fn, delay);
  state.sceneTimers.push(id);
  return id;
}

function goToScene(num) {
  if (state.currentScene === num) return;
  clearSceneTimers();

  const prevEl = el[`scene${state.currentScene}`];
  const nextEl = el[`scene${num}`];

  state.currentScene = num;
  el.phoneShell.setAttribute("data-scene", String(num));

  if (prevEl) prevEl.classList.remove("is-active");
  if (nextEl) nextEl.classList.add("is-active");

  if (HAS_GSAP() && nextEl) {
    gsap.fromTo(
      nextEl,
      { opacity: 0 },
      { opacity: 1, duration: 0.6, ease: "power2.out", clearProps: "opacity" }
    );
  }

  // Trigger scene-specific choreography
  if (num === 2) enterScene2();
  if (num === 4) enterScene4();
  if (num === 6) enterScene6();
}

function showToast(text, duration = 2200) {
  el.statusToast.textContent = text;
  el.statusToast.classList.add("is-visible");
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    el.statusToast.classList.remove("is-visible");
  }, duration);
}

/* ==========================================================================
   SCENE 1: INCOMING CALL LOGIC
   ========================================================================== */

function handleAcceptCall() {
  if (state.callAccepted) return;
  state.callAccepted = true;

  // Stop ringing ripple animation & show warm confirmation
  el.ringStage.classList.remove("is-ringing");
  el.ringStage.classList.add("is-accepted");
  el.callStatus.textContent = "Connected";
  el.callStatus.classList.add("is-connected");
  el.callActions.style.opacity = "0";
  el.callActions.style.transform = "translateY(14px)";
  el.callActions.style.pointerEvents = "none";

  showToast(`Connected with ${anniversaryData.senderName}`, 2100);
  startCallTimer();
  enableAudioAfterGesture();

  // Gentle chime feedback when accepting
  playConnectChime();

  schedule(() => {
    goToScene(2);
  }, 950);
}

function handleDeclineCall() {
  el.ringStage.classList.remove("is-ringing");
  el.declineSheet.classList.add("is-visible");
  el.declineSheet.setAttribute("aria-hidden", "false");
}

function handleRecall() {
  el.declineSheet.classList.remove("is-visible");
  el.declineSheet.setAttribute("aria-hidden", "true");
  el.ringStage.classList.add("is-ringing");
  showToast(`Incoming call from ${anniversaryData.senderName}\u2026`, 1800);
}

function startCallTimer() {
  stopCallTimer();
  state.callSeconds = 1;
  updateCallTimerText();
  state.callTimerId = setInterval(() => {
    state.callSeconds += 1;
    updateCallTimerText();
  }, 1000);
}

function stopCallTimer() {
  if (state.callTimerId) {
    clearInterval(state.callTimerId);
    state.callTimerId = null;
  }
}

function updateCallTimerText() {
  const m = String(Math.floor(state.callSeconds / 60)).padStart(2, "0");
  const s = String(state.callSeconds % 60).padStart(2, "0");
  el.callTimer.textContent = `${m}:${s}`;
}

/* ==========================================================================
   SCENE 2: CONNECTION REVEAL
   ========================================================================== */

function enterScene2() {
  el.connectLine1.classList.remove("is-shown");
  el.connectLine2.classList.remove("is-shown");
  el.audioWave.classList.remove("is-shown");
  el.waveCaption.classList.remove("is-shown");

  const footer = el.scene2.querySelector(".connect-footer");
  footer.classList.remove("is-shown");

  schedule(() => el.connectLine1.classList.add("is-shown"), 220);
  schedule(() => {
    el.audioWave.classList.add("is-shown");
    el.waveCaption.classList.add("is-shown");
  }, 750);
  schedule(() => el.connectLine2.classList.add("is-shown"), 1280);
  schedule(() => footer.classList.add("is-shown"), 2100);
}

/* ==========================================================================
   SCENE 3: OUR MEMORIES GALLERY
   ========================================================================== */

function renderMemory(index, direction = "next") {
  const memories = anniversaryData.memories;
  const total = memories.length;
  const safeIndex = Math.max(0, Math.min(total - 1, index));
  const mem = memories[safeIndex];
  state.currentMemory = safeIndex;

  // Update counter & progress segments
  el.memoryCounter.textContent = `${String(safeIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
  el.storyProgress.querySelectorAll(".progress-seg").forEach((seg, i) => {
    seg.classList.toggle("is-done", i < safeIndex);
    seg.classList.toggle("is-current", i === safeIndex);
  });

  // Navigation buttons
  el.prevMemoryBtn.disabled = safeIndex === 0;
  el.nextMemoryLabel.textContent = safeIndex === total - 1 ? "See our journey" : "Next Memory";

  // Build new card element
  const frame = document.createElement("figure");
  frame.className = `memory-frame style-${mem.style || "bleed"}`;

  const wrap = document.createElement("div");
  wrap.className = "memory-photo-wrap";

  const img = document.createElement("img");
  img.className = "memory-photo";
  img.alt = mem.alt || mem.caption;
  img.decoding = "async";
  img.loading = safeIndex === 0 ? "eager" : "lazy";
  img.onload = () => {
    wrap.classList.add("is-loaded");
    requestAnimationFrame(() => frame.classList.add("is-entering"));
  };
  setSafeImage(img, mem.image, FALLBACK_MEMORY);
  wrap.appendChild(img);
  frame.appendChild(wrap);

  if (mem.style === "polaroid-left" || mem.style === "polaroid-right") {
    const stamp = document.createElement("figcaption");
    stamp.className = "polaroid-stamp";
    stamp.innerHTML = `<span>${escapeHtml(mem.stamp || `Memory ${safeIndex + 1}`)}</span><span>${String(safeIndex + 1).padStart(2, "0")}/${String(total).padStart(2, "0")}</span>`;
    frame.appendChild(stamp);
  }

  // Smooth transition out of previous frame
  const existing = el.memoryCardSlot.firstElementChild;
  el.memoryCaption.classList.add("is-fading");

  const swapCard = () => {
    el.memoryCardSlot.innerHTML = "";
    el.memoryCardSlot.appendChild(frame);

    if (img.complete && img.naturalWidth > 0) {
      wrap.classList.add("is-loaded");
      requestAnimationFrame(() => frame.classList.add("is-entering"));
    }

    // Rotate base angle for Polaroid styles
    const baseRot = mem.style === "polaroid-left" ? -1.9 : mem.style === "polaroid-right" ? 1.7 : 0;

    if (HAS_GSAP()) {
      const fromX = direction === "prev" ? -42 : direction === "enter" ? 0 : 42;
      const fromScale = direction === "enter" ? 0.94 : 0.96;
      gsap.fromTo(
        frame,
        { opacity: 0, x: fromX, scale: fromScale, rotation: baseRot + (direction === "prev" ? -2 : 2) },
        {
          opacity: 1,
          x: 0,
          scale: 1,
          rotation: baseRot,
          duration: 0.62,
          ease: "power3.out",
          onComplete: () => {
            state.isTransitioningMemory = false;
          }
        }
      );
    } else {
      frame.style.opacity = "0";
      requestAnimationFrame(() => {
        frame.style.opacity = "1";
        state.isTransitioningMemory = false;
      });
    }

    setTimeout(() => {
      el.memoryCaption.textContent = mem.caption;
      el.memoryCaption.classList.remove("is-fading");
    }, 120);
  };

  if (existing && direction !== "enter") {
    state.isTransitioningMemory = true;
    if (HAS_GSAP()) {
      gsap.to(existing, {
        opacity: 0,
        x: direction === "prev" ? 36 : -36,
        scale: 0.94,
        duration: 0.28,
        ease: "power2.in",
        onComplete: swapCard
      });
    } else {
      existing.style.opacity = "0";
      setTimeout(swapCard, 220);
    }
  } else {
    swapCard();
  }
}

function handleNextMemory() {
  if (state.isTransitioningMemory) return;
  if (state.currentMemory < anniversaryData.memories.length - 1) {
    renderMemory(state.currentMemory + 1, "next");
  } else {
    goToScene(4);
  }
}

function handlePrevMemory() {
  if (state.isTransitioningMemory) return;
  if (state.currentMemory > 0) {
    renderMemory(state.currentMemory - 1, "prev");
  }
}

function bindMemoryGestures() {
  let startX = 0;
  let startY = 0;

  el.memoryStage.addEventListener(
    "touchstart",
    (e) => {
      if (!e.touches.length) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    },
    { passive: true }
  );

  el.memoryStage.addEventListener(
    "touchend",
    (e) => {
      if (!e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) handleNextMemory();
        else handlePrevMemory();
      }
    },
    { passive: true }
  );

  // Subtle parallax tilt for pointer/desktop preview
  if (!REDUCED_MOTION) {
    el.memoryStage.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const card = el.memoryCardSlot.firstElementChild;
      if (!card) return;
      const rect = el.memoryStage.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      const mem = anniversaryData.memories[state.currentMemory];
      const baseRot = mem?.style === "polaroid-left" ? -1.9 : mem?.style === "polaroid-right" ? 1.7 : 0;
      card.style.transform = `rotate(${baseRot}deg) rotateY(${nx * 5}deg) rotateX(${-ny * 4}deg)`;
    });

    el.memoryStage.addEventListener("pointerleave", () => {
      const card = el.memoryCardSlot.firstElementChild;
      if (!card) return;
      const mem = anniversaryData.memories[state.currentMemory];
      const baseRot = mem?.style === "polaroid-left" ? -1.9 : mem?.style === "polaroid-right" ? 1.7 : 0;
      card.style.transform = baseRot ? `rotate(${baseRot}deg)` : "";
    });
  }
}

/* ==========================================================================
   SCENE 4: OUR JOURNEY TOGETHER (Dynamic Counter)
   ========================================================================== */

function enterScene4() {
  const startDate = parseLocalDate(anniversaryData.anniversaryDate);
  const { years, months, days, totalDays } = calculateDuration(startDate, new Date());

  el.yearsLabel.textContent = years === 1 ? "Year" : "Years";
  el.monthsLabel.textContent = months === 1 ? "Month" : "Months";
  el.daysLabel.textContent = days === 1 ? "Day" : "Days";

  animateCounter(el.totalDaysNum, totalDays, 1450, true);
  animateCounter(el.yearsVal, years, 900, false);
  animateCounter(el.monthsVal, months, 1050, false);
  animateCounter(el.daysVal, days, 1150, false);
}

function animateCounter(node, target, duration, formatCommas) {
  if (REDUCED_MOTION) {
    node.textContent = formatCommas ? target.toLocaleString("en-US") : String(target);
    return;
  }

  const startTime = performance.now();
  const step = (now) => {
    const progress = Math.min(1, (now - startTime) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.round(target * eased);
    node.textContent = formatCommas ? value.toLocaleString("en-US") : String(value);
    if (progress < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ==========================================================================
   SCENE 5: THE FINAL LETTER (Envelope + Typewriter Reveal)
   ========================================================================== */

function openEnvelope() {
  if (state.letterOpened) return;
  state.letterOpened = true;

  el.envelope.classList.add("is-opening");
  el.openLetterBtn.style.opacity = "0";
  el.openLetterBtn.style.pointerEvents = "none";

  schedule(() => {
    el.envelopeStage.classList.add("is-dismissed");
    el.letterHeader.classList.add("is-compact");
    el.letterPaperWrap.classList.add("is-open");
    el.letterPaperWrap.setAttribute("aria-hidden", "false");
    startLetterTypewriter();
  }, 920);
}

function startLetterTypewriter() {
  clearInterval(state.letterTypeTimer);
  const fullText = anniversaryData.finalLetter.trim();
  state.letterTypingDone = false;

  if (REDUCED_MOTION) {
    completeLetterImmediately();
    return;
  }

  el.letterSkipBtn.classList.remove("is-hidden");
  el.letterBody.innerHTML = `<span class="typed-text"></span><span class="caret" aria-hidden="true"></span>`;
  const textSpan = el.letterBody.querySelector(".typed-text");

  let cursor = 0;
  state.letterTypeTimer = setInterval(() => {
    cursor += 2;
    textSpan.textContent = fullText.slice(0, cursor);
    // Keep scroll gently following the bottom while reading
    el.letterScroll.scrollTop = el.letterScroll.scrollHeight;

    if (cursor >= fullText.length) {
      completeLetterImmediately();
    }
  }, 34);
}

function completeLetterImmediately() {
  if (state.letterTypingDone) return;
  state.letterTypingDone = true;
  clearInterval(state.letterTypeTimer);
  el.letterBody.textContent = anniversaryData.finalLetter.trim();
  el.letterSkipBtn.classList.add("is-hidden");
  el.toSurpriseBtn.classList.remove("is-hidden");
}

/* ==========================================================================
   SCENE 6: THE FINAL SURPRISE
   ========================================================================== */

function enterScene6() {
  el.surpriseLead.classList.remove("is-shown");
  el.surpriseQuestion.classList.remove("is-shown");
  el.surpriseCtaWrap.classList.remove("is-shown");

  schedule(() => el.surpriseLead.classList.add("is-shown"), 250);
  schedule(() => el.surpriseQuestion.classList.add("is-shown"), 1150);
  schedule(() => el.surpriseCtaWrap.classList.add("is-shown"), 1850);
}

function handleFinalYes() {
  if (state.surpriseAccepted) return;
  state.surpriseAccepted = true;

  triggerHeartCelebration();
  playCelebrationChord();

  el.surpriseAsk.classList.add("is-dismissed");
  schedule(() => {
    el.surpriseFinal.classList.add("is-visible");
    el.surpriseFinal.setAttribute("aria-hidden", "false");
  }, 260);
}

/* ==========================================================================
   FULL EXPERIENCE REPLAY RESET
   ========================================================================== */

function resetExperience() {
  clearSceneTimers();
  clearInterval(state.letterTypeTimer);
  stopCallTimer();
  stopCelebration();

  state.callAccepted = false;
  state.callSeconds = 0;
  state.currentMemory = 0;
  state.isTransitioningMemory = false;
  state.letterOpened = false;
  state.letterTypingDone = false;
  state.surpriseAccepted = false;

  // Reset Scene 1
  el.ringStage.classList.remove("is-accepted");
  el.ringStage.classList.add("is-ringing");
  el.callStatus.textContent = "Incoming call\u2026";
  el.callStatus.classList.remove("is-connected");
  el.callActions.style.opacity = "";
  el.callActions.style.transform = "";
  el.callActions.style.pointerEvents = "";
  el.declineSheet.classList.remove("is-visible");
  el.declineSheet.setAttribute("aria-hidden", "true");

  // Reset Scene 3
  el.memoryCardSlot.innerHTML = "";
  el.memoryCaption.textContent = "";

  // Reset Scene 5
  el.envelope.classList.remove("is-opening");
  el.openLetterBtn.style.opacity = "";
  el.openLetterBtn.style.pointerEvents = "";
  el.envelopeStage.classList.remove("is-dismissed");
  el.letterHeader.classList.remove("is-compact");
  el.letterPaperWrap.classList.remove("is-open");
  el.letterPaperWrap.setAttribute("aria-hidden", "true");
  el.letterBody.textContent = "";
  el.letterSkipBtn.classList.add("is-hidden");
  el.toSurpriseBtn.classList.add("is-hidden");
  el.letterScroll.scrollTop = 0;

  // Reset Scene 6
  el.surpriseAsk.classList.remove("is-dismissed");
  el.surpriseFinal.classList.remove("is-visible");
  el.surpriseFinal.setAttribute("aria-hidden", "true");

  goToScene(1);
}

/* ==========================================================================
   OPTIONAL BACKGROUND AUDIO (Custom URL or Built-in Soft Ambient Pad)
   ========================================================================== */

function enableAudioAfterGesture() {
  el.audioToggle.classList.remove("is-hidden");
  state.audioEnabled = true;
  el.audioToggle.classList.remove("is-muted");
  el.audioToggle.setAttribute("aria-pressed", "true");

  if (anniversaryData.musicUrl && anniversaryData.musicUrl.trim() !== "") {
    el.bgAudio.volume = 0.25;
    el.bgAudio.play().catch(() => {
      // Browser blocked playback; user can tap audio toggle manually
      state.audioEnabled = false;
      el.audioToggle.classList.add("is-muted");
      el.audioToggle.setAttribute("aria-pressed", "false");
    });
  } else {
    startAmbientPad();
  }
}

function toggleAudio() {
  state.audioEnabled = !state.audioEnabled;
  el.audioToggle.classList.toggle("is-muted", !state.audioEnabled);
  el.audioToggle.setAttribute("aria-pressed", String(state.audioEnabled));

  if (anniversaryData.musicUrl && anniversaryData.musicUrl.trim() !== "") {
    if (state.audioEnabled) {
      el.bgAudio.play().catch(() => {});
    } else {
      el.bgAudio.pause();
    }
  } else if (state.audioCtx && state.masterGain) {
    const now = state.audioCtx.currentTime;
    state.masterGain.gain.cancelScheduledValues(now);
    state.masterGain.gain.linearRampToValueAtTime(state.audioEnabled ? 0.045 : 0.0001, now + 0.35);
    if (state.audioEnabled && state.audioCtx.state === "suspended") {
      state.audioCtx.resume().catch(() => {});
    }
  } else if (state.audioEnabled) {
    startAmbientPad();
  }
}

function ensureAudioContext() {
  if (!state.audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    state.audioCtx = new AudioContextClass();
    state.masterGain = state.audioCtx.createGain();
    state.masterGain.gain.value = 0.045;
    state.masterGain.connect(state.audioCtx.destination);
  }
  if (state.audioCtx.state === "suspended") {
    state.audioCtx.resume().catch(() => {});
  }
  return state.audioCtx;
}

function playSoftNote(freq, startTime, duration, volume = 0.25) {
  if (!state.audioCtx || !state.masterGain) return;
  const osc = state.audioCtx.createOscillator();
  const gain = state.audioCtx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(volume, startTime + 0.55);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(state.masterGain);
  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

function startAmbientPad() {
  if (state.synthTimer) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;

  // Warm romantic major-7 chord progression (Fmaj7 - Dm7 - Bbmaj7 - Csus4)
  const chords = [
    [174.61, 220.0, 261.63, 329.63],
    [146.83, 220.0, 261.63, 349.23],
    [116.54, 174.61, 220.0, 293.66],
    [130.81, 174.61, 261.63, 293.66]
  ];
  let idx = 0;

  const triggerChord = () => {
    if (!state.audioCtx || !state.audioEnabled) return;
    const now = state.audioCtx.currentTime;
    chords[idx].forEach((freq, n) => {
      playSoftNote(freq, now + n * 0.14, 4.4, n === 0 ? 0.28 : 0.18);
    });
    idx = (idx + 1) % chords.length;
  };

  triggerChord();
  state.synthTimer = setInterval(triggerChord, 4200);
}

function playConnectChime() {
  if (!state.audioEnabled) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playSoftNote(523.25, now, 0.7, 0.22);
  playSoftNote(659.25, now + 0.13, 0.9, 0.22);
}

function playCelebrationChord() {
  if (!state.audioEnabled) return;
  const ctx = ensureAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  [349.23, 440.0, 523.25, 659.25, 783.99].forEach((f, i) => {
    playSoftNote(f, now + i * 0.1, 2.8, 0.2);
  });
}

/* ==========================================================================
   CINEMATIC CANVAS PARTICLES & CELEBRATION HEARTS
   ========================================================================== */

let fxCtx;
let fxWidth = 0;
let fxHeight = 0;
let dustParticles = [];
let heartParticles = [];
let celebrationActive = false;

function initCanvasFX() {
  const canvas = el.fxCanvas;
  if (!canvas || REDUCED_MOTION) return;
  fxCtx = canvas.getContext("2d");

  const resize = () => {
    const rect = el.appViewport.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxWidth = rect.width;
    fxHeight = rect.height;
    canvas.width = Math.max(1, Math.floor(fxWidth * dpr));
    canvas.height = Math.max(1, Math.floor(fxHeight * dpr));
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  resize();
  window.addEventListener("resize", resize);

  dustParticles = Array.from({ length: 26 }, () => ({
    x: Math.random() * fxWidth,
    y: Math.random() * fxHeight,
    r: 0.9 + Math.random() * 2.1,
    vy: 0.14 + Math.random() * 0.28,
    vx: (Math.random() - 0.5) * 0.16,
    alpha: 0.12 + Math.random() * 0.28
  }));

  const loop = () => {
    fxCtx.clearRect(0, 0, fxWidth, fxHeight);

    // Keep subtle dust off the bright cream letter scene
    const showDust = state.currentScene !== 5;
    if (showDust) {
      for (const p of dustParticles) {
        p.y -= p.vy;
        p.x += p.vx;
        if (p.y < -8) {
          p.y = fxHeight + 8;
          p.x = Math.random() * fxWidth;
        }
        if (p.x < -8) p.x = fxWidth + 8;
        if (p.x > fxWidth + 8) p.x = -8;

        fxCtx.beginPath();
        fxCtx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        fxCtx.fillStyle = `rgba(243, 198, 207, ${p.alpha})`;
        fxCtx.fill();
      }
    }

    // Elegant floating hearts during Scene 6 celebration
    for (let i = heartParticles.length - 1; i >= 0; i -= 1) {
      const h = heartParticles[i];
      h.y -= h.vy;
      h.x += Math.sin(h.y * 0.025 + h.phase) * h.sway;
      h.alpha -= h.decay;
      if (h.alpha <= 0 || h.y < -40) {
        heartParticles.splice(i, 1);
        continue;
      }
      drawHeart(fxCtx, h.x, h.y, h.size, h.color, h.alpha, h.rot);
    }

    if (celebrationActive && heartParticles.length < 34 && Math.random() < 0.28) {
      spawnHeart(fxWidth * (0.15 + Math.random() * 0.7), fxHeight + 16);
    }

    requestAnimationFrame(loop);
  };

  requestAnimationFrame(loop);
}

function triggerHeartCelebration() {
  if (REDUCED_MOTION) return;
  celebrationActive = true;
  for (let i = 0; i < 24; i += 1) {
    spawnHeart(
      fxWidth * (0.2 + Math.random() * 0.6),
      fxHeight * (0.45 + Math.random() * 0.55),
      true
    );
  }
}

function stopCelebration() {
  celebrationActive = false;
  heartParticles = [];
}

function spawnHeart(x, y, burst = false) {
  const palette = ["#f3c6cf", "#faf3ec", "#e29fad", "#c8b3d4", "#f8dbe0"];
  heartParticles.push({
    x,
    y,
    size: 6 + Math.random() * 11,
    vy: burst ? 1.4 + Math.random() * 1.9 : 0.8 + Math.random() * 1.2,
    sway: 0.4 + Math.random() * 0.9,
    phase: Math.random() * Math.PI * 2,
    rot: (Math.random() - 0.5) * 0.5,
    alpha: 0.55 + Math.random() * 0.35,
    decay: burst ? 0.0042 + Math.random() * 0.003 : 0.0022 + Math.random() * 0.002,
    color: palette[Math.floor(Math.random() * palette.length)]
  });
}

function drawHeart(ctx, x, y, size, color, alpha, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  const s = size * 0.5;
  ctx.moveTo(0, s * 0.85);
  ctx.bezierCurveTo(-s * 1.4, -s * 0.2, -s * 0.85, -s * 1.25, 0, -s * 0.38);
  ctx.bezierCurveTo(s * 0.85, -s * 1.25, s * 1.4, -s * 0.2, 0, s * 0.85);
  ctx.fill();
  ctx.restore();
}

/* ==========================================================================
   SMALL UTILS
   ========================================================================== */

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
