(() => {
  "use strict";

  // ---- config ----
  const WHATSAPP_NUMBER = "77076212009"; // халықаралық форматта, "+" белгісіз
  const WHATSAPP_TEXT = "Сәлем! Мен сенімен кездесуге келісемін.";
  const DODGE_DISTANCE = 90; // px
  const DODGE_COOLDOWN = 180; // ms

  const teaseMessages = [
    "Басылмай атр ма?",
    "Нагп басылмай жатр екен ойбу",
    "Стеми калган го онда",
    "Ия дегенді баса сал енді)",
  ];

  // ---- elements ----
  const viewIntro = document.getElementById("view-intro");
  const viewInvite = document.getElementById("view-invite");
  const viewConfirm = document.getElementById("view-confirm");
  const viewGoodbye = document.getElementById("view-goodbye");

  const introBtn = document.getElementById("intro-btn");
  const playArea = document.getElementById("play-area");
  const noBtn = document.getElementById("no-btn");
  const yesBtn = document.getElementById("yes-btn");
  const teaseEl = document.getElementById("tease");
  const whatsappBtn = document.getElementById("whatsapp-btn");

  let isRoaming = false;
  let lastDodge = 0;
  let teaseIndex = -1;

  // ---- generic screen transition (fade out current, fade in next) ----
  function switchView(fromView, toView) {
    fromView.classList.add("fade-out");
    window.setTimeout(() => {
      fromView.classList.add("hidden");
      toView.classList.remove("hidden");
      // force reflow so removing "fade-out" next actually animates in
      void toView.offsetWidth;
      toView.classList.remove("fade-out");
    }, 300);
  }

  // ---- "Жоқ" dodge logic ----
  function showNextTease() {
    teaseIndex = (teaseIndex + 1) % teaseMessages.length;
    teaseEl.classList.remove("show");
    void teaseEl.offsetWidth;
    teaseEl.textContent = teaseMessages[teaseIndex];
    teaseEl.classList.add("show");
  }

  function switchToAbsolute() {
    const btnRect = noBtn.getBoundingClientRect();
    const areaRect = playArea.getBoundingClientRect();
    noBtn.style.left = btnRect.left - areaRect.left + "px";
    noBtn.style.top = btnRect.top - areaRect.top + "px";
    noBtn.classList.add("roaming");
    void noBtn.offsetWidth;
  }

  function dodge() {
    if (!isRoaming) {
      switchToAbsolute();
      isRoaming = true;
    }
    const areaRect = playArea.getBoundingClientRect();
    const btnRect = noBtn.getBoundingClientRect();
    const maxX = Math.max(areaRect.width - btnRect.width, 0);
    const maxY = Math.max(areaRect.height - btnRect.height, 0);
    const newX = Math.random() * maxX;
    const newY = Math.random() * maxY;
    noBtn.style.left = newX + "px";
    noBtn.style.top = newY + "px";
    showNextTease();
  }

  function maybeDodge(clientX, clientY) {
    const now = Date.now();
    if (now - lastDodge < DODGE_COOLDOWN) return;
    const rect = noBtn.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dist = Math.hypot(clientX - cx, clientY - cy);
    if (dist < DODGE_DISTANCE) {
      lastDodge = now;
      dodge();
    }
  }

  document.addEventListener("mousemove", (e) => {
    maybeDodge(e.clientX, e.clientY);
  });

  document.addEventListener(
    "touchmove",
    (e) => {
      const t = e.touches[0];
      if (t) maybeDodge(t.clientX, t.clientY);
    },
    { passive: true }
  );

  noBtn.addEventListener("mouseenter", dodge);
  noBtn.addEventListener(
    "touchstart",
    (e) => {
      e.preventDefault();
      dodge();
    },
    { passive: false }
  );
  noBtn.addEventListener("click", (e) => {
    e.preventDefault();
    dodge();
  });

  // ---- screen 1 -> 2: intro ----
  introBtn.addEventListener("click", () => {
    switchView(viewIntro, viewInvite);
  });

  // ---- screen 2 -> 3: "Иә" ----
  yesBtn.addEventListener("click", () => {
    fetch("/api/agree", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ts: Date.now() })
    }).catch(() => {
      /* серверсіз (статикалық) режимде тыныш жіберіледі */
    });

    switchView(viewInvite, viewConfirm);
  });

  // ---- screen 3 -> 4: WhatsApp-қа шығып, қайта оралғанда ----
  let awaitingReturn = false;
  let hasLeftTab = false;

  function triggerGoodbye() {
    if (!awaitingReturn) return;
    awaitingReturn = false;
    hasLeftTab = false;
    switchView(viewConfirm, viewGoodbye);
  }

  document.addEventListener("visibilitychange", () => {
    if (!awaitingReturn) return;
    if (document.visibilityState === "hidden") {
      hasLeftTab = true;
    } else if (document.visibilityState === "visible" && hasLeftTab) {
      triggerGoodbye();
    }
  });

  window.addEventListener("blur", () => {
    if (awaitingReturn) hasLeftTab = true;
  });

  window.addEventListener("focus", () => {
    if (awaitingReturn && hasLeftTab) triggerGoodbye();
  });

  whatsappBtn.addEventListener("click", () => {
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(WHATSAPP_TEXT)}`;
    awaitingReturn = true;
    hasLeftTab = false;
    window.open(url, "_blank");
  });
})();
