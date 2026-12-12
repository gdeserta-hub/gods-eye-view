import fs from "node:fs";
import path from "node:path";
import { fetchRegionalWeather } from "./regional/weather.js";

const MEDAN_SPOTS = [
  { id: "medan-petisah", name: "Medan Petisah", latitude: 3.5952, longitude: 98.6657 },
  { id: "balai-kota-medan", name: "Balai Kota / Lapangan Merdeka", latitude: 3.5900, longitude: 98.6776 },
  { id: "pelabuhan-belawan", name: "Pelabuhan Belawan", latitude: 3.7847, longitude: 98.6914 },
  { id: "kualanamu-airport", name: "Bandara Kualanamu", latitude: 3.6422, longitude: 98.8853 }
];

export async function refreshMedanWeather() {
  const results = await Promise.all(
    MEDAN_SPOTS.map(async (spot) => ({
      ...spot,
      weather: await fetchRegionalWeather({ latitude: spot.latitude, longitude: spot.longitude })
    }))
  );
  const out = { updatedAt: new Date().toISOString(), spots: results };
  try {
    fs.writeFileSync(path.resolve(process.cwd(), "config/weather_medan.json"), JSON.stringify(out, null, 2));
  } catch {}
  return out;
}

export function medanWeatherProxy() {
  let cache = null;
  let cachedAt = 0;
  return {
    name: "medan-weather-proxy",
    api: { readLayerCount: () => ({ count: MEDAN_SPOTS.length, state: "ready" }), warmLayerCount: async () => {} },
    configureServer(server) {
      server.middlewares.use("/api/medan-weather", async (req, res) => {
        if (req.method !== "GET") {
          res.writeHead(405, { "Content-Type": "application/json" });
          res.end(JSON.stringify({ error: "Method Not Allowed" }));
          return;
        }
        try {
          if (!cache || Date.now() - cachedAt > 5 * 60_000) {
            cache = await refreshMedanWeather();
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
