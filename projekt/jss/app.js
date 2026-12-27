
const navButtons = document.querySelectorAll(".nav-btn");
const pages = document.querySelectorAll(".page");
const DEFAULT_PAGE = "dashboard";

function showPage(name) {
  // gå tillbaka till startsidan om namnet ej matchar
  const target = document.getElementById(name);
  if (!target || !target.classList.contains("page")) {
    name = DEFAULT_PAGE;
  }

  // refresghar
  pages.forEach((page) => page.classList.remove("active"));
  navButtons.forEach((btn) => {
    btn.classList.remove("active");
    btn.removeAttribute("aria-current");
  });

  // spara
  document.getElementById(name).classList.add("active");

  const activeBtn = document.querySelector(`.nav-btn[data-page="${name}"]`);
  if (activeBtn) {
    activeBtn.classList.add("active");
    activeBtn.setAttribute("aria-current", "page");
  }
}

// läs 
function showPageFromHash() {
  const name = location.hash.slice(1); 
  showPage(name);
}


navButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    location.hash = btn.dataset.page;
  });
});


window.addEventListener("hashchange", showPageFromHash);


showPageFromHash();

// Theme 
const themeBtn = document.getElementById("theme-toggle");
let theme = loadData("theme", "dark");

function applyTheme(name) {
  document.documentElement.dataset.theme = name;
  themeBtn.querySelector(".nav-icon").textContent = name === "dark" ? "☀" : "☾";
  themeBtn.querySelector(".nav-label").textContent = name === "dark" ? "Light mode" : "Dark mode";
}

applyTheme(theme);

themeBtn.addEventListener("click", () => {
  theme = theme === "dark" ? "light" : "dark";
  applyTheme(theme);
  saveData("theme", theme);
});