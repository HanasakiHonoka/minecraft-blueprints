// Lightweight zero-dependency parser for Building Gadgets 1 & 2 blueprint strings
window.BGParser = (function () {
  function parse(rawText) {
    const text = (rawText || "").trim();
    const result = {
      format: "通用蓝图文本",
      name: "",
      dimensions: "",
      totalBlocks: 0,
      materials: [], // [{ name, count }]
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

      // Building Gadgets 2 format: { name, statePosArrayList: "{blockstatemap:[...],endpos:{...},startpos:{...},statelist:[I;...]}" }
      if (typeof obj.statePosArrayList === "string") {
        result.format = "Building Gadgets 2";
        const snbt = obj.statePosArrayList;

        const startM = snbt.match(/startpos:\s*\{[^}]*X:\s*(-?\d+)[^}]*Y:\s*(-?\d+)[^}]*Z:\s*(-?\d+)/i);
        const endM = snbt.match(/endpos:\s*\{[^}]*X:\s*(-?\d+)[^}]*Y:\s*(-?\d+)[^}]*Z:\s*(-?\d+)/i);
        if (startM && endM) {
          const dx = Math.abs(parseInt(endM[1], 10) - parseInt(startM[1], 10)) + 1;
          const dy = Math.abs(parseInt(endM[2], 10) - parseInt(startM[2], 10)) + 1;
          const dz = Math.abs(parseInt(endM[3], 10) - parseInt(startM[3], 10)) + 1;
          result.dimensions = `${dx}×${dy}×${dz}`;
        }

        // Extract blockstatemap entries in index order
        const mapSection = snbt.match(/blockstatemap:\s*\[([\s\S]*?)\]\s*,/);
        const palette = [];
        if (mapSection) {
          const nameRegex = /Name:\s*"([^"]+)"/g;
          let m;
          while ((m = nameRegex.exec(mapSection[1])) !== null) {
            palette.push(m[1]);
          }
        }

        // Extract statelist integer indices to count each block
        const listSection = snbt.match(/statelist:\s*\[I;\s*([0-9,\s-]+)\]/);
        if (palette.length > 0 && listSection) {
          const counts = new Map();
          const nums = listSection[1].split(",");
          for (let i = 0; i < nums.length; i++) {
            const idx = parseInt(nums[i].trim(), 10);
            if (!Number.isNaN(idx) && palette[idx]) {
              const blk = palette[idx];
              if (blk === "minecraft:air" || blk === "minecraft:cave_air" || blk === "minecraft:void_air") continue;
              counts.set(blk, (counts.get(blk) || 0) + 1);
              result.totalBlocks++;
            }
          }
          result.materials = Array.from(counts.entries())
            .map(([name, count]) => ({ name, count }))
            .sort((a, b) => b.count - a.count);
        } else if (palette.length > 0) {
          result.materials = palette
            .filter(b => b !== "minecraft:air" && b !== "minecraft:cave_air")
            .map(name => ({ name, count: null }));
        }
        return result;
      }

      // Building Gadgets 1 format: { header: { name, bounding_box, material_list }, body: ... }
      if (obj.header && typeof obj.header === "object") {
        result.format = "Building Gadgets 1";
        if (obj.header.name) result.name = obj.header.name;
        const bb = obj.header.bounding_box;
        if (bb && typeof bb.max_x === "number" && typeof bb.min_x === "number") {
          const dx = Math.abs(bb.max_x - bb.min_x) + 1;
          const dy = Math.abs(bb.max_y - bb.min_y) + 1;
          const dz = Math.abs(bb.max_z - bb.min_z) + 1;
          result.dimensions = `${dx}×${dy}×${dz}`;
        }
        const entries = obj.header.material_list && obj.header.material_list.root_entry;
        if (Array.isArray(entries)) {
          const mats = [];
          for (const e of entries) {
            const name = (e.item_type && (e.item_type.id || e.item_type.name)) || e.name || "";
            const count = typeof e.count === "number" ? e.count : null;
            if (name) {
              mats.push({ name, count });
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

  return { parse };
})();
