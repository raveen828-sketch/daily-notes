/* ==========================================================================
   App Logic — Open When Envelopes (Multi-Note Mood Decks)
   ========================================================================== */

(function () {
  const STORAGE_FAVS = "openWhen_favoriteIds_v2";
  const STORAGE_HUGS = "openWhen_hugCount_v1";
  const STORAGE_PROGRESS = "openWhen_deckIndex_v2";

  // State
  let activeCategory = "All";
  let showFavoritesOnly = false;
  let currentEnvelopeId = null;
  let currentNoteIndex = 0;

  let favoriteIds = loadSet(STORAGE_FAVS);
  let deckProgress = loadObject(STORAGE_PROGRESS); // { [envelopeId]: nextIndex }
  let hugCount = parseInt(localStorage.getItem(STORAGE_HUGS) || "0", 10);

  // Elements
  const el = {
    eyebrow: document.getElementById("hero-eyebrow"),
    title: document.getElementById("hero-title"),
    subtitle: document.getElementById("hero-subtitle"),
    pinnedDate: document.getElementById("pinned-date"),
    pinnedText: document.getElementById("pinned-text"),
    footerSignoff: document.getElementById("footer-signoff"),
    filterPills: document.getElementById("filter-pills"),
    envelopeGrid: document.getElementById("envelope-grid"),
    envelopeCount: document.getElementById("envelope-count"),
    favCount: document.getElementById("fav-count"),
    btnShowFavorites: document.getElementById("btn-show-favorites"),
    emptyState: document.getElementById("empty-state"),
    btnClearFilter: document.getElementById("btn-clear-filter"),

    // Note Modal
    noteModal: document.getElementById("note-modal"),
    modalClose: document.getElementById("modal-close"),
    modalSealBtn: document.getElementById("modal-seal-btn"),
    modalNextBtn: document.getElementById("modal-next-btn"),
    modalCategory: document.getElementById("modal-category"),
    modalNoteCounter: document.getElementById("modal-note-counter"),
    modalTitle: document.getElementById("modal-title"),
    modalBody: document.getElementById("modal-body"),
    modalPs: document.getElementById("modal-ps"),
    modalPsText: document.getElementById("modal-ps-text"),
    modalSong: document.getElementById("modal-song"),
    modalSongLink: document.getElementById("modal-song-link"),
    modalSignature: document.getElementById("modal-signature"),
    modalFavBtn: document.getElementById("modal-fav-btn"),

    // Comfort tools
    btnHug: document.getElementById("btn-hug"),
    btnBreathe: document.getElementById("btn-breathe"),
    btnRandom: document.getElementById("btn-random"),

    // Hug Modal
    hugModal: document.getElementById("hug-modal"),
    hugClose: document.getElementById("hug-close"),
    hugHoldBtn: document.getElementById("hug-hold-btn"),
    hugPrompt: document.getElementById("hug-prompt"),
    hugMessage: document.getElementById("hug-message"),
    hugCounter: document.getElementById("hug-counter"),

    // Breathe Modal
    breatheModal: document.getElementById("breathe-modal"),
    breatheClose: document.getElementById("breathe-close"),
    breatheRing: document.getElementById("breathe-ring"),
    breatheText: document.getElementById("breathe-text"),
    breatheToggleBtn: document.getElementById("breathe-toggle-btn"),

    // PIN Lock
    pinOverlay: document.getElementById("pin-overlay"),
    pinHint: document.getElementById("pin-hint"),
    pinDots: document.getElementById("pin-dots"),
    pinError: document.getElementById("pin-error"),
    pinKeypad: document.getElementById("pin-keypad"),
    quickLockBtn: document.getElementById("quick-lock-btn"),
  };

  // Storage helpers
  function loadSet(key) {
    try {
      const raw = localStorage.getItem(key);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch {
      return new Set();
    }
  }

  function saveSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify([...set]));
    } catch {
      // Ignore storage errors
    }
  }

  function loadObject(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveObject(key, obj) {
    try {
      localStorage.setItem(key, JSON.stringify(obj));
    } catch {
      // Ignore storage errors
    }
  }

  function getNotesForEnvelope(env) {
    if (Array.isArray(env.notes) && env.notes.length > 0) {
      return env.notes.map((n) => (typeof n === "string" ? { text: n } : n));
    }
    return [{ text: env.message || "", ps: env.ps, song: env.song }];
  }

  // Initialize Site Config
  function initConfig() {
    document.title = SITE_CONFIG.tabTitle || "Daily Notes";
    el.eyebrow.textContent = SITE_CONFIG.eyebrow;
    el.title.textContent = SITE_CONFIG.title;
    el.subtitle.textContent = SITE_CONFIG.subtitle;
    el.pinnedDate.textContent = SITE_CONFIG.pinnedNote.date;
    el.pinnedText.textContent = SITE_CONFIG.pinnedNote.text;
    el.footerSignoff.textContent = SITE_CONFIG.footerSignoff;
    el.modalSignature.textContent = SITE_CONFIG.signature;
  }

  // Build Mood Filter Pills
  function renderFilters() {
    const categories = ["All", ...new Set(ENVELOPES.map((e) => e.category))];
    el.filterPills.innerHTML = "";

    categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-pill" + (cat === activeCategory && !showFavoritesOnly ? " active" : "");
      btn.textContent = cat;
      btn.addEventListener("click", () => {
        activeCategory = cat;
        showFavoritesOnly = false;
        el.btnShowFavorites.classList.remove("active");
        el.btnShowFavorites.setAttribute("aria-pressed", "false");
        renderFilters();
        renderEnvelopes();
      });
      el.filterPills.appendChild(btn);
    });
  }

  // Render Envelopes Grid
  function renderEnvelopes() {
    const filtered = ENVELOPES.filter((env) => {
      if (showFavoritesOnly) return favoriteIds.has(env.id);
      if (activeCategory === "All") return true;
      return env.category === activeCategory;
    });

    el.favCount.textContent = favoriteIds.size;
    const totalNotes = filtered.reduce((sum, env) => sum + getNotesForEnvelope(env).length, 0);
    el.envelopeCount.textContent = `${filtered.length} ${filtered.length === 1 ? "mood" : "moods"} · ${totalNotes} notes`;
    el.envelopeGrid.innerHTML = "";

    if (filtered.length === 0) {
      el.emptyState.classList.remove("hidden");
      return;
    }

    el.emptyState.classList.add("hidden");

    filtered.forEach((env) => {
      const notes = getNotesForEnvelope(env);
      const card = document.createElement("button");
      card.type = "button";
      card.className = "envelope-card";
      card.setAttribute("role", "listitem");

      const sealClass = `seal-${env.seal || "burgundy"}`;
      const isFav = favoriteIds.has(env.id);

      const badges = [];
      if (isFav) badges.push(`<span class="badge-pill badge-fav" title="Favorite">★</span>`);
      badges.push(`<span class="badge-pill">${notes.length} ${notes.length === 1 ? "note" : "notes"}</span>`);

      card.innerHTML = `
        <div class="envelope-badges">${badges.join("")}</div>
        <div class="envelope-flap" aria-hidden="true"></div>
        <div class="wax-seal ${sealClass}" aria-hidden="true">${env.icon || "♥"}</div>
        <div class="envelope-body">
          <h3 class="envelope-title">${escapeHtml(env.title)}</h3>
          <div class="envelope-footer-meta">
            <span class="envelope-category-tag">${escapeHtml(env.category)}</span>
          </div>
        </div>
      `;

      card.addEventListener("click", () => openEnvelope(env.id));
      el.envelopeGrid.appendChild(card);
    });
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  // Deal the next note in an envelope's deck (cycles cleanly without repeating until all are read)
  function getNextNoteIndex(envId, totalNotes) {
    const saved = typeof deckProgress[envId] === "number" ? deckProgress[envId] : 0;
    const idx = saved % totalNotes;
    deckProgress[envId] = (idx + 1) % totalNotes;
    saveObject(STORAGE_PROGRESS, deckProgress);
    return idx;
  }

  // Render the active note content into the modal
  function displayNoteInModal(env, noteIdx, animateSwap) {
    const notes = getNotesForEnvelope(env);
    const note = notes[noteIdx] || notes[0];

    el.modalCategory.textContent = env.category;
    el.modalNoteCounter.textContent =
      notes.length > 1 ? `Note ${noteIdx + 1} of ${notes.length}` : "1 note";
    el.modalTitle.textContent = env.title;

    // Show or hide "Read another" button depending on note count
    el.modalNextBtn.classList.toggle("hidden", notes.length <= 1);

    el.modalBody.innerHTML = "";
    (note.text || "").split(/\n\n+/).forEach((para) => {
      const p = document.createElement("p");
      p.textContent = para.trim();
      el.modalBody.appendChild(p);
    });

    if (animateSwap) {
      el.modalBody.classList.remove("note-fade-swap");
      void el.modalBody.offsetWidth; // trigger reflow for clean animation
      el.modalBody.classList.add("note-fade-swap");
    }

    // Optional P.S.
    if (note.ps) {
      el.modalPsText.textContent = note.ps;
      el.modalPs.classList.remove("hidden");
    } else {
      el.modalPs.classList.add("hidden");
    }

    // Optional Song
    if (note.song && note.song.url) {
      el.modalSongLink.textContent = note.song.title || "Listen to this song";
      el.modalSongLink.href = note.song.url;
      el.modalSong.classList.remove("hidden");
    } else {
      el.modalSong.classList.add("hidden");
    }
  }

  // Open Note Modal
  function openEnvelope(id) {
    const env = ENVELOPES.find((e) => e.id === id);
    if (!env) return;

    const notes = getNotesForEnvelope(env);
    currentEnvelopeId = id;
    currentNoteIndex = getNextNoteIndex(id, notes.length);

    displayNoteInModal(env, currentNoteIndex, false);
    updateModalFavButton();
    el.noteModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  }

  // Pull another note from the same mood right inside the modal
  el.modalNextBtn.addEventListener("click", () => {
    if (!currentEnvelopeId) return;
    const env = ENVELOPES.find((e) => e.id === currentEnvelopeId);
    if (!env) return;

    const notes = getNotesForEnvelope(env);
    if (notes.length <= 1) return;

    currentNoteIndex = getNextNoteIndex(env.id, notes.length);
    displayNoteInModal(env, currentNoteIndex, true);
  });

  function closeNoteModal() {
    el.noteModal.classList.add("hidden");
    document.body.style.overflow = "";
    currentEnvelopeId = null;
  }

  function updateModalFavButton() {
    const isFav = favoriteIds.has(currentEnvelopeId);
    el.modalFavBtn.classList.toggle("is-fav", isFav);
    el.modalFavBtn.querySelector(".fav-star").textContent = isFav ? "★" : "☆";
    el.modalFavBtn.setAttribute("aria-label", isFav ? "Remove from favorites" : "Save to favorites");
  }

  // Favorite toggle
  el.modalFavBtn.addEventListener("click", () => {
    if (!currentEnvelopeId) return;
    if (favoriteIds.has(currentEnvelopeId)) {
      favoriteIds.delete(currentEnvelopeId);
    } else {
      favoriteIds.add(currentEnvelopeId);
    }
    saveSet(STORAGE_FAVS, favoriteIds);
    updateModalFavButton();
    renderEnvelopes();
  });

  el.btnShowFavorites.addEventListener("click", () => {
    showFavoritesOnly = !showFavoritesOnly;
    el.btnShowFavorites.classList.toggle("active", showFavoritesOnly);
    el.btnShowFavorites.setAttribute("aria-pressed", String(showFavoritesOnly));
    renderFilters();
    renderEnvelopes();
  });

  el.btnClearFilter.addEventListener("click", () => {
    activeCategory = "All";
    showFavoritesOnly = false;
    el.btnShowFavorites.classList.remove("active");
    el.btnShowFavorites.setAttribute("aria-pressed", "false");
    renderFilters();
    renderEnvelopes();
  });

  // Random Envelope Picker
  el.btnRandom.addEventListener("click", () => {
    if (ENVELOPES.length === 0) return;
    const randomEnv = ENVELOPES[Math.floor(Math.random() * ENVELOPES.length)];
    openEnvelope(randomEnv.id);
  });

  // Modal Close Handlers
  el.modalClose.addEventListener("click", closeNoteModal);
  el.modalSealBtn.addEventListener("click", closeNoteModal);
  el.noteModal.addEventListener("click", (e) => {
    if (e.target === el.noteModal) closeNoteModal();
  });

  // ========================================================================
  // Virtual Hug ("Hold My Hand")
  // ========================================================================
  let hugInterval = null;
  let hugMsgIndex = 0;

  function updateHugCounterText() {
    el.hugCounter.textContent =
      hugCount > 0 ? `${hugCount} quiet ${hugCount === 1 ? "hug" : "hugs"} shared here` : "";
  }

  function startHug(e) {
    e.preventDefault();
    el.hugHoldBtn.classList.add("is-holding");
    el.hugPrompt.textContent = "Holding you...";
    hugCount += 1;
    localStorage.setItem(STORAGE_HUGS, String(hugCount));
    updateHugCounterText();

    const msgs = SITE_CONFIG.hugMessages || ["I'm right here with you."];
    el.hugMessage.textContent = msgs[hugMsgIndex % msgs.length];
    hugMsgIndex += 1;

    clearInterval(hugInterval);
    hugInterval = setInterval(() => {
      el.hugMessage.textContent = msgs[hugMsgIndex % msgs.length];
      hugMsgIndex += 1;
    }, 3200);
  }

  function endHug() {
    el.hugHoldBtn.classList.remove("is-holding");
    el.hugPrompt.textContent = "Hold here";
    clearInterval(hugInterval);
  }

  el.btnHug.addEventListener("click", () => {
    updateHugCounterText();
    el.hugModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  });

  el.hugClose.addEventListener("click", closeHugModal);
  el.hugModal.addEventListener("click", (e) => {
    if (e.target === el.hugModal) closeHugModal();
  });

  function closeHugModal() {
    endHug();
    el.hugModal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  el.hugHoldBtn.addEventListener("mousedown", startHug);
  el.hugHoldBtn.addEventListener("touchstart", startHug, { passive: false });
  window.addEventListener("mouseup", endHug);
  window.addEventListener("touchend", endHug);
  el.hugHoldBtn.addEventListener("mouseleave", endHug);

  // ========================================================================
  // Breathe With Me (4-4-4 Calm Exercise)
  // ========================================================================
  let breatheRunning = false;
  let breatheTimeout = null;

  const breathePhases = [
    { cls: "inhale", text: "Breathe in...", ms: 4000 },
    { cls: "hold", text: "Hold gently...", ms: 4000 },
    { cls: "exhale", text: "Let it out...", ms: 4000 },
  ];

  function runBreatheStep(index) {
    if (!breatheRunning) return;
    const phase = breathePhases[index % breathePhases.length];
    el.breatheRing.className = "breathe-ring " + phase.cls;
    el.breatheText.textContent = phase.text;
    breatheTimeout = setTimeout(() => runBreatheStep(index + 1), phase.ms);
  }

  function stopBreathing() {
    breatheRunning = false;
    clearTimeout(breatheTimeout);
    el.breatheRing.className = "breathe-ring";
    el.breatheText.textContent = "Ready?";
    el.breatheToggleBtn.textContent = "Start breathing";
  }

  el.breatheToggleBtn.addEventListener("click", () => {
    if (breatheRunning) {
      stopBreathing();
    } else {
      breatheRunning = true;
      el.breatheToggleBtn.textContent = "Pause";
      runBreatheStep(0);
    }
  });

  el.btnBreathe.addEventListener("click", () => {
    el.breatheModal.classList.remove("hidden");
    document.body.style.overflow = "hidden";
  });

  function closeBreatheModal() {
    stopBreathing();
    el.breatheModal.classList.add("hidden");
    document.body.style.overflow = "";
  }

  el.breatheClose.addEventListener("click", closeBreatheModal);
  el.breatheModal.addEventListener("click", (e) => {
    if (e.target === el.breatheModal) closeBreatheModal();
  });

  // Escape key closes any open modal
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!el.noteModal.classList.contains("hidden")) closeNoteModal();
      if (!el.hugModal.classList.contains("hidden")) closeHugModal();
      if (!el.breatheModal.classList.contains("hidden")) closeBreatheModal();
    }
  });

  // ========================================================================
  // Secret Passcode Lock (supports digits & ".", e.g. "4.2")
  // ========================================================================
  function initPinLock() {
    const requiredPin = (SITE_CONFIG.pin || "").trim();
    if (!requiredPin) return;

    let entered = "";
    el.pinHint.textContent = SITE_CONFIG.pinHint || "Enter our code to open";
    el.quickLockBtn.classList.remove("hidden");

    function renderDots() {
      el.pinDots.innerHTML = "";
      for (let i = 0; i < requiredPin.length; i++) {
        const dot = document.createElement("span");
        dot.className = "pin-dot" + (i < entered.length ? " filled" : "");
        el.pinDots.appendChild(dot);
      }
    }

    function lockPage() {
      entered = "";
      el.pinError.classList.add("hidden");
      renderDots();
      el.pinOverlay.classList.remove("hidden");
      document.body.style.overflow = "hidden";
    }

    function unlockPage() {
      el.pinOverlay.classList.add("hidden");
      document.body.style.overflow = "";
    }

    function handleDigit(digit) {
      if (entered.length >= requiredPin.length) return;
      entered += digit;
      el.pinError.classList.add("hidden");
      renderDots();

      if (entered.length === requiredPin.length) {
        if (entered === requiredPin) {
          setTimeout(unlockPage, 160);
        } else {
          el.pinError.classList.remove("hidden");
          el.pinDots.classList.add("pin-shake");
          setTimeout(() => {
            el.pinDots.classList.remove("pin-shake");
            entered = "";
            renderDots();
          }, 420);
        }
      }
    }

    el.pinKeypad.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      if (btn.dataset.digit !== undefined) {
        handleDigit(btn.dataset.digit);
      } else if (btn.dataset.action === "back") {
        entered = entered.slice(0, -1);
        renderDots();
      }
    });

    // Also allow typing "4.2" on a physical keyboard
    window.addEventListener("keydown", (e) => {
      if (el.pinOverlay.classList.contains("hidden")) return;
      if ((e.key >= "0" && e.key <= "9") || e.key === ".") {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        entered = entered.slice(0, -1);
        renderDots();
      }
    });

    el.quickLockBtn.addEventListener("click", lockPage);

    // Start locked
    lockPage();
  }

  // Boot
  initConfig();
  renderFilters();
  renderEnvelopes();
  initPinLock();
})();

