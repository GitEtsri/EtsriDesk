(function () {
    // ========== Elements ==========
    const newBtn = document.getElementById("new-note-btn");
    const searchInput = document.getElementById("note-search");
    const filterBtns = document.querySelectorAll(".filter-btn");
    const listEl = document.getElementById("note-list");
    const listEmpty = document.getElementById("note-list-empty");
    const editor = document.getElementById("note-editor");
    const placeholder = document.getElementById("note-placeholder");
    const typeSelect = document.getElementById("note-type");
    const pinBtn = document.getElementById("note-pin");
    const delBtn = document.getElementById("note-delete");
    const titleInput = document.getElementById("note-title");
    const moodRow = document.getElementById("mood-row");
    const tagsInput = document.getElementById("note-tags");
    const bodyInput = document.getElementById("note-body");
    const wordsEl = document.getElementById("note-words");
    const savedEl = document.getElementById("note-saved");
  
    // ========== Data ==========
    // notes: [{ id, type, title, body, tags, mood, pinned, createdAt, updatedAt }]
    // createdAt / updatedAt are timestamps (Date.now())
    const MOODS = ["😄", "🙂", "😐", "🙁", "😢"];
    let notes = loadData("notes", []);
    let currentId = null;
    let filter = "all";
    let query = "";
  
    function persist() {
      saveData("notes", notes);
      document.dispatchEvent(new Event("data-changed"));
    }
  
    function getCurrent() {
      return notes.find((n) => n.id === currentId);
    }
  
    function parseTags(text) {
      return text.split(",").map((t) => t.trim().replace(/^#/, "")).filter(Boolean);
    }
  
    function countWords(text) {
      const t = text.trim();
      return t ? t.split(/\s+/).length : 0;
    }
  
    function formatDate(ts) {
      return new Date(ts).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    }
  
    // ========== List ==========
    function visibleNotes() {
      const q = query.toLowerCase();
      return notes
        .filter((n) => {
          if (filter === "note" && n.type !== "note") return false;
          if (filter === "journal" && n.type !== "journal") return false;
          if (filter === "pinned" && !n.pinned) return false;
          if (!q) return true;
          return (n.title + " " + n.body + " " + n.tags.join(" ")).toLowerCase().includes(q);
        })
        .sort((a, b) => (b.pinned - a.pinned) || (b.updatedAt - a.updatedAt));
    }
  
    function renderList() {
      listEl.innerHTML = "";
      const items = visibleNotes();
      listEmpty.hidden = items.length > 0;
  
      items.forEach((n) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "note-item" + (n.id === currentId ? " active" : "");
  
        const title = document.createElement("span");
        title.className = "note-item-title";
        title.textContent = (n.pinned ? "📌 " : "") + (n.title || "Untitled");
  
        const preview = document.createElement("span");
        preview.className = "note-item-preview";
        preview.textContent = n.body.slice(0, 80) || "No content yet";
  
        const meta = document.createElement("span");
        meta.className = "note-item-meta";
        const kind = n.type === "journal" ? "Journal" + (n.mood ? " " + n.mood : "") : "Note";
        meta.textContent = `${kind} · ${formatDate(n.updatedAt)}`;
  
        btn.append(title, preview, meta);
        btn.addEventListener("click", () => openNote(n.id));
        li.append(btn);
        listEl.append(li);
      });
    }
  
    // ========== Editor ==========
    function renderMood(note) {
      moodRow.hidden = note.type !== "journal";
      moodRow.querySelectorAll(".mood-btn").forEach((b) => {
        b.classList.toggle("selected", b.dataset.mood === note.mood);
      });
    }
  
    function updateStatus(note) {
      wordsEl.textContent = `${countWords(note.body)} words`;
      savedEl.textContent = "Saved";
    }
  
    function renderEditor() {
      const note = getCurrent();
      editor.hidden = !note;
      placeholder.hidden = !!note;
      if (!note) return;
  
      typeSelect.value = note.type;
      titleInput.value = note.title;
      bodyInput.value = note.body;
      tagsInput.value = note.tags.join(", ");
      pinBtn.textContent = note.pinned ? "★ Pinned" : "☆ Pin";
      renderMood(note);
      updateStatus(note);
    }
  
    function renderAll() {
      renderList();
      renderEditor();
    }
  
    function openNote(id) {
      currentId = id;
      renderAll();
    }
  
    // ========== Actions ==========
    function createNote() {
      const now = Date.now();
      const note = {
        id: crypto.randomUUID(),
        type: filter === "journal" ? "journal" : "note",
        title: "",
        body: "",
        tags: [],
        mood: "",
        pinned: false,
        createdAt: now,
        updatedAt: now,
      };
      notes.unshift(note);
      persist();
      openNote(note.id);
      titleInput.focus();
    }
  
    // Saves whatever is in the editor into the current note (runs on every keystroke)
    function updateCurrent() {
      const note = getCurrent();
      if (!note) return;
      note.type = typeSelect.value;
      note.title = titleInput.value;
      note.body = bodyInput.value;
      note.tags = parseTags(tagsInput.value);
      note.updatedAt = Date.now();
      persist();
      renderList();
      renderMood(note);
      updateStatus(note);
    }
  
    function togglePin() {
      const note = getCurrent();
      if (!note) return;
      note.pinned = !note.pinned;
      persist();
      renderAll();
    }
  
    function deleteCurrent() {
      const note = getCurrent();
      if (!note) return;
      if (!confirm(`Delete "${note.title || "Untitled"}"?`)) return;
      notes = notes.filter((n) => n.id !== note.id);
      currentId = null;
      persist();
      renderAll();
    }
  
    // ========== Setup ==========
    MOODS.forEach((m) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "mood-btn";
      b.dataset.mood = m;
      b.textContent = m;
      b.setAttribute("aria-label", `Mood ${m}`);
      b.addEventListener("click", () => {
        const note = getCurrent();
        if (!note) return;
        note.mood = note.mood === m ? "" : m;
        note.updatedAt = Date.now();
        persist();
        renderMood(note);
        renderList();
      });
      moodRow.append(b);
    });
  
    newBtn.addEventListener("click", createNote);
    pinBtn.addEventListener("click", togglePin);
    delBtn.addEventListener("click", deleteCurrent);
  
    titleInput.addEventListener("input", updateCurrent);
    bodyInput.addEventListener("input", updateCurrent);
    tagsInput.addEventListener("input", updateCurrent);
    typeSelect.addEventListener("change", updateCurrent);
  
    searchInput.addEventListener("input", () => {
      query = searchInput.value.trim();
      renderList();
    });
  
    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filter = btn.dataset.filter;
        filterBtns.forEach((b) => b.classList.toggle("active", b === btn));
        renderList();
      });
    });
  
    renderAll();
  })();