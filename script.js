(function () {
  const cfg = window.DEDICATION_CONFIG;
  if (!cfg) return;

  // DOM Elements
  const coverGate = document.getElementById("coverGate");
  const openGiftBtn = document.getElementById("openGiftBtn");
  const mainContent = document.getElementById("mainContent");
  const musicToggle = document.getElementById("musicToggle");
  const musicLabel = document.getElementById("musicLabel");

  // Populate Cover & Hero
  document.getElementById("coverBadge").textContent = cfg.cover.badge;
  document.getElementById("coverTitle").textContent = cfg.herName
    ? `${cfg.cover.titlePrefix} يا ${cfg.herName}`
    : cfg.cover.titlePrefix;
  document.getElementById("coverSubtitle").textContent = cfg.cover.subtitle;
  document.getElementById("coverBtnText").textContent = cfg.cover.buttonText;

  document.getElementById("heroEyebrow").textContent = cfg.hero.eyebrow;
  document.getElementById("heroTitleMain").textContent = cfg.hero.title;
  document.getElementById("heroTitleAccent").textContent = cfg.hero.titleAccent;
  document.getElementById("heroLead").textContent = cfg.hero.lead;
  document.getElementById("heroFeaturedImg").src = cfg.hero.featuredPhoto;
  document.getElementById("heroFeaturedCaption").textContent = cfg.hero.featuredCaption;

  const recipientEl = document.getElementById("heroRecipient");
  if (cfg.herName) {
    recipientEl.textContent = `إلى ${cfg.herName}…`;
  } else {
    recipientEl.classList.add("hidden");
  }

  musicLabel.textContent = cfg.musicTitle || "لحن ديسمبر";

  // Date Widget (Live Counter if specialDate provided, otherwise December badge)
  const dateWidget = document.getElementById("dateWidget");
  function renderDateWidget() {
    if (!cfg.specialDate) {
      dateWidget.innerHTML = `<div class="date-pill">❄️ <span>١ ديسمبر — بداية فصل جديد من حبنا</span></div>`;
      return;
    }
    const start = new Date(cfg.specialDate + "T00:00:00");
    if (Number.isNaN(start.getTime())) {
      dateWidget.innerHTML = `<div class="date-pill">❄️ <span>١ ديسمبر</span></div>`;
      return;
    }

    const updateCounter = () => {
      const now = new Date();
      const diffMs = Math.max(0, now - start);
      const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diffMs / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diffMs / (1000 * 60)) % 60);
      const seconds = Math.floor((diffMs / 1000) % 60);

      dateWidget.innerHTML = `
        <div class="counter-grid">
          <div class="counter-label">❤️ ${cfg.specialDateLabel || "معاً منذ"}</div>
          <div class="counter-unit"><strong>${totalDays}</strong><span>يوم</span></div>
          <div class="counter-unit"><strong>${hours}</strong><span>ساعة</span></div>
          <div class="counter-unit"><strong>${minutes}</strong><span>دقيقة</span></div>
          <div class="counter-unit"><strong>${seconds}</strong><span>ثانية</span></div>
        </div>
      `;
    };
    updateCounter();
    setInterval(updateCounter, 1000);
  }
  renderDateWidget();

  // Gentle Music System (MP3 if configured, otherwise soft synthesized Web Audio winter piano loop)
  let isPlaying = false;
  let audioEl = null;
  let audioCtx = null;
  let masterBus = null;
  let synthTimer = null;

  // Romantic winter chord progression: Cmaj7 -> Am7 -> Fmaj7 -> G6
  const PROGRESSION = [
    { bass: 130.81, notes: [261.63, 329.63, 392.0, 493.88, 392.0, 329.63] },
    { bass: 110.0,  notes: [220.0, 261.63, 329.63, 392.0, 329.63, 261.63] },
    { bass: 87.31,  notes: [174.61, 220.0, 261.63, 329.63, 261.63, 220.0] },
    { bass: 98.0,   notes: [196.0, 246.94, 293.66, 392.0, 329.63, 246.94] }
  ];
  let stepIndex = 0;

  function ensureAudioGraph() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return false;
    if (!audioCtx) {
      audioCtx = new AudioContextClass();

      masterBus = audioCtx.createGain();
      masterBus.gain.value = 0.85;

      // Warm low-pass filter for a felt-piano tone
      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 1050;
      filter.Q.value = 0.7;

      // Dreamy subtle echo
      const delay = audioCtx.createDelay(1.0);
      delay.delayTime.value = 0.36;
      const feedback = audioCtx.createGain();
      feedback.gain.value = 0.28;
      const wetGain = audioCtx.createGain();
      wetGain.gain.value = 0.35;

      filter.connect(masterBus);
      filter.connect(delay);
      delay.connect(feedback);
      feedback.connect(delay);
      delay.connect(wetGain);
      wetGain.connect(masterBus);

      masterBus.connect(audioCtx.destination);
      audioCtx._inputFilter = filter;
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    masterBus.gain.setTargetAtTime(0.85, audioCtx.currentTime, 0.15);
    return true;
  }

  function playWarmVoice(freq, duration, peakGain, wave = "sine") {
    if (!audioCtx || !audioCtx._inputFilter) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.09);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx._inputFilter);

    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function playStep() {
    const bar = PROGRESSION[Math.floor(stepIndex / 6) % PROGRESSION.length];
    const posInBar = stepIndex % 6;
    if (posInBar === 0) {
      // Soft warm bass pad sustaining across the bar
      playWarmVoice(bar.bass, 4.4, 0.05, "triangle");
      playWarmVoice(bar.bass * 1.5, 4.2, 0.025, "sine");
    }
    const melodyFreq = bar.notes[posInBar];
    playWarmVoice(melodyFreq, 2.4, 0.055, "sine");
    playWarmVoice(melodyFreq * 2, 1.4, 0.012, "sine");
    stepIndex++;
  }

  function startMusic() {
    if (isPlaying) return;
    if (cfg.musicFile) {
      if (!audioEl) {
        audioEl = new Audio(cfg.musicFile);
        audioEl.loop = true;
      }
      audioEl.play().catch(() => {});
    } else if (ensureAudioGraph()) {
      playStep();
      synthTimer = setInterval(playStep, 720);
    }
    isPlaying = true;
    musicToggle.classList.add("playing");
  }

  function stopMusic() {
    if (!isPlaying) return;
    if (audioEl) audioEl.pause();
    if (synthTimer) {
      clearInterval(synthTimer);
      synthTimer = null;
    }
    if (audioCtx && masterBus) {
      masterBus.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.12);
    }
    isPlaying = false;
    musicToggle.classList.remove("playing");
  }

  musicToggle.addEventListener("click", () => {
    if (isPlaying) stopMusic();
    else startMusic();
  });

  // Unlock Cover Gate
  openGiftBtn.addEventListener("click", () => {
    coverGate.classList.add("opening");
    mainContent.classList.remove("hidden");
    musicToggle.classList.remove("hidden");
    const heroSection = document.querySelector(".hero-section");
    if (heroSection) heroSection.classList.add("visible");
    startMusic();
    burstHearts(14);
    setTimeout(() => {
      coverGate.classList.add("hidden");
      revealVisibleSections();
    }, 680);
  });

  // Story Carousel ("حكايتنا في ديسمبر")
  let storyIdx = 0;
  const storyCard = document.getElementById("storyCard");
  const storyBgImg = document.getElementById("storyBgImg");
  const storyNumber = document.getElementById("storyNumber");
  const storyTag = document.getElementById("storyTag");
  const storyQuote = document.getElementById("storyQuote");
  const storyNote = document.getElementById("storyNote");
  const storyDots = document.getElementById("storyDots");

  function renderStoryDots() {
    storyDots.innerHTML = cfg.storyCards
      .map(
        (_, i) =>
          `<button class="story-dot ${i === storyIdx ? "active" : ""}" type="button" aria-label="بطاقة ${i + 1}" data-idx="${i}"></button>`
      )
      .join("");
    storyDots.querySelectorAll(".story-dot").forEach((dot) => {
      dot.addEventListener("click", () => {
        storyIdx = Number(dot.dataset.idx);
        renderStoryCard();
      });
    });
  }

  function renderStoryCard() {
    const item = cfg.storyCards[storyIdx];
    storyBgImg.style.opacity = "0.4";
    setTimeout(() => {
      storyBgImg.src = item.photo;
      storyBgImg.style.opacity = "1";
    }, 140);
    storyNumber.textContent = item.number;
    storyTag.textContent = item.tag;
    storyQuote.textContent = `«${item.quote}»`;
    storyNote.textContent = `♥ ${item.note}`;
    renderStoryDots();
  }

  function nextStory() {
    storyIdx = (storyIdx + 1) % cfg.storyCards.length;
    renderStoryCard();
  }

  function prevStory() {
    storyIdx = (storyIdx - 1 + cfg.storyCards.length) % cfg.storyCards.length;
    renderStoryCard();
  }

  document.getElementById("nextStoryBtn").addEventListener("click", nextStory);
  document.getElementById("prevStoryBtn").addEventListener("click", prevStory);

  // Touch swipe on story card without double-firing click
  let touchStartX = 0;
  let justSwiped = false;
  storyCard.addEventListener("touchstart", (e) => {
    touchStartX = e.changedTouches[0].screenX;
  }, { passive: true });
  storyCard.addEventListener("touchend", (e) => {
    const diff = e.changedTouches[0].screenX - touchStartX;
    if (Math.abs(diff) > 40) {
      justSwiped = true;
      if (diff > 0) nextStory();
      else prevStory();
      setTimeout(() => { justSwiped = false; }, 320);
    }
  }, { passive: true });
  storyCard.addEventListener("click", () => {
    if (!justSwiped) nextStory();
  });

  renderStoryCard();

  // Render 12 Memories Gallery
  const memoriesGrid = document.getElementById("memoriesGrid");
  memoriesGrid.innerHTML = cfg.memories
    .map(
      (m, index) => `
      <article class="memory-card ${m.wide ? "is-wide" : ""}" data-index="${index}" tabindex="0" role="button" aria-label="عرض صورة ${m.title}">
        <div class="memory-media">
          <img src="${m.src}" alt="${m.title}" loading="lazy" />
          <span class="memory-chip">${m.tag}</span>
        </div>
        <div class="memory-body">
          <h3 class="memory-title">${m.title}</h3>
          <p class="memory-caption">${m.caption}</p>
        </div>
      </article>
    `
    )
    .join("");

  // Lightbox Logic
  let currentPhotoIdx = 0;
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxTag = document.getElementById("lightboxTag");
  const lightboxTitle = document.getElementById("lightboxTitle");
  const lightboxCaption = document.getElementById("lightboxCaption");

  function openLightbox(idx) {
    currentPhotoIdx = idx;
    const item = cfg.memories[currentPhotoIdx];
    lightboxImg.src = item.src;
    lightboxImg.alt = item.title;
    lightboxTag.textContent = item.tag;
    lightboxTitle.textContent = item.title;
    lightboxCaption.textContent = item.caption;
    lightbox.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  function closeLightbox() {
    lightbox.classList.add("hidden");
    document.body.style.overflow = "";
  }

  memoriesGrid.querySelectorAll(".memory-card").forEach((card) => {
    card.addEventListener("click", () => openLightbox(Number(card.dataset.index)));
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(Number(card.dataset.index));
      }
    });
  });

  document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
  document.getElementById("lightboxPrev").addEventListener("click", () => {
    openLightbox((currentPhotoIdx - 1 + cfg.memories.length) % cfg.memories.length);
  });
  document.getElementById("lightboxNext").addEventListener("click", () => {
    openLightbox((currentPhotoIdx + 1) % cfg.memories.length);
  });
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("hidden")) {
      if (e.key === "Escape") closeLightbox();
      if (e.key === "ArrowLeft") openLightbox((currentPhotoIdx + 1) % cfg.memories.length);
      if (e.key === "ArrowRight") openLightbox((currentPhotoIdx - 1 + cfg.memories.length) % cfg.memories.length);
    }
  });

  // Render Flip Cards
  const reasonsGrid = document.getElementById("reasonsGrid");
  reasonsGrid.innerHTML = cfg.loveReasons
    .map(
      (r) => `
      <div class="flip-card" tabindex="0" role="button" aria-pressed="false">
        <div class="flip-inner">
          <div class="flip-face flip-front">
            <span class="flip-icon">${r.icon}</span>
            <h3>${r.front}</h3>
            <span class="flip-tap">اضغطي للفتح</span>
          </div>
          <div class="flip-face flip-back">
            <p>${r.back}</p>
          </div>
        </div>
      </div>
    `
    )
    .join("");

  reasonsGrid.querySelectorAll(".flip-card").forEach((card) => {
    const toggleFlip = () => {
      const flipped = card.classList.toggle("flipped");
      card.setAttribute("aria-pressed", String(flipped));
    };
    card.addEventListener("click", toggleFlip);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleFlip();
      }
    });
  });

  // Render Letter
  document.getElementById("letterTitle").textContent = cfg.letter.title;
  document.getElementById("letterBody").innerHTML = cfg.letter.paragraphs
    .map((p) => `<p>${p}</p>`)
    .join("");
  document.getElementById("letterSignature").textContent = cfg.hisName
    ? `${cfg.letter.signature} — ${cfg.hisName}`
    : cfg.letter.signature;

  // Finale Surprise
  const surpriseModal = document.getElementById("surpriseModal");
  document.getElementById("finaleBtnText").textContent = cfg.finale.buttonText;
  document.getElementById("surpriseTitle").textContent = cfg.finale.modalTitle;
  document.getElementById("surpriseMessage").textContent = cfg.finale.modalMessage;

  function burstHearts(count = 20) {
    const symbols = ["❤️", "💖", "✨", "❄️", "🤍"];
    for (let i = 0; i < count; i++) {
      const el = document.createElement("span");
      el.className = "floating-heart";
      el.textContent = symbols[Math.floor(Math.random() * symbols.length)];
      el.style.left = Math.random() * 94 + 3 + "vw";
      el.style.fontSize = 18 + Math.random() * 18 + "px";
      el.style.animationDelay = Math.random() * 0.6 + "s";
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 3800);
    }
  }

  document.getElementById("finaleBtn").addEventListener("click", () => {
    surpriseModal.classList.remove("hidden");
    burstHearts(28);
  });

  function closeSurprise() {
    surpriseModal.classList.add("hidden");
  }
  document.getElementById("surpriseClose").addEventListener("click", closeSurprise);
  document.getElementById("surpriseOk").addEventListener("click", () => {
    burstHearts(18);
    closeSurprise();
  });
  surpriseModal.addEventListener("click", (e) => {
    if (e.target === surpriseModal) closeSurprise();
  });

  // Scroll Reveal Observer
  const revealEls = document.querySelectorAll(".section-reveal");
  function revealVisibleSections() {
    if (!("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0, rootMargin: "0px 0px -20px 0px" }
    );
    revealEls.forEach((el) => observer.observe(el));
  }

  // Snow & Stardust Canvas Animation
  const canvas = document.getElementById("snowCanvas");
  const ctx = canvas.getContext("2d");
  let particles = [];

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  function initParticles() {
    const count = Math.min(75, Math.floor(window.innerWidth / 18));
    particles = Array.from({ length: count }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.4 + 0.8,
      vx: (Math.random() - 0.5) * 0.45,
      vy: Math.random() * 0.8 + 0.35,
      alpha: Math.random() * 0.55 + 0.2,
      gold: Math.random() > 0.72
    }));
  }
  initParticles();

  function drawSnow() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of particles) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.gold
        ? `rgba(240, 207, 160, ${p.alpha})`
        : `rgba(255, 255, 255, ${p.alpha})`;
      ctx.fill();

      p.x += p.vx;
      p.y += p.vy;

      if (p.y > canvas.height + 5) {
        p.y = -5;
        p.x = Math.random() * canvas.width;
      }
      if (p.x > canvas.width + 5) p.x = -5;
      if (p.x < -5) p.x = canvas.width + 5;
    }
    requestAnimationFrame(drawSnow);
  }
  drawSnow();
})();