/* ==========================================================================
   EDIT EVERYTHING HERE!
   --------------------------------------------------------------------------
   1. SITE_CONFIG: PIN ("4.2"), pinned note, and signature ("yours").
   2. ENVELOPES: each envelope is a MOOD with a stack of notes inside.
      Every time she clicks an envelope (or taps "Read another"), she gets
      a fresh note from that mood!
   3. To add a new note to any mood, just add another { text: "..." } item
      inside that envelope's `notes: [ ... ]` list.
   ========================================================================== */

const SITE_CONFIG = {
  // Subtle browser tab title (keeps things discreet)
  tabTitle: "Daily Notes",

  // Secret passcode (exact "4.2", the keypad has a "." button!)
  // Leave as "" (empty) if you ever want to disable the lock screen.
  pin: "4.2",
  pinHint: "Enter our code to open",

  // Header text
  eyebrow: "A quiet place, just for you",
  title: "Open When You Need Me",
  subtitle:
    "Even when we can't text as much as we want, I'm still right here for you. Click any envelope, and click again whenever you want another note.",

  // Pinned note at the top, update this anytime you want to leave a fresh thought!
  pinnedNote: {
    date: "Updated just for you",
    text: "Izna, even on the quiet days when we can't talk much, you are still my favorite thought, and always will be. Come back here whenever you need a reminder of how much you mean to me.",
  },

  // How every note is signed
  signature: "yours",
  footerSignoff: "Always in your corner, even in the quiet. yours",

  // Sweet messages that cycle while she holds the "Need a hug?" button
  hugMessages: [
    "Closing my eyes and holding you tight right now.",
    "You don't have to carry everything by yourself.",
    "Even when we're quiet, I'm still right here with you.",
    "Take all the time you need. I'm not going anywhere.",
    "You are so loved, more than you know.",
  ],
};

