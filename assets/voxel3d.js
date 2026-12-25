// Zero-dependency Interactive 3D Minecraft Voxel Viewer (Pure HTML5 Canvas)
// Features: Orbit drag, zoom, pan, layer slicing (all / build-stack / single-layer),
// hidden-face culling, pipe/cable/cube shapes, N/S/E/W compass, hover & click 3D picking, material highlight.
window.Voxel3DViewer = class Voxel3DViewer {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.onHover = options.onHover || (() => {});
    this.onSelect = options.onSelect || (() => {});

    this.voxels = [];
    this.voxelMap = new Map();
    this.bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 };

    // Camera spherical coordinates
    this.yaw = -Math.PI / 4;      // Horizontal orbit angle
    this.pitch = Math.PI / 5.2;   // Vertical tilt angle
    this.zoom = 1.0;
    this.panX = 0;
    this.panY = 0;

    // Display options
    this.layerMode = "all";       // "all" | "stack" | "single"
    this.activeY = 0;
    this.showLabels = true;
    this.highlightKey = null;     // Highlight all voxels matching category/id

    // Picking & Interaction
    this.hitPolys = [];           // Drawn front-most polygons for exact hit testing
    this.hoveredVoxel = null;
    this.selectedVoxel = null;
    this.dragging = false;
    this.dragMode = "orbit";
    this.dragMoved = false;
    this.lastX = 0;
    this.lastY = 0;

    this._bindEvents();
    this.resize();
  }

  setData(voxels) {
    this.voxels = (voxels || []).map((v, i) => ({
      ...v,
      _uid: i,
      alpha: typeof v.alpha === "number" ? v.alpha : 1,
      shape: v.shape || "cube",
      category: v.category || v.id || v.name || "block"
    }));

    this.voxelMap.clear();
    let minX = Infinity, maxX = -Infinity;
    let minY = Infinity, maxY = -Infinity;
    let minZ = Infinity, maxZ = -Infinity;

    for (const v of this.voxels) {
      this.voxelMap.set(`${v.x},${v.y},${v.z}`, v);
      if (v.x < minX) minX = v.x;
      if (v.x > maxX) maxX = v.x;
      if (v.y < minY) minY = v.y;
      if (v.y > maxY) maxY = v.y;
      if (v.z < minZ) minZ = v.z;
      if (v.z > maxZ) maxZ = v.z;
    }

    if (this.voxels.length === 0) {
      this.bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0 };
    } else {
      this.bounds = { minX, maxX, minY, maxY, minZ, maxZ };
    }

    this.activeY = this.bounds.maxY;
    this.hoveredVoxel = null;
    this.selectedVoxel = null;
    this.highlightKey = null;
    this.resetCamera();
  }

  resetCamera(preset = "iso") {
    if (preset === "top") {
      this.yaw = 0;
      this.pitch = Math.PI / 2 - 0.04;
    } else if (preset === "front") {
      this.yaw = 0;
      this.pitch = 0.22;
    } else if (preset === "side") {
      this.yaw = -Math.PI / 2;
      this.pitch = 0.22;
    } else {
      this.yaw = -Math.PI / 4;
      this.pitch = Math.PI / 5.2;
    }
    this.panX = 0;
    this.panY = 0;
    this.zoom = 1.0;
    this.render();
  }

  setLayer(mode, y) {
    this.layerMode = mode;
    if (typeof y === "number") this.activeY = y;
    this.render();
  }

  setShowLabels(show) {
    this.showLabels = !!show;
    this.render();
  }

  setHighlight(categoryKey) {
    this.highlightKey = this.highlightKey === categoryKey ? null : categoryKey;
    this.render();
  }

  resize() {
    const rect = this.canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(280, Math.floor(rect.width));
    const h = Math.max(300, Math.floor(rect.height));
    this.canvas.width = w * dpr;
    this.canvas.height = h * dpr;
    this.canvas.style.width = w + "px";
    this.canvas.style.height = h + "px";
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
    this.render();
  }

  _bindEvents() {
    const c = this.canvas;
    c.addEventListener("contextmenu", e => e.preventDefault());

    c.addEventListener("pointerdown", e => {
      c.setPointerCapture(e.pointerId);
      this.dragging = true;
      this.dragMoved = false;
      this.dragMode = (e.button === 2 || e.shiftKey) ? "pan" : "orbit";
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    c.addEventListener("pointermove", e => {
      const rect = c.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;

      if (this.dragging) {
        const dx = e.clientX - this.lastX;
        const dy = e.clientY - this.lastY;
        if (Math.abs(dx) > 2 || Math.abs(dy) > 2) this.dragMoved = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;

        if (this.dragMode === "orbit") {
          this.yaw -= dx * 0.009;
          this.pitch = Math.max(-Math.PI / 2 + 0.06, Math.min(Math.PI / 2 - 0.04, this.pitch + dy * 0.008));
        } else {
          this.panX += dx;
          this.panY += dy;
        }
        this.render();
        return;
      }

      const hit = this._pick(mx, my);
      if (hit !== this.hoveredVoxel) {
        this.hoveredVoxel = hit;
        c.style.cursor = hit ? "pointer" : "grab";
        this.onHover(hit);
        this.render();
      }
    });

    const endDrag = e => {
      if (!this.dragging) return;
      this.dragging = false;
      if (!this.dragMoved) {
        const rect = c.getBoundingClientRect();
        const hit = this._pick(e.clientX - rect.left, e.clientY - rect.top);
        this.selectedVoxel = hit;
        this.onSelect(hit);
        this.render();
      }
    };
    c.addEventListener("pointerup", endDrag);
    c.addEventListener("pointercancel", () => { this.dragging = false; });

    c.addEventListener("wheel", e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      this.zoom = Math.max(0.35, Math.min(5.0, this.zoom * factor));
      this.render();
    }, { passive: false });

    window.addEventListener("resize", () => this.resize());
  }

  // Project 3D world point (wx, wy, wz) into camera space & 2D screen space
  _project(wx, wy, wz, cx, cy, cz, scale) {
    const x = wx - cx;
    const y = wy - cy;
    const z = wz - cz;

    const cosY = Math.cos(this.yaw), sinY = Math.sin(this.yaw);
    const cosP = Math.cos(this.pitch), sinP = Math.sin(this.pitch);

    // Rotate around Y (yaw)
    const rx = x * cosY - z * sinY;
    const rz1 = x * sinY + z * cosY;

    // Rotate around X (pitch)
    const ry = y * cosP - rz1 * sinP;
    const rz = y * sinP + rz1 * cosP;

    // Subtle perspective for depth feel without distorting block alignment
    const persp = 1 / (1 - rz * 0.012);
    const sx = this.width * 0.5 + this.panX + rx * scale * persp;
    const sy = this.height * 0.52 + this.panY - ry * scale * persp;

    return { sx, sy, depth: rz };
  }

  _shadeColor(hexOrHsl, factor) {
    // Fast RGB shade helper supporting #rrggbb and hsl()
    if (!hexOrHsl) return "#64748b";
    if (hexOrHsl.startsWith("#") && hexOrHsl.length === 7) {
      const r = Math.min(255, Math.max(0, Math.round(parseInt(hexOrHsl.slice(1, 3), 16) * factor)));
      const g = Math.min(255, Math.max(0, Math.round(parseInt(hexOrHsl.slice(3, 5), 16) * factor)));
      const b = Math.min(255, Math.max(0, Math.round(parseInt(hexOrHsl.slice(5, 7), 16) * factor)));
      return `rgb(${r},${g},${b})`;
    }
    const m = hexOrHsl.match(/hsl\((\d+),\s*(\d+)%,\s*(\d+)%\)/);
    if (m) {
      const l = Math.min(90, Math.max(12, Math.round(parseInt(m[3], 10) * factor)));
      return `hsl(${m[1]},${m[2]}%,${l}%)`;
    }
    return hexOrHsl;
  }

  _pointInPoly(px, py, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i].sx, yi = pts[i].sy;
      const xj = pts[j].sx, yj = pts[j].sy;
      const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  _pick(mx, my) {
    // Search in reverse draw order (front-most first)
    for (let i = this.hitPolys.length - 1; i >= 0; i--) {
      const hp = this.hitPolys[i];
      if (this._pointInPoly(mx, my, hp.pts)) return hp.voxel;
    }
    return null;
  }

  render() {
    const ctx = this.ctx;
    if (!ctx) return;

    const isLight = document.documentElement.classList.contains("light");
    ctx.clearRect(0, 0, this.width, this.height);

    // Subtle canvas background
    ctx.fillStyle = isLight ? "#f1f5f9" : "#0b1220";
    ctx.fillRect(0, 0, this.width, this.height);

    if (this.voxels.length === 0) {
      ctx.fillStyle = isLight ? "#64748b" : "#94a3b8";
      ctx.font = "13px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("暂无可渲染的 3D 方块数据", this.width / 2, this.height / 2);
      return;
    }

    const { minX, maxX, minY, maxY, minZ, maxZ } = this.bounds;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const cz = (minZ + maxZ) / 2;
    const span = Math.max(maxX - minX + 1, maxY - minY + 1, maxZ - minZ + 1, 3);
    const scale = (Math.min(this.width, this.height) * 0.62 / span) * this.zoom;

    // 1. Draw subtle reference floor grid & N/S/E/W compass at minY (or activeY in single mode)
    const gridY = (this.layerMode === "single" ? this.activeY : minY) - 0.5;
    ctx.save();
    ctx.strokeStyle = isLight ? "rgba(100,116,139,0.22)" : "rgba(148,163,184,0.16)";
    ctx.lineWidth = 1;
    for (let gx = minX; gx <= maxX + 1; gx++) {
      const a = this._project(gx - 0.5, gridY, minZ - 0.5, cx, cy, cz, scale);
      const b = this._project(gx - 0.5, gridY, maxZ + 0.5, cx, cy, cz, scale);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }
    for (let gz = minZ; gz <= maxZ + 1; gz++) {
      const a = this._project(minX - 0.5, gridY, gz - 0.5, cx, cy, cz, scale);
      const b = this._project(maxX + 0.5, gridY, gz - 0.5, cx, cy, cz, scale);
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    }

    // Compass labels (Minecraft coordinates: -Z = North, +Z = South, -X = West, +X = East)
    const compassPts = [
      { label: "北 N (-Z)", x: cx, z: minZ - 1.35, color: "#ef4444" },
      { label: "南 S (+Z)", x: cx, z: maxZ + 1.35, color: "#38bdf8" },
      { label: "西 W (-X)", x: minX - 1.45, z: cz, color: "#94a3b8" },
      { label: "东 E (+X)", x: maxX + 1.45, z: cz, color: "#94a3b8" }
    ];
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const cp of compassPts) {
      const p = this._project(cp.x, gridY, cp.z, cx, cy, cz, scale);
      ctx.fillStyle = cp.color;
      ctx.fillText(cp.label, p.sx, p.sy);
    }
    ctx.restore();

    // 2. Filter visible voxels according to layerMode
    const visible = [];
    const visibleSet = new Set();
    for (const v of this.voxels) {
      if (this.layerMode === "single" && v.y !== this.activeY) continue;
      if (this.layerMode === "stack" && v.y > this.activeY) continue;
      visible.push(v);
      if (v.shape === "cube" && v.alpha >= 0.99 && !(this.layerMode === "stack" && v.y < this.activeY)) {
        visibleSet.add(`${v.x},${v.y},${v.z}`);
      }
    }

    // Camera forward vector (pointing from scene toward camera)
    const cosY = Math.cos(this.yaw), sinY = Math.sin(this.yaw);
    const cosP = Math.cos(this.pitch), sinP = Math.sin(this.pitch);
    const camDirX = sinY * cosP;
    const camDirY = sinP;
    const camDirZ = cosY * cosP;

    // Sort back-to-front by projection onto camera view vector (exact painter's order for axis-aligned voxel grid!)
    visible.sort((a, b) => {
      const da = a.x * camDirX + a.y * camDirY + a.z * camDirZ;
      const db = b.x * camDirX + b.y * camDirY + b.z * camDirZ;
      return da - db;
    });

    // Face definitions (normal, 4 corners in [-0.5, 0.5], shade multiplier)
    const FACES = [
      { n: [0, 1, 0],  c: [[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]],  shade: 1.14, isTop: true },
      { n: [0, -1, 0], c: [[-1,-1,1],[1,-1,1],[1,-1,-1],[-1,-1,-1]], shade: 0.62 },
      { n: [1, 0, 0],  c: [[1,-1,-1],[1,1,-1],[1,1,1],[1,-1,1]],  shade: 0.80 },
      { n: [-1, 0, 0], c: [[-1,-1,1],[-1,1,1],[-1,1,-1],[-1,-1,-1]], shade: 0.88 },
      { n: [0, 0, 1],  c: [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],  shade: 0.95 },
      { n: [0, 0, -1], c: [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]], shade: 0.74 }
    ];

    this.hitPolys = [];
    const outlineNormal = isLight ? "rgba(15,23,42,0.35)" : "rgba(15,23,42,0.65)";

    for (const v of visible) {
      const isGhostBelow = this.layerMode === "stack" && v.y < this.activeY;
      const isDimmedByFilter = this.highlightKey && v.category !== this.highlightKey;
      const isHovered = this.hoveredVoxel === v;
      const isSelected = this.selectedVoxel === v;

      let alpha = v.alpha;
      if (isGhostBelow) alpha *= 0.24;
      if (isDimmedByFilter) alpha *= 0.14;
      if (isHovered || isSelected) alpha = Math.max(alpha, 0.95);

      // Half-extents based on shape (pipe & cable look sleeker so machines stand out!)
      let hx = 0.48, hy = 0.48, hz = 0.48;
      if (v.shape === "pipe") { hx = 0.24; hy = 0.24; hz = 0.24; }
      else if (v.shape === "cable") { hx = 0.17; hy = 0.14; hz = 0.17; }
      else if (v.shape === "chest") { hx = 0.42; hy = 0.42; hz = 0.42; }

      let topCenter = null;

      for (const f of FACES) {
        // Backface culling
        const dot = f.n[0] * camDirX + f.n[1] * camDirY + f.n[2] * camDirZ;
        if (dot <= 0.001) continue;

        // Neighbor occlusion culling (skip interior faces of solid opaque cubes)
        if (v.shape === "cube" && !isGhostBelow && !isHovered && !isSelected && !this.highlightKey) {
          const nk = `${v.x + f.n[0]},${v.y + f.n[1]},${v.z + f.n[2]}`;
          if (visibleSet.has(nk)) continue;
        }

        const pts = f.c.map(corner =>
          this._project(v.x + corner[0] * hx, v.y + corner[1] * hy, v.z + corner[2] * hz, cx, cy, cz, scale)
        );

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.moveTo(pts[0].sx, pts[0].sy);
        ctx.lineTo(pts[1].sx, pts[1].sy);
        ctx.lineTo(pts[2].sx, pts[2].sy);
        ctx.lineTo(pts[3].sx, pts[3].sy);
        ctx.closePath();

        ctx.fillStyle = this._shadeColor(v.color, isHovered ? f.shade * 1.18 : f.shade);
        ctx.fill();

        if (isSelected) {
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.4;
        } else if (isHovered) {
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2.0;
        } else if (this.highlightKey && v.category === this.highlightKey) {
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 1.6;
        } else {
          ctx.strokeStyle = outlineNormal;
          ctx.lineWidth = v.shape === "cube" ? 0.9 : 0.7;
        }
        ctx.stroke();
        ctx.restore();

        if (!isGhostBelow) {
          this.hitPolys.push({ pts, voxel: v });
        }

        if (f.isTop) {
          topCenter = {
            sx: (pts[0].sx + pts[1].sx + pts[2].sx + pts[3].sx) / 4,
            sy: (pts[0].sy + pts[1].sy + pts[2].sy + pts[3].sy) / 4
          };
        }
      }

      // Draw crisp short label on top face when enabled and zoomed enough
      if (this.showLabels && v.short && topCenter && !isGhostBelow && !isDimmedByFilter && scale >= 20) {
        ctx.save();
        ctx.font = `bold ${Math.min(13, Math.max(11, Math.round(scale * 0.27)))}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "rgba(15,23,42,0.78)";
        ctx.fillText(v.short, topCenter.sx + 0.8, topCenter.sy + 0.8);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(v.short, topCenter.sx, topCenter.sy);
        ctx.restore();
      }
    }
  }
};
