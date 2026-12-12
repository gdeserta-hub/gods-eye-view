import fs from "node:fs";
import path from "node:path";

const DEFAULT_FIBER_CORRIDORS = [
  { id: "fo-belawan-cls", name: "Koridor Pesisir & CLS Belawan", area: "Medan Utara / Belawan", type: "Submarine / Trunk Landing", status: "Active", latitude: 3.7847, longitude: 98.6914 },
  { id: "fo-medan-metro", name: "Ring Metro Medan Pusat", area: "Medan Petisah / Balai Kota", type: "Metro Backbone", status: "Active", latitude: 3.5925, longitude: 98.6720 },
  { id: "fo-kualanamu-lintas-timur", name: "Koridor Kualanamu – Tebing Tinggi", area: "Deli Serdang – Tebing Tinggi", type: "Intercity Backbone", status: "Active", latitude: 3.5200, longitude: 98.9800 },
  { id: "fo-siantar-toba", name: "Koridor Siantar – Parapat", area: "Pematangsiantar – Danau Toba", type: "Regional Trunk", status: "Active", latitude: 2.8100, longitude: 99.0000 },
  { id: "fo-medan-binjai", name: "Koridor Medan – Binjai", area: "Medan Barat – Binjai", type: "Access / Metro Trunk", status: "Active", latitude: 3.5980, longitude: 98.5750 }
];

async function fetchOsmTelecomSumut() {
  const query = [
    "[out:json][timeout:8];",
    "(",
    "node[\"man_made\"~\"mast|tower|communications_tower\"](1.2,98.3,4.1,99.6);",
    "way[\"communication\"~\"line|cable|fibre\"](1.2,98.3,4.1,99.6);",
    ");",
    "out center 40;"
  ].join("");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 8500);
  try {
    const res = await fetch("https://overpass-api.de/api/interpreter", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: "data=" + encodeURIComponent(query),
      signal: ctrl.signal
    });
    if (!res.ok) return [];
    const json = await res.json();
    const els = Array.isArray(json?.elements) ? json.elements : [];
    return els.slice(0, 25).map((item, idx) => {
      const lat = typeof item.lat === "number" ? item.lat : item.center?.lat;
      const lon = typeof item.lon === "number" ? item.lon : item.center?.lon;
      const tags = item.tags || {};
      const label = tags.name || tags.operator || ("OSM Telecom #" + (idx + 1));
      const kind = tags.communication || tags.man_made || "telecom";
      return {
        id: "osm-" + item.type + "-" + item.id,
        name: label,
        area: "Sumatera Utara (OSM)",
        type: kind,
        status: "Mapped",
        latitude: typeof lat === "number" ? lat : 3.5952,
        longitude: typeof lon === "number" ? lon : 98.6657
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function refreshFiberOptics() {
  const cfgPath = path.resolve(process.cwd(), "config/fiber_sumut.json");
  let baseCorridors = DEFAULT_FIBER_CORRIDORS;
  try {
    if (fs.existsSync(cfgPath)) {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
      if (Array.isArray(parsed?.corridors) && parsed.corridors.length) {
        baseCorridors = parsed.corridors;
      }
    } else {
      fs.writeFileSync(cfgPath, JSON.stringify({ scope: "sumatera-utara", corridors: DEFAULT_FIBER_CORRIDORS }, null, 2));
    }
  } catch {}

  const osmNodes = await fetchOsmTelecomSumut();
  const out = {
    updatedAt: new Date().toISOString(),
    scope: "sumatera-utara",
    corridorCount: baseCorridors.length,
    osmCount: osmNodes.length,
    items: [...baseCorridors, ...osmNodes]
  };
  return out;
}

export function fiberOpticProxy() {
  let cache = null;
  let cachedAt = 0;
  return {
    name: "fiber-optic-proxy",
    configureServer(server) {
      server.middlewares.use("/api/fiber-optics", async (req, res) => {
        if (req.method !== "GET") {
          res.writeHead(405, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Method Not Allowed" }));
          return;
        }
        try {
          if (!cache || Date.now() - cachedAt > 5 * 60_000) {
            cache = await refreshFiberOptics();
            cachedAt = Date.now();
          }
          res.writeHead(200, { "Content-Type": "application/json" });
          res.end(JSON.stringify(cache));
        } catch (err) {
          res.writeHead(502, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: err.message }));
        }
      });
    }
  };
}