/* ==========================================================================
   YOUR MOOD ENVELOPES (each holds multiple notes!)
   --------------------------------------------------------------------------
   Categories:
     "Missing Me" | "Hard Days" | "Late Nights" | "Need a Smile" | "Just Because"

   Seal colors:
     "burgundy" | "gold" | "sage" | "slate" | "rose"

   Each note inside `notes: [...]` can have:
     text: "Your message here (use \\n\\n for a new paragraph)"
     ps:   "Optional P.S. note"
     song: { title: "Optional Song, Artist", url: "https://..." }
   ========================================================================== */

const ENVELOPES = [
  {
    id: "want-to-text",
    title: "Open when you want to text me, but can't",
    category: "Missing Me",
    seal: "burgundy",
    icon: "✉",
    notes: [
      {
        text: "I know how frustrating it is when something pops into your head and your first instinct is to text me, and you can't.\n\nIf you're holding your phone wishing we could talk right now, I promise I'm wishing the exact same thing. Save whatever you wanted to tell me, because I still want to hear every tiny detail when we do get to talk.",
        ps: "Even if we didn't text today, you still crossed my mind more times than I can count.",
      },
      {
        text: "Also, thank you for coming up with our little sticker language. Talking in stickers so only the two of us know what we're saying is honestly the cutest and smartest thing ever.\n\nEvery single time one pops up from you, it makes my whole day. Nobody else gets it, and that somehow makes it even better.",
        ps: "You're a genius, 4 eyes. Never stop sending them.",
      },
      {
        text: "Nothing about how much I care about you changes just because our chat is quiet.\n\nYou don't have to worry about losing our closeness. We're still us, even on the days we barely send a word.",
        ps: "I'm always glad to hear from you whenever you can. No pressure, ever.",
      },
      {
        text: "Izna, if you had a random thought, a rant, or something funny you wanted to send me just now, pretend I just replied with way too many messages back.\n\nKeep it tucked away for me, okay? I'll always want to hear it.",
      },
    ],
  },
  {
    id: "miss-me",
    title: "Open when you miss me",
    category: "Missing Me",
    seal: "rose",
    icon: "♥",
    notes: [
      {
        text: "Izna, I miss you too, probably way more than I'm good at showing.\n\nI miss the random little updates, your laugh, and just knowing you're right there. Quiet days are temporary, okay? What we have isn't.",
        ps: "Close your eyes for five seconds and take the longest hug from me.",
      },
      {
        text: "Whenever you miss me, just remember your pretty bf is probably thinking about you at the exact same time.\n\nRandom little things during my day keep reminding me of you, and I catch myself smiling like an idiot.",
      },
      {
        text: "I hate that we have to hold back right now, and I'm so grateful for how patient you've been with all of this.\n\nOne day we'll look back at this phase and laugh at all the little ways we stayed close. Until then, I'm right here.",
        ps: "You are 100% worth waiting for.",
      },
    ],
  },
  {
    id: "space-and-food",
    title: "Open when you need space (and maybe good food)",
    category: "Hard Days",
    seal: "sage",
    icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16a8 8 0 0 1-16 0z"></path><path d="M8 20h8"></path><path d="M9 8c0-1.2 1-1.8 1-3"></path><path d="M14 8c0-1.2 1-1.8 1-3"></path></svg>',
    notes: [
      {
        text: "Hey. No pressure to talk, explain anything, or be 'on' right now.\n\nGo grab something really good to eat, curl up in your own little bubble, and just be. You don't owe anyone your energy today. I'll still be right here whenever you feel like coming back out.",
        ps: "Seriously, eat something you actually crave today. You deserve it.",
      },
      {
        text: "Friendly reminder that needing quiet time doesn't make you distant or difficult. It just makes you human.\n\nPut your phone on silent if you need to, get your favorite snack or meal, and let the world wait for a bit.",
      },
      {
        text: "If I could drop off your favorite food at your door right now and let you eat in total peace without asking a single question, I would.\n\nTake all the space you need. I'm not going anywhere.",
      },
    ],
  },
  {
    id: "rough-day",
    title: "Open when you're having a rough day",
    category: "Hard Days",
    seal: "burgundy",
    icon: "✿",
    notes: [
      {
        text: "Take a slow breath and drop your shoulders. You don't have to be strong or put-together right now.\n\nI'm really sorry today was heavy. You've gotten through every hard day before this one, and you're going to get through this one too, and I'm quietly cheering for you the whole way.",
        ps: "Drink some water, eat something warm, and be extra gentle with yourself tonight.",
      },
      {
        text: "Ugh, whatever made today suck, I'm already on your side.\n\nYou don't have to fix anything right this second. Just get through tonight, rest, and let tomorrow be lighter.",
      },
      {
        text: "Even on the days you feel completely drained, I'm still so proud of you for showing up and trying your best.\n\nLet yourself switch off for a while. You've done enough for today.",
      },
    ],
  },
  {
    id: "cant-sleep",
    title: "Open when you can't sleep",
    category: "Late Nights",
    seal: "slate",
    icon: "☾",
    notes: [
      {
        text: "Hey 4 eyes. Your brain is probably running a million miles an hour right now, huh?\n\nWhatever you're replaying or worrying about can wait until morning. Nothing good ever gets solved late at night. Try the 'Breathe with me' button above, pull the blanket up, and let yourself rest.",
        ps: "Goodnight, 4 eyes. Sleep peacefully.",
      },
      {
        text: "If everything feels a little too quiet in the dark right now, just remember you're never actually alone.\n\nSomewhere under the same sky, I'm wishing you the softest, deepest sleep.",
      },
      {
        text: "Close your eyes, unclench your jaw, and let your mind go blank for a minute.\n\nTomorrow is a fresh start. You're safe, you're cared for, and it's okay to rest now.",
      },
    ],
  },
  {
    id: "overthinking",
    title: "Open when you're overthinking",
    category: "Hard Days",
    seal: "slate",
    icon: "☁",
    notes: [
      {
        text: "Pause right there. Don't believe every worst-case scenario your mind is trying to write.\n\nIf you're overthinking about us: I'm not mad at you, I'm not losing interest, and the quiet hasn't changed how I feel about you one bit.",
        ps: "Come back to the facts: you are cared for, you are safe, and you are enough.",
      },
      {
        text: "You are doing way better than that loud little voice in your head is telling you.\n\nTake one tiny step at a time, and let the rest go for now. You don't have to figure out the whole future tonight.",
      },
      {
        text: "I really wish you could see yourself the way I see you. Kinder, stronger, and way more wonderful than you give yourself credit for.\n\nBreathe out. You're okay.",
      },
    ],
  },
  {
    id: "good-news",
    title: "Open when something good happens & you wish you could tell me",
    category: "Just Because",
    seal: "gold",
    icon: "★",
    notes: [
      {
        text: "WAIT. Whatever just happened, I'm ALREADY so happy and proud of you!!\n\nI hate that I'm not there to react in real time, so pretend I'm hyping you up right now. Remember every detail so you can tell me later. I want the full story, zero parts skipped.",
        ps: "Take a second to celebrate yourself.",
      },
      {
        text: "You deserve every single good thing that comes your way.\n\nHold onto this feeling for as long as you can. I'm smiling just imagining how happy you look right now.",
      },
    ],
  },
  {
    id: "need-a-smile",
    title: "Open when you need a smile",
    category: "Need a Smile",
    seal: "gold",
    icon: "☀",
    notes: [
      {
        text: "Quick reminder, 4 eyes:\n\n1. You have the best smile (yes, even the tiny one you're trying to hide right now).\n2. You're my favorite person.\n3. Even on your most chaotic, messy-hair, tired days, I still think you're adorable.\n\nOkay, now you're officially required to smile for at least 3 seconds.",
        ps: "Caught you smiling. Mission accomplished. - your pretty bf",
      },
      {
        text: "Izna! If you're clicking this, it's your official sign to go treat yourself to something tasty and take a break from whatever is boring you.",
      },
      {
        text: "Spoiler alert: yes, your pretty bf is thinking about you right now.\n\nYou can click this envelope 100 times and the answer will still be yes every single time.",
      },
    ],
  },
  {
    id: "how-much-you-mean",
    title: "Open when you need a reminder of how much you mean to me",
    category: "Just Because",
    seal: "rose",
    icon: "♥",
    notes: [
      {
        text: "In case I haven't had the chance to say it lately: you mean the world to me.\n\nYou make my ordinary days brighter just by existing in them. Choosing you is the easiest thing I do every single day.",
        ps: "No amount of quiet time could ever shrink how much I appreciate you.",
      },
      {
        text: "I appreciate your heart, your patience with all of this, and every little moment we share, even the quiet ones.\n\nI'm so lucky it's you.",
      },
      {
        text: "If you ever wonder whether you matter to me on days we don't talk much: you matter more than words can fit in a little envelope.\n\nAlways.",
      },
    ],
  },
];

