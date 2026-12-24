(function () {
  const saved = localStorage.getItem("mc-bp-theme");
  if (saved === "light") {
    document.documentElement.classList.add("light");
  }

  // Detect relative root prefix based on script src attribute so any nesting depth works
  const currentScript = document.currentScript || document.querySelector('script[src*="assets/nav.js"]');
  const srcAttr = currentScript ? currentScript.getAttribute("src") || "" : "";
  const rootPrefix = srcAttr.replace(/assets\/nav\.js.*$/, "") || "./";

  const pathNorm = window.location.pathname.replace(/\\/g, "/");
  const isTool = pathNorm.endsWith("/gadget-tool.html") || pathNorm === "gadget-tool.html";
  const isBlueprint = pathNorm.includes("/blueprints/");
  const isHome = !isTool && !isBlueprint;

  function renderNav() {
    const mount = document.getElementById("site-nav");
    if (!mount) return;
    const isLight = document.documentElement.classList.contains("light");

    const navItems = [
      { href: rootPrefix + "index.html", label: "🏠 全部蓝图", active: isHome && !location.hash },
      { href: rootPrefix + "index.html#type=diagram", label: "📐 机器与产线布局", active: isBlueprint || location.hash === "#type=diagram" },
      { href: rootPrefix + "index.html#type=gadget", label: "🏗️ 建筑小帮手蓝图", active: location.hash === "#type=gadget" },
      { href: rootPrefix + "gadget-tool.html", label: "➕ 录入 / 解析助手", active: isTool }
    ];

    mount.innerHTML = `
      <nav style="background:var(--card);border-bottom:1px solid var(--border);" class="sticky top-0 z-50 backdrop-blur">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap">
            <a href="${rootPrefix}index.html" class="font-bold text-sm tracking-tight mr-3 flex items-center gap-1.5" style="color:var(--foreground);text-decoration:none;">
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
            ${isBlueprint ? `<a href="${rootPrefix}index.html" class="px-2.5 py-1 rounded-md text-xs font-medium border" style="background:var(--background);border-color:var(--border);color:var(--foreground);text-decoration:none;">← 返回列表</a>` : ""}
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
