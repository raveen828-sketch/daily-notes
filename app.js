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