<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Daily Notes</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Caveat:wght@500;600;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=Lora:ital,wght@0,400;0,500;0,600;1,400&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <!-- Subtle ambient floating dust/warmth -->
  <div class="paper-grain" aria-hidden="true"></div>

  <!-- Optional Secret PIN Lock Overlay (enabled when SITE_CONFIG.pin is set in envelopes.js) -->
  <div class="pin-overlay hidden" id="pin-overlay" role="dialog" aria-modal="true" aria-labelledby="pin-title">
    <div class="pin-card">
      <div class="pin-seal" aria-hidden="true">♥</div>
      <h1 class="pin-title" id="pin-title">Daily Notes</h1>
      <p class="pin-hint" id="pin-hint">Enter our little code to open</p>
      <div class="pin-dots" id="pin-dots" aria-live="polite"></div>
      <p class="pin-error hidden" id="pin-error">Not quite, try again</p>
      <div class="pin-keypad" id="pin-keypad">
        <button type="button" class="pin-key" data-digit="1">1</button>
        <button type="button" class="pin-key" data-digit="2">2</button>
        <button type="button" class="pin-key" data-digit="3">3</button>
        <button type="button" class="pin-key" data-digit="4">4</button>
        <button type="button" class="pin-key" data-digit="5">5</button>
        <button type="button" class="pin-key" data-digit="6">6</button>
        <button type="button" class="pin-key" data-digit="7">7</button>
        <button type="button" class="pin-key" data-digit="8">8</button>
        <button type="button" class="pin-key" data-digit="9">9</button>
        <button type="button" class="pin-key" data-digit=".">.</button>
        <button type="button" class="pin-key" data-digit="0">0</button>
        <button type="button" class="pin-key pin-key-action" data-action="back" aria-label="Backspace">⌫</button>
      </div>
    </div>
  </div>

  <!-- Quick 1-Tap Lock Button (only shown when PIN is enabled) -->
  <button class="quick-lock-btn hidden" id="quick-lock-btn" type="button" title="Lock page" aria-label="Lock page">
    <svg class="inline-art-sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2"></rect>
      <path d="M8 11V7a4 4 0 0 1 8 0v4"></path>
    </svg>
    <span>Lock</span>
  </button>

  <div class="page-wrapper" id="page-wrapper">
    <!-- Header / Hero -->
    <header class="hero">
      <div class="hero-stamp" aria-hidden="true">
        <span>AIR MAIL</span>
        <span class="stamp-heart">♥</span>
        <span>ALWAYS</span>
      </div>
      <p class="hero-eyebrow" id="hero-eyebrow">A quiet place, just for you</p>
      <h1 class="hero-title" id="hero-title">Open When You Need Me</h1>
      <p class="hero-subtitle" id="hero-subtitle">
        Even when we can't talk as much as we want, I'm still right here. Pick an envelope for whatever you're feeling right now.
      </p>

      <!-- Pinned Note from Him (easy to update in envelopes.js) -->
      <aside class="pinned-note" id="pinned-note" aria-label="Pinned note">
        <div class="pin-tape" aria-hidden="true"></div>
        <div class="pinned-note-header">
          <span class="pinned-label">Pinned note for you</span>
          <span class="pinned-date" id="pinned-date"></span>
        </div>
        <p class="pinned-text" id="pinned-text"></p>
      </aside>
    </header>

    <!-- Quick Comfort Bar -->
    <section class="comfort-bar" aria-label="Quick comfort tools">
      <button class="comfort-btn" id="btn-hug" type="button">
        <span class="comfort-icon" aria-hidden="true">
          <svg class="inline-art" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 20.5s-7.5-4.6-9.2-9C1.6 8.3 3.8 5 7.1 5c1.9 0 3.6 1 4.9 2.5C13.3 6 15 5 16.9 5c3.3 0 5.5 3.3 4.3 6.5-1.7 4.4-9.2 9-9.2 9z"></path>
            <path d="M8.5 11.5c.8 1 2 1.5 3.5 1.5s2.7-.5 3.5-1.5"></path>
          </svg>
        </span>
        <span>Need a hug?</span>
      </button>
      <button class="comfort-btn" id="btn-breathe" type="button">
        <span class="comfort-icon" aria-hidden="true">
          <svg class="inline-art" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M19 4C11 4 6 9 6 17c0 1 .1 2 .3 3"></path>
            <path d="M6.3 20C14 20 19 15 19 7V4"></path>
            <path d="M6.5 19.5L15 11"></path>
            <path d="M11 15v-3.5"></path>
            <path d="M11 15h3.5"></path>
          </svg>
        </span>
        <span>Breathe with me</span>
      </button>
      <button class="comfort-btn" id="btn-random" type="button">
        <span class="comfort-icon" aria-hidden="true">
          <svg class="inline-art" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2"></rect>
            <path d="M3 7l9 6 9-6"></path>
          </svg>
        </span>
        <span>Pick one for me</span>
      </button>
    </section>

    <!-- Mood Filter Pills -->
    <nav class="filter-nav" aria-label="Filter envelopes by mood">
      <div class="filter-pills" id="filter-pills">
        <!-- Populated dynamically from envelopes.js -->
      </div>
    </nav>

    <!-- Envelope Grid -->
    <main class="envelopes-section">
      <div class="envelopes-meta">
        <span id="envelope-count">0 envelopes</span>
        <button class="reset-opened-btn" id="btn-show-favorites" type="button" aria-pressed="false">
          ★ Favorites (<span id="fav-count">0</span>)
        </button>
      </div>

      <div class="envelope-grid" id="envelope-grid" role="list">
        <!-- Envelopes rendered by app.js -->
      </div>

      <div class="empty-state hidden" id="empty-state">
        <p class="empty-icon" aria-hidden="true">
          <svg class="inline-art-lg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="2"></rect>
            <path d="M3 7l9 6 9-6"></path>
          </svg>
        </p>
        <p class="empty-text">No envelopes here yet.</p>
        <button class="text-link-btn" id="btn-clear-filter" type="button">Show all envelopes</button>
      </div>
    </main>

    <!-- Footer -->
    <footer class="footer">
      <p class="footer-signoff" id="footer-signoff">Always in your corner.</p>
      <p class="footer-small">Bookmark this page so it's always one tap away.</p>
    </footer>
  </div>

  <!-- Envelope Reading Modal -->
  <div class="modal-backdrop hidden" id="note-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
    <div class="modal-container">
      <button class="modal-close" id="modal-close" type="button" aria-label="Close note">&times;</button>

      <article class="stationery-card">
        <div class="stationery-top-border" aria-hidden="true"></div>

        <div class="stationery-header">
          <div class="stationery-meta-left">
            <span class="stationery-category" id="modal-category"></span>
            <span class="stationery-counter" id="modal-note-counter"></span>
          </div>
          <button class="fav-toggle" id="modal-fav-btn" type="button" aria-label="Save to favorites" title="Save to favorites">
            <span class="fav-star">☆</span>
          </button>
        </div>

        <h2 class="stationery-title" id="modal-title"></h2>
        <div class="stationery-divider" aria-hidden="true">
          <span></span><span class="divider-dot">✦</span><span></span>
        </div>

        <div class="stationery-body" id="modal-body"></div>

        <!-- Optional P.S. Box -->
        <div class="stationery-ps hidden" id="modal-ps">
          <span class="ps-label">P.S.</span>
          <span id="modal-ps-text"></span>
        </div>

        <!-- Optional Song / Link Box -->
        <div class="stationery-song hidden" id="modal-song">
          <span class="song-icon" aria-hidden="true">♪</span>
          <div class="song-info">
            <span class="song-label">Play this while you read</span>
            <a href="#" target="_blank" rel="noopener noreferrer" id="modal-song-link" class="song-link"></a>
          </div>
        </div>

        <div class="stationery-footer">
          <span class="stationery-signature" id="modal-signature"></span>
          <div class="stationery-actions">
            <button class="next-note-btn" id="modal-next-btn" type="button">Read another ↻</button>
            <button class="seal-again-btn" id="modal-seal-btn" type="button">Close</button>
          </div>
        </div>
      </article>
    </div>
  </div>

  <!-- Virtual Hug Modal -->
  <div class="modal-backdrop hidden" id="hug-modal" role="dialog" aria-modal="true" aria-labelledby="hug-title">
    <div class="modal-container modal-small">
      <button class="modal-close" id="hug-close" type="button" aria-label="Close hug">&times;</button>
      <div class="comfort-card">
        <h2 class="comfort-card-title" id="hug-title">Hold My Hand</h2>
        <p class="comfort-card-desc">Press and hold the heart for as long as you need.</p>

        <div class="hug-interactive">
          <button class="hug-circle" id="hug-hold-btn" type="button" aria-label="Press and hold for a hug">
            <span class="hug-ripple" aria-hidden="true"></span>
            <span class="hug-heart" aria-hidden="true">♥</span>
            <span class="hug-prompt" id="hug-prompt">Hold here</span>
          </button>
        </div>

        <p class="hug-message" id="hug-message">Whenever you feel alone, I'm right on the other side of this.</p>
        <p class="hug-counter" id="hug-counter"></p>
      </div>
    </div>
  </div>

  <!-- Breathe With Me Modal -->
  <div class="modal-backdrop hidden" id="breathe-modal" role="dialog" aria-modal="true" aria-labelledby="breathe-title">
    <div class="modal-container modal-small">
      <button class="modal-close" id="breathe-close" type="button" aria-label="Close breathing exercise">&times;</button>
      <div class="comfort-card">
        <h2 class="comfort-card-title" id="breathe-title">Breathe With Me</h2>
        <p class="comfort-card-desc">Let's slow everything down for a minute. Just follow the circle.</p>

        <div class="breathe-stage">
          <div class="breathe-ring" id="breathe-ring">
            <span class="breathe-text" id="breathe-text">Ready?</span>
          </div>
        </div>

        <button class="primary-pill-btn" id="breathe-toggle-btn" type="button">Start breathing</button>
      </div>
    </div>
  </div>

  <script src="envelopes.js"></script>
  <script src="app.js"></script>
