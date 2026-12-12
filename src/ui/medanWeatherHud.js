export function createMedanWeatherHud({ pollMs = 300_000 } = {}) {
  if (typeof document === "undefined") return { destroy() {} };
  const el = document.createElement("div");
  el.id = "medan-weather-hud";
  el.style.cssText = [
    "position:fixed",
    "top:56px",
    "right:14px",
    "z-index:35",
    "width:276px",
    "background:rgba(12,18,26,0.88)",
    "border:1px solid rgba(110,231,183,0.28)",
    "border-radius:8px",
    "padding:8px 10px",
    "color:#e2e8f0",
    "font-family:ui-monospace,SFMono-Regular,Menlo,monospace",
    "font-size:11px",
    "line-height:1.35",
    "backdrop-filter:blur(6px)",
    "box-shadow:0 6px 20px rgba(0,0,0,0.35)"
  ].join(";");
  el.innerHTML = "<div style=\"display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;\"><strong style=\"color:#6ee7b7;letter-spacing:0.04em;\">CUACA SUMUT · OPEN-METEO</strong><button id=\"medan-wx-toggle\" style=\"background:none;border:1px solid rgba(148,163,184,0.35);color:#cbd5e1;border-radius:4px;padding:1px 5px;font-size:10px;cursor:pointer;\">–</button></div><div id=\"medan-wx-body\" style=\"max-height:280px;overflow-y:auto;\">Memuat data Sumatera Utara...</div>";
  document.body.appendChild(el);

  const bodyEl = el.querySelector("#medan-wx-body");
  const toggleBtn = el.querySelector("#medan-wx-toggle");
  let collapsed = false;
  const onToggle = () => {
    collapsed = !collapsed;
    if (bodyEl) bodyEl.style.display = collapsed ? "none" : "block";
    if (toggleBtn) toggleBtn.textContent = collapsed ? "+" : "–";
  };
  toggleBtn?.addEventListener("click", onToggle);

  let disposed = false;
  async function load() {
    if (disposed || !bodyEl) return;
    try {
      const res = await fetch("/api/medan-weather", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const spots = Array.isArray(data?.spots) ? data.spots : [];
      if (!spots.length) throw new Error("Kosong");
      bodyEl.innerHTML = spots.map((s) => {
        const w = s.weather || {};
        const tVal = typeof w.temperatureC === "number" ? w.temperatureC : (typeof w.temperature_2m === "number" ? w.temperature_2m : null);
        const temp = tVal !== null ? tVal.toFixed(1) + "°C" : "--";
        const wVal = typeof w.windSpeedKmh === "number" ? w.windSpeedKmh : (typeof w.wind_speed_10m === "number" ? w.wind_speed_10m : null);
        const wind = wVal !== null ? Math.round(wVal) + "km/h" : "";
        const rVal = typeof w.precipitationMm === "number" ? w.precipitationMm : (typeof w.precipitation === "number" ? w.precipitation : null);
        const rain = typeof rVal === "number" && rVal > 0 ? " " + rVal + "mm" : "";
        const meta = [s.region, wind && ("W " + wind), rain.trim()].filter(Boolean).join(" · ");
        return "<div style=\"padding:4px 0;border-top:1px solid rgba(148,163,184,0.12);\"><div style=\"display:flex;justify-content:space-between;gap:6px;\"><span style=\"overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f8fafc;\">" + s.name + "</span><strong style=\"color:#6ee7b7;white-space:nowrap;\">" + temp + "</strong></div><div style=\"font-size:10px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;\">" + meta + "</div></div>";
      }).join("");
    } catch {
      if (bodyEl) bodyEl.textContent = "Data cuaca Sumut belum tersedia";
    }
  }

  load();
  const timer = setInterval(load, pollMs);
  return {
    refresh: load,
    destroy() {
      disposed = true;
      clearInterval(timer);
      toggleBtn?.removeEventListener("click", onToggle);
      el.remove();
    }
  };
}
