(function () {
  const saved = localStorage.getItem("atm9-mek-theme");
  if (saved === "light") {
    document.documentElement.classList.add("light");
  }

  const inSubdir = /\/blueprints\//.test(window.location.pathname.replace(/\\/g, "/"));
  const rootPrefix = inSubdir ? "../" : "./";
  const bpPrefix = inSubdir ? "./" : "./blueprints/";
  const currentFile = window.location.pathname.replace(/\\/g, "/").split("/").pop() || "index.html";

  const links = [
    { file: "index.html", href: rootPrefix + "index.html", label: "首页总览" },
    { file: "fissile_fuel_blueprint.html", href: bpPrefix + "fissile_fuel_blueprint.html", label: "11×7 基础产线" },
    { file: "compact_fissile_fuel_4x3.html", href: bpPrefix + "compact_fissile_fuel_4x3.html", label: "4×3 超紧凑" },
    { file: "compact_fuel_and_hdpe_6x3.html", href: bpPrefix + "compact_fuel_and_hdpe_6x3.html", label: "6×3 联产聚乙烯" },
    { file: "endgame_11x11_masterplan.html", href: bpPrefix + "endgame_11x11_masterplan.html", label: "11×11 终局总规划" }
  ];

  function renderNav() {
    const mount = document.getElementById("site-nav");
    if (!mount) return;
    const isLight = document.documentElement.classList.contains("light");

    mount.innerHTML = `
      <nav style="background:var(--card);border-bottom:1px solid var(--border);" class="sticky top-0 z-50 backdrop-blur">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
            <a href="${rootPrefix}index.html" class="font-bold text-sm tracking-tight mr-2" style="color:var(--foreground);text-decoration:none;">
              ☢️ ATM9 Mekanism 蓝图库
            </a>
            ${links.map(l => {
              const active = currentFile === l.file || (currentFile === "" && l.file === "index.html");
              const style = active
                ? "background:var(--primary);color:var(--primary-foreground);font-weight:700;"
                : "color:var(--muted-foreground);border:1px solid transparent;";
              return `<a href="${l.href}" class="px-2.5 py-1 rounded-md text-xs transition-colors" style="${style}text-decoration:none;">${l.label}</a>`;
            }).join("")}
          </div>
          <button id="theme-toggle-btn" type="button" class="px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer shrink-0" style="background:var(--background);border-color:var(--border);color:var(--foreground);">
            ${isLight ? "🌙 切换深色" : "☀️ 切换浅色"}
          </button>
        </div>
      </nav>
    `;

    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.onclick = () => {
        const nowLight = document.documentElement.classList.toggle("light");
        localStorage.setItem("atm9-mek-theme", nowLight ? "light" : "dark");
        renderNav();
      };
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderNav);
  } else {
    renderNav();
  }
})();