</body>
</html>

# Open When... Digital Envelopes

A cozy, private stationery webpage where she can open envelopes you wrote for different moods and moments — especially whenever you two can't text as much as you want.

## How to Customize Everything

Open **`envelopes.js`** in any text editor (Notepad, VS Code, etc.):

1. **Personalize the header, pinned note & signature:** Edit `SITE_CONFIG` at the top of `envelopes.js`.
2. **Turn on the secret PIN lock (optional):** Set `pin: "0412"` (or any code she'll know) inside `SITE_CONFIG`. When a PIN is set, a **🔒 Lock** button also appears in the top-right corner so she can lock the page in one tap.
3. **Edit or add new envelopes anytime:** Scroll down to `ENVELOPES`, edit any message, or copy-paste the template at the bottom of the file to add as many new situations as you want!

## How to Preview on Your PC

Just double-click **`index.html`** to open it in your browser.

## How to Put It Online for Free (So She Can Open It on Her Phone)

### Option 1: Netlify Drop (Fastest — 30 seconds)
1. Go to [app.netlify.com/drop](https://app.netlify.com/drop).
2. Drag and drop this entire `open-when-envelopes` folder onto the page.
3. You'll get a live link you can send her! Whenever you add new envelopes later, just drag the folder in again to update.

### Option 2: GitHub Pages (Free forever)
1. Create a GitHub repository and upload the files in this folder.
2. Go to **Settings → Pages → Deploy from branch (`main`)**.
3. Anytime you edit `envelopes.js` and push (or edit directly on GitHub.com!), the site updates automatically in ~30 seconds.

/* ==========================================================================
   Warm & Cozy Stationery — "Open When..." Envelopes
   ========================================================================== */

:root {
  --bg-cream: #f8f3eb;
  --bg-paper: #fffdf9;
  --bg-envelope: #f3eadc;
  --bg-envelope-flap: #eadcc8;
  --bg-envelope-inner: #e3d3bc;

  --ink-primary: #3b2d26;
  --ink-secondary: #6e594f;
  --ink-muted: #9a867b;

  --wax-burgundy: #9b3b48;
  --wax-burgundy-dark: #742632;
  --wax-rose: #b85d69;
  --wax-gold: #b88b4a;
  --wax-sage: #6d826c;
  --wax-slate: #5c6e82;

  --border-soft: rgba(110, 89, 79, 0.16);
  --shadow-soft: 0 8px 24px rgba(59, 45, 38, 0.08);
  --shadow-hover: 0 14px 32px rgba(59, 45, 38, 0.14);
  --shadow-modal: 0 24px 64px rgba(42, 30, 24, 0.28);

  --font-serif: "Cormorant Garamond", Georgia, serif;
  --font-body: "Lora", Georgia, serif;
  --font-hand: "Caveat", cursive;

  --radius-sm: 8px;
  --radius-md: 14px;
  --radius-lg: 20px;
}

*,
*::before,
*::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: var(--font-body);
  background-color: var(--bg-cream);
  background-image:
    radial-gradient(circle at 15% 10%, rgba(197, 155, 95, 0.10), transparent 45%),
    radial-gradient(circle at 85% 80%, rgba(155, 59, 72, 0.07), transparent 45%);
  color: var(--ink-primary);
  min-height: 100vh;
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  overflow-x: hidden;
}

/* Subtle paper texture overlay */
.paper-grain {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  opacity: 0.35;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.09'/%3E%3C/svg%3E");
}

.page-wrapper {
  position: relative;
  z-index: 1;
  max-width: 1040px;
  margin: 0 auto;
  padding: 2.5rem 1.25rem 4rem;
}

/* ==========================================================================
   Hero & Pinned Note
   ========================================================================== */

.hero {
  text-align: center;
  max-width: 680px;
  margin: 0 auto 2.25rem;
  position: relative;
}

.hero-stamp {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.3rem 0.85rem;
  border: 1.5px dashed rgba(155, 59, 72, 0.45);
  border-radius: 4px;
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  color: var(--wax-burgundy);
  margin-bottom: 1.1rem;
  transform: rotate(-1.5deg);
  background: rgba(255, 253, 249, 0.7);
}

.stamp-heart {
  font-size: 0.85rem;
}

.hero-eyebrow {
  font-family: var(--font-hand);
  font-size: 1.45rem;
  color: var(--wax-burgundy);
  margin-bottom: 0.2rem;
}

.hero-title {
  font-family: var(--font-serif);
  font-size: clamp(2.35rem, 6vw, 3.5rem);
  font-weight: 600;
  line-height: 1.12;
  color: var(--ink-primary);
  margin-bottom: 0.85rem;
  letter-spacing: -0.01em;
}

.hero-subtitle {
  font-size: 1rem;
  color: var(--ink-secondary);
  max-width: 540px;
  margin: 0 auto 1.85rem;
}

/* Pinned Note Card */
.pinned-note {
  position: relative;
  background: var(--bg-paper);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-md);
  padding: 1.35rem 1.5rem;
  box-shadow: var(--shadow-soft);
  text-align: left;
  max-width: 560px;
  margin: 0 auto;
  transform: rotate(-0.4deg);
}

