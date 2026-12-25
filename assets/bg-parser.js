// Lightweight zero-dependency parser + 3D voxel decoder for Building Gadgets 1 & 2
window.BGParser = (function () {
  const COLOR_RULES = [
    [/deepslate|blackstone|basalt|obsidian/, "#334155"],
    [/smooth_stone|stone_brick|cobble|andesite|stone/, "#94a3b8"],
    [/quartz|diorite|calcite|white|snow|iron_block/, "#e2e8f0"],
    [/glass|pane|ice/, "#38bdf8"],
    [/lantern|glowstone|shroomlight|lamp|torch/, "#facc15"],
    [/oak|spruce|birch|wood|plank|log|barrel|chest/, "#b45309"],
    [/brick|terracotta|copper|granite/, "#c2410c"],
    [/leaves|grass|moss|emerald|green|lime/, "#22c55e"],
    [/water|prismarine|lapis|blue|cyan/, "#0ea5e9"],
    [/redstone|red|nether|crimson/, "#ef4444"],
    [/gold|brass|yellow|sand/, "#eab308"],
    [/purple|amethyst|purpur|magenta/, "#a855f7"],
    [/steel|casing|machine|mekanism|pipe/, "#64748b"]
  ];

  function blockColor(blockId) {
    const id = (blockId || "").toLowerCase();
    for (const [re, col] of COLOR_RULES) {
      if (re.test(id)) return col;
    }
    // Deterministic HSL fallback for any modded block
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
    return `hsl(${h}, 55%, 52%)`;
  }

  function shortBlockName(blockId) {
    if (!blockId) return "?";
    const part = blockId.includes(":") ? blockId.split(":")[1] : blockId;
    return part.replace(/_/g, " ");
  }

  function isTransparent(blockId) {
    return /glass|pane|ice|water|leaves/i.test(blockId || "");
  }

  function parse(rawText) {
    const text = (rawText || "").trim();
    const result = {
      format: "通用蓝图文本",
      name: "",
      dimensions: "",
      sizeX: 0,
      sizeY: 0,
      sizeZ: 0,
      totalBlocks: 0,
      materials: [], // [{ id, name, count, color }]
      voxels: [],    // [{ x, y, z, id, name, short, color, alpha, shape }]
      charLength: text.length,
      validJson: false
    };
    if (!text) return result;

    let obj = null;
    try {
      obj = JSON.parse(text);
      result.validJson = true;
    } catch (_) {
      return result;
    }

    if (obj && typeof obj === "object") {
      if (typeof obj.name === "string") result.name = obj.name;

      // Building Gadgets 2 format (MC 1.20+): BlockPos.betweenClosedStream(AABB(startpos, endpos))
      // Vanilla BlockPos.betweenClosed iterates: x fastest, then y, then z slowest
      if (typeof obj.statePosArrayList === "string") {
        result.format = "Building Gadgets 2";
        const snbt = obj.statePosArrayList;

        const startM = snbt.match(/startpos:\s*\{[^}]*X:\s*(-?\d+)[^}]*Y:\s*(-?\d+)[^}]*Z:\s*(-?\d+)/i);
        const endM = snbt.match(/endpos:\s*\{[^}]*X:\s*(-?\d+)[^}]*Y:\s*(-?\d+)[^}]*Z:\s*(-?\d+)/i);
        let sx = 0, sy = 0, sz = 0;
        if (startM && endM) {
          sx = Math.abs(parseInt(endM[1], 10) - parseInt(startM[1], 10)) + 1;
          sy = Math.abs(parseInt(endM[2], 10) - parseInt(startM[2], 10)) + 1;
          sz = Math.abs(parseInt(endM[3], 10) - parseInt(startM[3], 10)) + 1;
          result.sizeX = sx;
          result.sizeY = sy;
          result.sizeZ = sz;
          result.dimensions = `${sx}×${sy}×${sz}`;
        }

        const mapSection = snbt.match(/blockstatemap:\s*\[([\s\S]*?)\]\s*,/);
        const palette = [];
        if (mapSection) {
          const nameRegex = /Name:\s*"([^"]+)"/g;
          let m;
          while ((m = nameRegex.exec(mapSection[1])) !== null) {
            palette.push(m[1]);
          }
        }

        const listSection = snbt.match(/statelist:\s*\[I;\s*([0-9,\s-]+)\]/);
        if (palette.length > 0 && listSection) {
          const counts = new Map();
          const nums = listSection[1].split(",");
          const canDecode3D = sx > 0 && sy > 0 && sz > 0 && nums.length === sx * sy * sz;

          for (let idx = 0; idx < nums.length; idx++) {
            const pIdx = parseInt(nums[idx].trim(), 10);
            if (Number.isNaN(pIdx) || !palette[pIdx]) continue;
            const blk = palette[pIdx];
            if (blk === "minecraft:air" || blk === "minecraft:cave_air" || blk === "minecraft:void_air") continue;

            counts.set(blk, (counts.get(blk) || 0) + 1);
            result.totalBlocks++;

            if (canDecode3D) {
              const x = idx % sx;
              const rem = Math.floor(idx / sx);
              const y = rem % sy;
              const z = Math.floor(rem / sy);
              result.voxels.push({
                x, y, z,
                id: blk,
                name: shortBlockName(blk),
                short: "",
                color: blockColor(blk),
                alpha: isTransparent(blk) ? 0.58 : 1,
                shape: "cube",
                category: blk
              });
            }
          }

          result.materials = Array.from(counts.entries())
            .map(([id, count]) => ({ id, name: id, count, color: blockColor(id) }))
            .sort((a, b) => b.count - a.count);
        } else if (palette.length > 0) {
          result.materials = palette
            .filter(b => b !== "minecraft:air" && b !== "minecraft:cave_air")
            .map(id => ({ id, name: id, count: null, color: blockColor(id) }));
        }
        return result;
      }

      // Building Gadgets 1 format
      if (obj.header && typeof obj.header === "object") {
        result.format = "Building Gadgets 1";
        if (obj.header.name) result.name = obj.header.name;
        const bb = obj.header.bounding_box;
        if (bb && typeof bb.max_x === "number" && typeof bb.min_x === "number") {
          result.sizeX = Math.abs(bb.max_x - bb.min_x) + 1;
          result.sizeY = Math.abs(bb.max_y - bb.min_y) + 1;
          result.sizeZ = Math.abs(bb.max_z - bb.min_z) + 1;
          result.dimensions = `${result.sizeX}×${result.sizeY}×${result.sizeZ}`;
        }
        const entries = obj.header.material_list && obj.header.material_list.root_entry;
        if (Array.isArray(entries)) {
          const mats = [];
          for (const e of entries) {
            const id = (e.item_type && (e.item_type.id || e.item_type.name)) || e.name || "";
            const count = typeof e.count === "number" ? e.count : null;
            if (id) {
              mats.push({ id, name: id, count, color: blockColor(id) });
              if (count) result.totalBlocks += count;
            }
          }
          result.materials = mats.sort((a, b) => (b.count || 0) - (a.count || 0));
        }
        return result;
      }

      result.format = "JSON 蓝图数据";
    }

    return result;
  }

  return { parse, blockColor, shortBlockName };
})();
