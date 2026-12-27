(function () {

    const addBtn = document.getElementById("add-habit-btn");
    const form = document.getElementById("habit-form");
    const nameInput = document.getElementById("habit-name");
    const cancelBtn = document.getElementById("cancel-habit-btn");
    const listEl = document.getElementById("habit-list");
    const emptyEl = document.getElementById("habit-empty");
    const heatmapEl = document.getElementById("heatmap");
    const statToday = document.getElementById("stat-today");
    const statBest = document.getElementById("stat-best");
    const statWeek = document.getElementById("stat-week");
  
    let habits = loadData("habits", []);
    let completions = loadData("completions", {});
  
    function persist() {
      saveData("habits", habits);
      saveData("completions", completions);
      document.dispatchEvent(new Event("data-changed"));
    }
  
    function getStreak(habitId) {
      const done = new Set(completions[habitId] || []);
      const day = new Date();
      if (!done.has(dateKey(day))) day.setDate(day.getDate() - 1);
      let streak = 0;
      while (done.has(dateKey(day))) {
        streak++;
        day.setDate(day.getDate() - 1);
      }
      return streak;
    }
  
  
    function getBestStreak(habitId) {
      const dates = [...(completions[habitId] || [])].sort();
      let best = 0;
      let run = 0;
      let prev = null;
      dates.forEach((str) => {
        const [y, m, d] = str.split("-").map(Number);
        const cur = new Date(y, m - 1, d);
        if (prev && Math.round((cur - prev) / 86400000) === 1) {
          run++;
        } else {
          run = 1;
        }
        best = Math.max(best, run);
        prev = cur;
      });
      return best;
    }


  function getBestStreak(habitId) {
    const dates = [...(completions[habitId] || [])].sort();
    let best = 0;
    let run = 0;
    let prev = null;
    dates.forEach((str) => {
      const [y, m, d] = str.split("-").map(Number);
      const cur = new Date(y, m - 1, d);
      if (prev && Math.round((cur - prev) / 86400000) === 1) {
        run++;
      } else {
        run = 1;
      }
      best = Math.max(best, run);
      prev = cur;
    });
    return best;
  }

 
  function toggleToday(habitId) {
    const today = dateKey();
    const list = completions[habitId] || [];
    completions[habitId] = list.includes(today)
      ? list.filter((d) => d !== today)
      : [...list, today];
    persist();
    renderAll();
  }

  function deleteHabit(habit) {
    if (!confirm(`Delete "${habit.name}"?`)) return;
    habits = habits.filter((h) => h.id !== habit.id);
    delete completions[habit.id];
    persist();
    renderAll();
  }

 
  function renderHabits() {
    listEl.innerHTML = "";
    emptyEl.hidden = habits.length > 0;
    const today = dateKey();

    habits.forEach((habit) => {
      const li = document.createElement("li");
      li.className = "habit-item";
      li.style.setProperty("--habit-color", habit.color);

      const isDone = (completions[habit.id] || []).includes(today);

      const check = document.createElement("button");
      check.type = "button";
      check.className = "habit-check" + (isDone ? " done" : "");
      check.textContent = "✓";
      check.setAttribute("aria-pressed", String(isDone));
      check.setAttribute("aria-label", `Mark ${habit.name} done for today`);
      check.addEventListener("click", () => toggleToday(habit.id));

      const name = document.createElement("span");
      name.className = "habit-name";
      name.textContent = habit.name; 

      const streak = document.createElement("span");
      streak.className = "habit-streak";
      streak.textContent = `🔥 ${getStreak(habit.id)}`;

      const del = document.createElement("button");
      del.type = "button";
      del.className = "habit-delete";
      del.textContent = "✕";
      del.setAttribute("aria-label", `Delete ${habit.name}`);
      del.addEventListener("click", () => deleteHabit(habit));

      li.append(check, name, streak, del);
      listEl.append(li);
    });
  }

  function renderHeatmap() {
    heatmapEl.innerHTML = "";
    const firstCreated = habits.map((h) => h.createdAt).sort()[0];


    const counts = {};
    habits.forEach((h) => {
      (completions[h.id] || []).forEach((d) => {
        counts[d] = (counts[d] || 0) + 1;
      });
    });

    const today = new Date();
    const mondayOffset = (today.getDay() + 6) % 7;
    const start = new Date(today);
    start.setDate(today.getDate() - mondayOffset - 11 * 7);

    for (let i = 0; i < 12 * 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);

      const cell = document.createElement("div");
      cell.className = "heat-cell";

      if (day > today) {
        cell.style.visibility = "hidden"; 
      } else {
        const key = dateKey(day);
        const count = counts[key] || 0;
        const ratio = habits.length ? count / habits.length : 0;
        if (count > 0) {
          cell.classList.add(ratio <= 1 / 3 ? "l1" : ratio <= 2 / 3 ? "l2" : "l3");
        } else if (firstCreated && key >= firstCreated && key < dateKey(today)) {
          cell.classList.add("missed");
        }
        cell.title = `${key}: ${count}/${habits.length} done`;
      }
      heatmapEl.append(cell);
    }
  }

  function renderStats() {
    const today = dateKey();
    const doneToday = habits.filter((h) => (completions[h.id] || []).includes(today)).length;
    statToday.textContent = `${doneToday}/${habits.length}`;

    const best = Math.max(0, ...habits.map((h) => getBestStreak(h.id)));
    statBest.textContent = `${best} ${best === 1 ? "day" : "days"}`;

    const daysSoFar = ((new Date().getDay() + 6) % 7) + 1;
    let doneThisWeek = 0;
    const d = new Date();
    for (let i = 0; i < daysSoFar; i++) {
      const key = dateKey(d);
      habits.forEach((h) => {
        if ((completions[h.id] || []).includes(key)) doneThisWeek++;
      });
      d.setDate(d.getDate() - 1);
    }
    const possible = habits.length * daysSoFar;
    statWeek.textContent = possible ? `${Math.round((doneThisWeek / possible) * 100)}%` : "0%";
  }

  function renderAll() {
    renderHabits();
    renderHeatmap();
    renderStats();
  }


  addBtn.addEventListener("click", () => {
    form.hidden = false;
    nameInput.focus();
  });

  cancelBtn.addEventListener("click", () => {
    form.hidden = true;
    form.reset();
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault(); 
    const name = nameInput.value.trim();
    if (!name) return;

    habits.push({
      id: crypto.randomUUID(),
      name,
      color: document.getElementById("habit-color").value,
      createdAt: dateKey(),
    });
    persist();
    form.reset();
    form.hidden = true;
    renderAll();
  });

  renderAll();
})();