.pin-tape {
  position: absolute;
  top: -11px;
  left: 50%;
  transform: translateX(-50%) rotate(1.5deg);
  width: 74px;
  height: 22px;
  background: rgba(226, 206, 177, 0.65);
  border: 1px solid rgba(184, 155, 114, 0.25);
  border-radius: 2px;
}

.pinned-note-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 0.75rem;
  margin-bottom: 0.45rem;
}

.pinned-label {
  font-family: var(--font-hand);
  font-size: 1.25rem;
  font-weight: 600;
  color: var(--wax-burgundy);
}

.pinned-date {
  font-size: 0.78rem;
  color: var(--ink-muted);
  font-style: italic;
}

.pinned-text {
  font-size: 0.96rem;
  color: var(--ink-primary);
  line-height: 1.6;
}

/* ==========================================================================
   Quick Comfort Bar
   ========================================================================== */

.comfort-bar {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem;
  margin: 0 auto 2rem;
}

.comfort-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-body);
  font-size: 0.9rem;
  color: var(--ink-primary);
  background: var(--bg-paper);
  border: 1px solid var(--border-soft);
  padding: 0.6rem 1.15rem;
  border-radius: 999px;
  cursor: pointer;
  box-shadow: 0 3px 10px rgba(59, 45, 38, 0.05);
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
}

.comfort-btn:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-soft);
  border-color: rgba(155, 59, 72, 0.35);
}

.comfort-btn:active {
  transform: translateY(0);
}

.comfort-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--wax-burgundy);
}

.inline-art {
  width: 18px;
  height: 18px;
  display: block;
}

.inline-art-sm {
  width: 14px;
  height: 14px;
  display: inline-block;
  vertical-align: -2px;
  margin-right: 0.25rem;
}

.inline-art-lg {
  width: 34px;
  height: 34px;
  color: var(--ink-muted);
}

.wax-seal svg {
  width: 19px;
  height: 19px;
  display: block;
}

/* ==========================================================================
   Mood Filter Pills
   ========================================================================== */

.filter-nav {
  margin-bottom: 1.75rem;
}

.filter-pills {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
}

.filter-pill {
  font-family: var(--font-body);
  font-size: 0.85rem;
  color: var(--ink-secondary);
  background: transparent;
  border: 1px solid var(--border-soft);
  padding: 0.42rem 0.95rem;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.filter-pill:hover {
  border-color: var(--wax-burgundy);
  color: var(--wax-burgundy);
}

.filter-pill.active {
  background: var(--wax-burgundy);
  border-color: var(--wax-burgundy);
  color: #fffdf9;
  box-shadow: 0 4px 12px rgba(155, 59, 72, 0.25);
}

/* ==========================================================================
   Envelope Grid & Envelope Cards
   ========================================================================== */

.envelopes-meta {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.1rem;
  font-size: 0.85rem;
  color: var(--ink-muted);
  padding: 0 0.25rem;
}

.reset-opened-btn {
  font-family: var(--font-body);
  font-size: 0.85rem;
  color: var(--ink-secondary);
  background: transparent;
  border: 1px solid var(--border-soft);
  padding: 0.32rem 0.8rem;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.reset-opened-btn:hover,
.reset-opened-btn.active {
  background: rgba(184, 139, 74, 0.14);
  border-color: var(--wax-gold);
  color: var(--ink-primary);
}

.envelope-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 1.5rem;
}

/* Individual Envelope Card */
.envelope-card {
  position: relative;
  background: var(--bg-envelope);
  border: 1px solid rgba(110, 89, 79, 0.18);
  border-radius: 10px;
  padding: 0;
  cursor: pointer;
  text-align: left;
  box-shadow: var(--shadow-soft);
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s ease;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 196px;
}

.envelope-card:hover {
  transform: translateY(-6px) rotate(-0.35deg);
  box-shadow: var(--shadow-hover);
}

.envelope-card:focus-visible {
  outline: 2px solid var(--wax-burgundy);
  outline-offset: 3px;
}

/* Triangular Envelope Flap */
.envelope-flap {
  position: relative;
  height: 70px;
  width: 100%;
  background: var(--bg-envelope-inner);
  overflow: hidden;
}

.envelope-flap::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: var(--bg-envelope-flap);
  clip-path: polygon(0 0, 100% 0, 50% 94%);
  filter: drop-shadow(0 3px 4px rgba(59, 45, 38, 0.1));
  transition: transform 0.35s ease;
  transform-origin: top center;
}

