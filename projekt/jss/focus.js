(function () {
    // ========== Elements ==========
    const modeBtns = document.querySelectorAll(".mode-btn");
    const displayEl = document.getElementById("timer-display");
    const labelEl = document.getElementById("timer-label");
    const ringEl = document.getElementById("ring-progress");
    const taskInput = document.getElementById("focus-label");
    const startBtn = document.getElementById("focus-start");
    const resetBtn = document.getElementById("focus-reset");
    const skipBtn = document.getElementById("focus-skip");
    const sessionsEl = document.getElementById("focus-sessions");
    const totalEl = document.getElementById("focus-total");
    const setInputs = {
      work: document.getElementById("set-work"),
      short: document.getElementById("set-short"),
      long: document.getElementById("set-long"),
    };
  
    // ========== Data ==========
    // focusSettings: { work, short, long }  (minutes)
    // focusLog:      [{ date: "YYYY-MM-DD", minutes, label }]
    const LABELS = { work: "Work session", short: "Short break", long: "Long break" };
    const RING_LENGTH = 565.49;
  
    let settings = loadData("focusSettings", { work: 25, short: 5, long: 15 });
    let log = loadData("focusLog", []);
  
    let mode = "work";
    let remaining = settings.work * 60; // seconds left while paused
    let endTime = null;                 // real clock time the timer ends (only while running)
    let tick = null;
    let workDone = 0;                   // work sessions finished since the page loaded
  
    function persistLog() {
      saveData("focusLog", log);
      document.dispatchEvent(new Event("data-changed"));
    }
  
    // ========== Timer maths (uses the real clock, so background tabs stay accurate) ==========
    function isRunning() {
      return endTime !== null;
    }
  
    function getRemaining() {
      return isRunning() ? Math.max(0, Math.round((endTime - Date.now()) / 1000)) : remaining;
    }
  
    function total() {
      return settings[mode] * 60;
    }
  
    // ========== Render ==========
    function formatTime(secs) {
      const m = String(Math.floor(secs / 60)).padStart(2, "0");
      const s = String(secs % 60).padStart(2, "0");
      return `${m}:${s}`;
    }
  
    function formatMinutes(mins) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return h ? `${h}h ${m}m` : `${m}m`;
    }
  
    function renderTimer() {
      const secs = getRemaining();
      displayEl.textContent = formatTime(secs);
      labelEl.textContent = LABELS[mode];
      ringEl.style.strokeDashoffset = RING_LENGTH * (1 - secs / total());
      startBtn.textContent = isRunning() ? "Pause" : "Start";
      document.title = isRunning() ? `${formatTime(secs)} · Etsri Desk` : "Etsri Desk";
      modeBtns.forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
    }
  
    function renderStats() {
      const today = dateKey();
      const todays = log.filter((s) => s.date === today);
      sessionsEl.textContent = todays.length;
      totalEl.textContent = formatMinutes(todays.reduce((sum, s) => sum + s.minutes, 0));
    }
  
    // ========== Controls ==========
    function stop() {
      clearInterval(tick);
      tick = null;
      endTime = null;
    }
  
    function start() {
      endTime = Date.now() + remaining * 1000;
      tick = setInterval(update, 250);
      renderTimer();
    }
  
    function pause() {
      remaining = getRemaining();
      stop();
      renderTimer();
    }
  
    function setMode(newMode) {
      stop();
      mode = newMode;
      remaining = total();
      renderTimer();
    }
  
    function beep() {
      try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const osc = ctx.createOscillator();
        osc.frequency.value = 660;
        osc.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.4);
      } catch (err) {
        /* sound is optional */
      }
    }
  
    function finish() {
      stop();
      beep();
      if (mode === "work") {
        log.push({ date: dateKey(), minutes: settings.work, label: taskInput.value.trim() });
        persistLog();
        workDone++;
        renderStats();
        setMode(workDone % 4 === 0 ? "long" : "short");
      } else {
        setMode("work");
      }
    }
  
    function update() {
      if (getRemaining() === 0) finish();
      else renderTimer();
    }
  
    startBtn.addEventListener("click", () => (isRunning() ? pause() : start()));
    resetBtn.addEventListener("click", () => setMode(mode));
    skipBtn.addEventListener("click", () => setMode(mode === "work" ? "short" : "work"));
    modeBtns.forEach((b) => b.addEventListener("click", () => setMode(b.dataset.mode)));
  
    // ========== Settings ==========
    Object.keys(setInputs).forEach((key) => {
      setInputs[key].value = settings[key];
      setInputs[key].addEventListener("change", () => {
        const value = Math.min(180, Math.max(1, Number(setInputs[key].value) || settings[key]));
        setInputs[key].value = value;
        settings[key] = value;
        saveData("focusSettings", settings);
        if (!isRunning() && key === mode) {
          remaining = total();
          renderTimer();
        }
      });
    });
  
    // ========== Start ==========
    renderTimer();
    renderStats();
  })();