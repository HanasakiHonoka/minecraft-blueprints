(function () {
  const saved = localStorage.getItem("mc-bp-theme");
  if (saved === "light") {
    document.documentElement.classList.add("light");
  }

  const currentScript = document.currentScript || document.querySelector('script[src*="assets/nav.js"]');
  const srcAttr = currentScript ? currentScript.getAttribute("src") || "" : "";
  const rootPrefix = srcAttr.replace(/assets\/nav\.js.*$/, "") || "./";

  const pathNorm = window.location.pathname.replace(/\\/g, "/");
  const fileName = pathNorm.split("/").pop() || "index.html";
  const isTool = fileName === "gadget-tool.html";
  const isViewer = fileName === "viewer3d.html";
  const isBlueprint = pathNorm.includes("/blueprints/");
  const isGuide = pathNorm.includes("/guides/");
  const isHome = !isTool && !isViewer && !isBlueprint && !isGuide;

  const bpToId = {
    "fissile_fuel_blueprint.html": "mek-fissile-fuel-11x7",
    "compact_fissile_fuel_4x3.html": "mek-compact-fuel-4x3",
    "compact_fuel_and_hdpe_6x3.html": "mek-fuel-hdpe-6x3",
    "endgame_11x11_masterplan.html": "mek-endgame-11x11-masterplan",
    "insanite_13x13_masterplan.html": "er-insanite-13x13-factory"
  };
  const current3dHref = bpToId[fileName]
    ? `${rootPrefix}viewer3d.html?id=${bpToId[fileName]}`
    : `${rootPrefix}viewer3d.html`;

  function renderNav() {
    const mount = document.getElementById("site-nav");
    if (!mount) return;
    const isLight = document.documentElement.classList.contains("light");

    const navItems = [
      { href: rootPrefix + "index.html", label: "🏠 全部", active: isHome && !location.hash },
      { href: rootPrefix + "index.html#type=multiblock", label: "🏛️ 多方块结构", active: location.hash === "#type=multiblock" },
      { href: rootPrefix + "index.html#type=diagram", label: "📐 机器布局", active: isBlueprint || location.hash === "#type=diagram" },
      { href: rootPrefix + "index.html#type=gadget", label: "🏗️ 建筑小帮手", active: location.hash === "#type=gadget" },
      { href: rootPrefix + "index.html#type=guide", label: "📖 发展纪要", active: isGuide || location.hash === "#type=guide" },
      { href: current3dHref, label: "🧊 3D 预览器", active: isViewer },
      { href: rootPrefix + "gadget-tool.html", label: "➕ 录入助手", active: isTool }
    ];

    mount.innerHTML = `
      <nav style="background:var(--card);border-bottom:1px solid var(--border);" class="sticky top-0 z-50 backdrop-blur">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap">
            <a href="${rootPrefix}index.html" class="font-bold text-sm tracking-tight mr-2.5 flex items-center gap-1.5" style="color:var(--foreground);text-decoration:none;">
              <span>🧱</span><span>MC 模组蓝图库</span>
            </a>
            ${navItems.map(item => {
              const style = item.active
                ? "background:var(--primary);color:var(--primary-foreground);font-weight:700;"
                : "color:var(--muted-foreground);";
              return `<a href="${item.href}" class="px-2.5 py-1 rounded-md text-xs transition-colors" style="${style}text-decoration:none;">${item.label}</a>`;
            }).join("")}
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${isBlueprint ? `<a href="${current3dHref}" class="px-2.5 py-1 rounded-md text-xs font-semibold" style="background:var(--primary);color:var(--primary-foreground);text-decoration:none;">🧊 切到 3D 视角</a>` : ""}
            <button id="theme-toggle-btn" type="button" class="px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer" style="background:var(--background);border-color:var(--border);color:var(--foreground);">
              ${isLight ? "🌙 深色" : "☀️ 浅色"}
            </button>
          </div>
        </div>
      </nav>
    `;

    const btn = document.getElementById("theme-toggle-btn");
    if (btn) {
      btn.onclick = () => {
        const nowLight = document.documentElement.classList.toggle("light");
        localStorage.setItem("mc-bp-theme", nowLight ? "light" : "dark");
        renderNav();
      };
    }
  }

  window.addEventListener("hashchange", renderNav);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderNav);
  } else {
    renderNav();
  }
})();
