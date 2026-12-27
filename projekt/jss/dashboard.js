(function () {
    const $ = (id) => document.getElementById(id);
  

    function formatMinutes(mins) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      return h ? `${h}h ${m}m` : `${m}m`;
    }
  
    function plural(n, word) {
      return `${n} ${word}${n === 1 ? "" : "s"}`;
    }
  
    function startOfWeek() {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); // back to Monday
      return d;
    }
  
    
    function streaks(dateStrings) {
      const set = new Set(dateStrings);
  
      
      const day = new Date();
      if (!set.has(dateKey(day))) day.setDate(day.getDate() - 1);
      let current = 0;
      while (set.has(dateKey(day))) {
        current++;
        day.setDate(day.getDate() - 1);
      }
  
    
      const sorted = [...set].sort();
      let best = 0;
      let run = 0;
      let prev = null;
      sorted.forEach((str) => {
        const [y, m, d] = str.split("-").map(Number);
        const cur = new Date(y, m - 1, d);
        run = prev && Math.round((cur - prev) / 86400000) === 1 ? run + 1 : 1;
        best = Math.max(best, run);
        prev = cur;
      });
  
      return { current, best };
    }
  
    // ========== Render ==========
    function render() {
      const habits = loadData("habits", []);
      const completions = loadData("completions", {});
      const notes = loadData("notes", []);
      const focusLog = loadData("focusLog", []);
      const today = dateKey();
  
      // --- header ---
      const hour = new Date().getHours();
      const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
      $("dash-greeting").textContent = greeting;
      $("dash-date").textContent = new Date().toLocaleDateString(undefined, {
        weekday: "long",
        month: "long",
        day: "numeric",
      });
  
      
      const doneToday = habits.filter((h) => (completions[h.id] || []).includes(today)).length;
      $("dash-habits").textContent = `${doneToday}/${habits.length}`;
      $("dash-habits-sub").textContent = !habits.length
        ? "No habits yet"
        : doneToday === habits.length
        ? "All done today 🎉"
        : `${habits.length - doneToday} left to go`;
  
      // streak
      const activeDays = new Set();
      habits.forEach((h) => (completions[h.id] || []).forEach((d) => activeDays.add(d)));
      const s = streaks([...activeDays]);
      $("dash-streak").textContent = plural(s.current, "day");
      $("dash-streak-sub").textContent = `Best: ${plural(s.best, "day")}`;
  
      //  fokus
      const todays = focusLog.filter((x) => x.date === today);
      const todayMinutes = todays.reduce((sum, x) => sum + x.minutes, 0);
      $("dash-focus").textContent = formatMinutes(todayMinutes);
      $("dash-focus-sub").textContent = plural(todays.length, "session");
  
      // anteck
      const weekStart = startOfWeek().getTime();
      const thisWeek = notes.filter((n) => n.createdAt >= weekStart);
      const journalCount = thisWeek.filter((n) => n.type === "journal").length;
      $("dash-notes").textContent = thisWeek.length;
      $("dash-notes-sub").textContent = plural(journalCount, "journal entry").replace("entrys", "entries");
  
      
      const chart = $("weekly-chart");
      chart.innerHTML = "";
      const names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
      const day = startOfWeek();
      const minutesPerDay = names.map(() => {
        const key = dateKey(day);
        const mins = focusLog.filter((x) => x.date === key).reduce((sum, x) => sum + x.minutes, 0);
        day.setDate(day.getDate() + 1);
        return mins;
      });
      const maxMinutes = Math.max(1, ...minutesPerDay);
  
      minutesPerDay.forEach((mins, i) => {
        const bar = document.createElement("div");
        bar.className = "bar";
        bar.style.setProperty("--h", `${(mins / maxMinutes) * 100}%`);
        bar.title = formatMinutes(mins);
        const label = document.createElement("span");
        label.textContent = names[i];
        bar.append(label);
        chart.append(bar);
      });
  
      // --- nylign journal ---
      const journals = notes
        .filter((n) => n.type === "journal")
        .sort((a, b) => b.updatedAt - a.updatedAt);
      if (journals.length) {
        $("journal-title").textContent = journals[0].title || "Untitled";
        $("journal-preview").textContent = journals[0].body.slice(0, 90) || "No content yet";
      } else {
        $("journal-title").textContent = "No journal entries yet";
        $("journal-preview").textContent = "Create a note and switch its type to Journal.";
      }
    }
  
    document.addEventListener("data-changed", render);
    render();
  })();