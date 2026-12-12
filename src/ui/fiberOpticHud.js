export function createFiberOpticHud({ pollMs = 300_000, onItems, onSelect } = {}) {
  if (typeof document === "undefined") return { destroy() {} };
  const el = document.createElement("div");
  el.id = "fiber-optic-hud";
  el.style.cssText = [
    "position:fixed",
    "top:340px",
    "left:14px",
    "z-index:40",
    "width:280px",
    "background:rgba(12,18,26,0.9)",
    "border:1px solid rgba(56,189,248,0.32)",
    "border-radius:8px",
    "padding:8px 10px",
    "color:#e2e8f0",
    "font-family:ui-monospace,SFMono-Regular,Menlo,monospace",
    "font-size:11px",
    "line-height:1.35",
    "backdrop-filter:blur(6px)",
    "box-shadow:0 6px 20px rgba(0,0,0,0.35)"
  ].join(";");

  const header = document.createElement("div");
  header.style.cssText = "display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:6px;";
  const title = document.createElement("strong");
  title.style.cssText = "color:#38bdf8;letter-spacing:0.04em;";
  title.textContent = "FIBER OPTIK · SUMUT";

  const controls = document.createElement("div");
  controls.style.cssText = "display:flex;gap:4px;";

  const refreshBtn = document.createElement("button");
  refreshBtn.type = "button";
  refreshBtn.textContent = "↻";
  refreshBtn.style.cssText = "background:none;border:1px solid rgba(148,163,184,0.35);color:#cbd5e1;border-radius:4px;padding:1px 5px;font-size:10px;cursor:pointer;";

  const toggleBtn = document.createElement("button");
  toggleBtn.type = "button";
  toggleBtn.textContent = "–";
  toggleBtn.style.cssText = "background:none;border:1px solid rgba(148,163,184,0.35);color:#cbd5e1;border-radius:4px;padding:1px 5px;font-size:10px;cursor:pointer;";

  controls.append(refreshBtn, toggleBtn);
  header.append(title, controls);

  const bodyEl = document.createElement("div");
  bodyEl.id = "fiber-optic-body";
  bodyEl.style.cssText = "max-height:190px;overflow-y:auto;";
  bodyEl.textContent = "Memuat sebaran fiber optik...";

  el.append(header, bodyEl);
  document.body.appendChild(el);

  let collapsed = false;
  const onToggle = () => {
    collapsed = !collapsed;
    bodyEl.style.display = collapsed ? "none" : "block";
    toggleBtn.textContent = collapsed ? "+" : "–";
  };
  toggleBtn.addEventListener("click", onToggle);

  let disposed = false;
  async function load() {
    if (disposed) return;
    try {
      const res = await fetch("/api/fiber-optics", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const items = Array.isArray(data?.items) ? data.items : [];
      onItems?.(items);
      if (!items.length) throw new Error("Kosong");
      bodyEl.innerHTML = "";
      for (const it of items) {
        const row = document.createElement("div");
        if (typeof it.latitude === "number" && typeof it.longitude === "number" && onSelect) {
          row.style.cursor = "pointer";
          row.addEventListener("click", () => onSelect(it));
        }
        row.style.cssText = "padding:4px 0;border-top:1px solid rgba(148,163,184,0.12);";

        const top = document.createElement("div");
        top.style.cssText = "display:flex;justify-content:space-between;gap:6px;";
        const nameSpan = document.createElement("span");
        nameSpan.style.cssText = "overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f8fafc;";
        nameSpan.textContent = it.name || it.id;

        const badge = document.createElement("span");
        badge.style.cssText = "color:#38bdf8;white-space:nowrap;font-size:10px;";
        badge.textContent = it.status || "OK";

        top.append(nameSpan, badge);

        const sub = document.createElement("div");
        sub.style.cssText = "font-size:10px;color:#94a3b8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;";
        sub.textContent = [it.area, it.type].filter(Boolean).join(" · ");

        row.append(top, sub);
        bodyEl.appendChild(row);
      }
    } catch {
      bodyEl.textContent = "Data fiber optik belum tersedia";
    }
  }

  refreshBtn.addEventListener("click", load);
  load();
  const timer = setInterval(load, pollMs);

  return {
    refresh: load,
    destroy() {
      disposed = true;
      clearInterval(timer);
      refreshBtn.removeEventListener("click", load);
      toggleBtn.removeEventListener("click", onToggle);
      el.remove();
    }
  };
}