.envelope-card:hover .envelope-flap::before {
  transform: scaleY(0.92);
}

/* Wax Seal Medallion */
.wax-seal {
  position: absolute;
  top: 44px;
  left: 50%;
  transform: translateX(-50%);
  width: 44px;
  height: 44px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 250, 242, 0.94);
  font-size: 1.05rem;
  z-index: 2;
  background: radial-gradient(circle at 32% 30%, var(--seal-light, #b54d5b), var(--seal-color, var(--wax-burgundy)) 68%, var(--seal-dark, var(--wax-burgundy-dark)));
  box-shadow:
    0 3px 8px rgba(42, 24, 20, 0.26),
    inset 0 2px 3px rgba(255, 255, 255, 0.25),
    inset 0 -2px 4px rgba(0, 0, 0, 0.2);
  transition: transform 0.28s ease;
}

.wax-seal::after {
  content: "";
  position: absolute;
  inset: 4px;
  border-radius: 50%;
  border: 1px solid rgba(255, 250, 242, 0.28);
}

.envelope-card:hover .wax-seal {
  transform: translateX(-50%) scale(1.08);
}

/* Seal Color Themes */
.seal-burgundy { --seal-light: #b94e5c; --seal-color: #9b3b48; --seal-dark: #742632; }
.seal-gold     { --seal-light: #d1a562; --seal-color: #b88b4a; --seal-dark: #8c652c; }
.seal-sage     { --seal-light: #89a088; --seal-color: #6d826c; --seal-dark: #4f614e; }
.seal-slate    { --seal-light: #788ca3; --seal-color: #5c6e82; --seal-dark: #3f4f61; }
.seal-rose     { --seal-light: #cf7b86; --seal-color: #b85d69; --seal-dark: #8f3f4a; }

/* Envelope Front Content */
.envelope-body {
  padding: 1.65rem 1.35rem 1.25rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: 1;
  text-align: center;
}

.envelope-title {
  font-family: var(--font-hand);
  font-size: 1.55rem;
  font-weight: 600;
  line-height: 1.25;
  color: var(--ink-primary);
  margin-bottom: 0.7rem;
}

.envelope-footer-meta {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  font-size: 0.76rem;
  color: var(--ink-muted);
}

.envelope-category-tag {
  letter-spacing: 0.04em;
}

/* Badges on envelope */
.envelope-badges {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  gap: 0.35rem;
  z-index: 3;
}

.badge-pill {
  font-size: 0.72rem;
  padding: 0.15rem 0.48rem;
  border-radius: 999px;
  background: rgba(255, 253, 249, 0.88);
  color: var(--ink-secondary);
  border: 1px solid var(--border-soft);
}

.badge-fav {
  color: var(--wax-gold);
}

.envelope-card.is-opened .wax-seal {
  opacity: 0.85;
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 3rem 1rem;
  color: var(--ink-muted);
}

.empty-icon {
  font-size: 2rem;
  margin-bottom: 0.5rem;
}

.text-link-btn {
  margin-top: 0.75rem;
  font-family: var(--font-body);
  font-size: 0.9rem;
  color: var(--wax-burgundy);
  background: none;
  border: none;
  text-decoration: underline;
  cursor: pointer;
}

/* ==========================================================================
   Footer
   ========================================================================== */

.footer {
  text-align: center;
  margin-top: 3.75rem;
  padding-top: 1.75rem;
  border-top: 1px solid var(--border-soft);
}

.footer-signoff {
  font-family: var(--font-hand);
  font-size: 1.55rem;
  color: var(--wax-burgundy);
  margin-bottom: 0.25rem;
}

.footer-small {
  font-size: 0.82rem;
  color: var(--ink-muted);
}

/* ==========================================================================
   Modals & Stationery Note Card
   ========================================================================== */

.hidden {
  display: none !important;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(42, 30, 24, 0.55);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
  animation: fadeIn 0.22s ease;
}

.modal-container {
  position: relative;
  width: 100%;
  max-width: 600px;
  max-height: 90vh;
  overflow-y: auto;
  animation: unfoldIn 0.34s cubic-bezier(0.22, 1, 0.36, 1);
}

.modal-small {
  max-width: 440px;
}

.modal-close {
  position: absolute;
  top: 14px;
  right: 16px;
  z-index: 5;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  border: 1px solid var(--border-soft);
  background: rgba(255, 253, 249, 0.92);
  color: var(--ink-secondary);
  font-size: 1.35rem;
  line-height: 1;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.modal-close:hover {
  background: var(--wax-burgundy);
  color: #fff;
  border-color: var(--wax-burgundy);
}

/* Stationery Card */
.stationery-card {
  background: var(--bg-paper);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-modal);
  padding: 2.25rem 2rem 1.85rem;
  position: relative;
  border: 1px solid rgba(184, 155, 114, 0.28);
  background-image: linear-gradient(to bottom, transparent 96%, rgba(184, 155, 114, 0.08) 100%);
  background-size: 100% 2.1rem;
}

.stationery-top-border {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 6px;
  border-radius: var(--radius-md) var(--radius-md) 0 0;
  background: linear-gradient(90deg, var(--wax-burgundy), var(--wax-gold), var(--wax-rose));
}

.stationery-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-right: 2.4rem;
  margin-bottom: 0.6rem;
}

.stationery-meta-left {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}

.stationery-category {
  font-size: 0.78rem;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--ink-muted);
}

.stationery-counter {
  font-size: 0.75rem;
  color: var(--wax-burgundy);
  background: rgba(155, 59, 72, 0.09);
  padding: 0.12rem 0.55rem;
  border-radius: 999px;
}

.fav-toggle {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1.35rem;
  color: var(--ink-muted);
  transition: transform 0.2s ease, color 0.2s ease;
  padding: 0.15rem 0.3rem;
}

.fav-toggle:hover {
  transform: scale(1.15);
  color: var(--wax-gold);
}

.fav-toggle.is-fav {
  color: var(--wax-gold);
}

.stationery-title {
  font-family: var(--font-serif);
  font-size: clamp(1.65rem, 4vw, 2.15rem);
  font-weight: 600;
  color: var(--ink-primary);
  line-height: 1.2;
}

.stationery-divider {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin: 1rem 0 1.35rem;
}

.stationery-divider span:first-child,
.stationery-divider span:last-child {
  flex: 1;
  height: 1px;
  background: var(--border-soft);
}

.divider-dot {
  color: var(--wax-gold);
  font-size: 0.85rem;
}

.stationery-body {
  font-size: 1.03rem;
  line-height: 1.8;
  color: var(--ink-primary);
  white-space: pre-line;
}

.stationery-body p + p {
  margin-top: 1rem;
}

/* P.S. Box */
.stationery-ps {
  margin-top: 1.5rem;
  padding: 0.9rem 1.1rem;
  background: rgba(243, 234, 220, 0.55);
  border-left: 3px solid var(--wax-burgundy);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  font-size: 0.94rem;
  color: var(--ink-secondary);
}

.ps-label {
  font-family: var(--font-hand);
  font-size: 1.25rem;
  font-weight: 700;
  color: var(--wax-burgundy);
  margin-right: 0.4rem;
}

/* Song Box */
.stationery-song {
  margin-top: 1.1rem;
  padding: 0.8rem 1rem;
  background: rgba(184, 139, 74, 0.1);
  border: 1px solid rgba(184, 139, 74, 0.25);
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.song-icon {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--wax-gold);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  flex-shrink: 0;
}

.song-info {
  display: flex;
  flex-direction: column;
}

.song-label {
  font-size: 0.74rem;
  color: var(--ink-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.song-link {
  font-size: 0.92rem;
  color: var(--wax-burgundy);
  text-decoration: none;
  font-weight: 500;
}

.song-link:hover {
  text-decoration: underline;
}

.stationery-footer {
  margin-top: 1.75rem;
  padding-top: 1.1rem;
  border-top: 1px solid var(--border-soft);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.stationery-signature {
  font-family: var(--font-hand);
  font-size: 1.65rem;
  color: var(--wax-burgundy);
}

.stationery-actions {
  display: flex;
  align-items: center;
  gap: 0.55rem;
}

.next-note-btn {
  font-family: var(--font-body);
  font-size: 0.86rem;
  color: #fffdf9;
  background: var(--wax-burgundy);
  border: 1px solid var(--wax-burgundy);
  padding: 0.5rem 1.05rem;
  border-radius: 999px;
  cursor: pointer;
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.next-note-btn:hover {
  opacity: 0.92;
  transform: translateY(-1px);
}

.seal-again-btn {
  font-family: var(--font-body);
  font-size: 0.86rem;
  color: var(--ink-secondary);
  background: var(--bg-envelope);
  border: 1px solid var(--border-soft);
  padding: 0.5rem 1.05rem;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.seal-again-btn:hover {
  background: var(--bg-envelope-flap);
  color: var(--ink-primary);
}

.note-fade-swap {
  animation: noteSwap 0.28s ease;
}

@keyframes noteSwap {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ==========================================================================
   Comfort Modals (Virtual Hug & Breathe With Me)
   ========================================================================== */

.comfort-card {
  background: var(--bg-paper);
  border-radius: var(--radius-lg);
  padding: 2.25rem 1.75rem 2rem;
  text-align: center;
  box-shadow: var(--shadow-modal);
  border: 1px solid var(--border-soft);
}

.comfort-card-title {
  font-family: var(--font-serif);
  font-size: 1.85rem;
  font-weight: 600;
  margin-bottom: 0.35rem;
}

.comfort-card-desc {
  font-size: 0.92rem;
  color: var(--ink-secondary);
  margin-bottom: 1.75rem;
}

/* Virtual Hug Button */
.hug-interactive {
  display: flex;
  justify-content: center;
  margin-bottom: 1.5rem;
}

.hug-circle {
  position: relative;
  width: 150px;
  height: 150px;
  border-radius: 50%;
  border: none;
  background: radial-gradient(circle at 35% 30%, #c86472, var(--wax-burgundy));
  color: #fffdf9;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.2rem;
  box-shadow: 0 10px 28px rgba(155, 59, 72, 0.32);
  transition: transform 0.35s ease, box-shadow 0.35s ease;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
}

.hug-circle.is-holding {
  transform: scale(1.12);
  box-shadow: 0 0 0 18px rgba(155, 59, 72, 0.14), 0 0 0 36px rgba(155, 59, 72, 0.06);
}

.hug-heart {
  font-size: 2.5rem;
  line-height: 1;
}

.hug-prompt {
  font-family: var(--font-hand);
  font-size: 1.2rem;
}

.hug-message {
  font-size: 0.96rem;
  color: var(--ink-primary);
  min-height: 2.8rem;
  margin-bottom: 0.5rem;
}

.hug-counter {
  font-size: 0.8rem;
  color: var(--ink-muted);
  font-style: italic;
}

/* Breathe With Me */
.breathe-stage {
  height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1.5rem;
}

.breathe-ring {
  width: 112px;
  height: 112px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(109, 130, 108, 0.25), rgba(109, 130, 108, 0.55));
  border: 2px solid var(--wax-sage);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 4s ease-in-out, background-color 1s ease;
}

.breathe-ring.inhale {
  transform: scale(1.55);
}

.breathe-ring.hold {
  transform: scale(1.55);
}

.breathe-ring.exhale {
  transform: scale(1);
}

.breathe-text {
  font-family: var(--font-hand);
  font-size: 1.35rem;
  color: var(--ink-primary);
}

.primary-pill-btn {
  font-family: var(--font-body);
  font-size: 0.92rem;
  color: #fffdf9;
  background: var(--wax-sage);
  border: none;
  padding: 0.65rem 1.5rem;
  border-radius: 999px;
  cursor: pointer;
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.primary-pill-btn:hover {
  opacity: 0.92;
  transform: translateY(-1px);
}

/* ==========================================================================
   Animations & Responsive
   ========================================================================== */

@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}

@keyframes unfoldIn {
  from {
    opacity: 0;
    transform: translateY(24px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@media (max-width: 600px) {
  .page-wrapper {
    padding: 1.75rem 1rem 3rem;
  }

  .stationery-card {
    padding: 1.75rem 1.25rem 1.45rem;
  }

  .envelope-grid {
    grid-template-columns: 1fr;
    gap: 1.15rem;
  }

  .pinned-note {
    padding: 1.15rem 1.2rem;
  }
}

/* ==========================================================================
   Optional Secret PIN Lock & Quick-Lock Button
   ========================================================================== */

.quick-lock-btn {
  position: fixed;
  top: 14px;
  right: 14px;
  z-index: 40;
  font-family: var(--font-body);
  font-size: 0.78rem;
  color: var(--ink-secondary);
  background: rgba(255, 253, 249, 0.9);
  border: 1px solid var(--border-soft);
  padding: 0.35rem 0.75rem;
  border-radius: 999px;
  cursor: pointer;
  box-shadow: 0 3px 10px rgba(59, 45, 38, 0.08);
  transition: all 0.2s ease;
}

.quick-lock-btn:hover {
  border-color: var(--wax-burgundy);
  color: var(--wax-burgundy);
}

.pin-overlay {
  position: fixed;
  inset: 0;
  z-index: 200;
  background: var(--bg-cream);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
}

.pin-card {
  width: 100%;
  max-width: 340px;
  background: var(--bg-paper);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-lg);
  padding: 2rem 1.5rem 1.75rem;
  text-align: center;
  box-shadow: var(--shadow-soft);
}

.pin-seal {
  width: 52px;
  height: 52px;
  margin: 0 auto 0.9rem;
  border-radius: 50%;
  background: radial-gradient(circle at 32% 30%, #b94e5c, var(--wax-burgundy) 68%, var(--wax-burgundy-dark));
  color: #fffdf9;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.3rem;
  box-shadow: 0 4px 12px rgba(155, 59, 72, 0.25);
}

.pin-title {
  font-family: var(--font-serif);
  font-size: 1.85rem;
  font-weight: 600;
  margin-bottom: 0.25rem;
}

.pin-hint {
  font-size: 0.88rem;
  color: var(--ink-muted);
  margin-bottom: 1.25rem;
}

.pin-dots {
  display: flex;
  justify-content: center;
  gap: 0.7rem;
  margin-bottom: 0.65rem;
}

.pin-dot {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  border: 1.5px solid var(--ink-muted);
  transition: all 0.18s ease;
}

.pin-dot.filled {
  background: var(--wax-burgundy);
  border-color: var(--wax-burgundy);
  transform: scale(1.1);
}

.pin-error {
  font-size: 0.82rem;
  color: var(--wax-burgundy);
  margin-bottom: 0.65rem;
}

.pin-keypad {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.65rem;
  margin-top: 1rem;
}

.pin-key {
  font-family: var(--font-body);
  font-size: 1.15rem;
  color: var(--ink-primary);
  background: var(--bg-cream);
  border: 1px solid var(--border-soft);
  border-radius: var(--radius-sm);
  padding: 0.8rem 0;
  cursor: pointer;
  transition: background 0.15s ease, transform 0.1s ease;
}

.pin-key:hover {
  background: var(--bg-envelope);
}

.pin-key:active {
  transform: scale(0.95);
}

.pin-key-action {
  font-size: 0.88rem;
  color: var(--ink-secondary);
}

.pin-shake {
  animation: shake 0.35s ease;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-8px); }
  40% { transform: translateX(8px); }
  60% { transform: translateX(-6px); }
  80% { transform: translateX(6px); }
}
