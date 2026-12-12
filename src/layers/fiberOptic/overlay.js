const CORRIDOR_PATHS = {
  "fo-belawan-cls": [[98.6914, 3.7847], [98.6820, 3.7100], [98.6720, 3.5925]],
  "fo-medan-metro": [[98.6657, 3.5952], [98.6776, 3.5900], [98.6850, 3.5820], [98.6657, 3.5952]],
  "fo-kualanamu-lintas-timur": [[98.6720, 3.5925], [98.8853, 3.6422], [99.1625, 3.3285]],
  "fo-siantar-toba": [[99.1625, 3.3285], [99.0687, 2.9595], [98.9347, 2.6606]],
  "fo-medan-binjai": [[98.6657, 3.5952], [98.5750, 3.5980], [98.4854, 3.6001]]
};

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function samplePath(coords, phase) {
  if (!Array.isArray(coords) || coords.length < 2) return coords?.[0] || [98.672, 3.5925];
  const segCount = coords.length - 1;
  const scaled = ((phase % 1) + 1) % 1 * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const [lon1, lat1] = coords[idx];
  const [lon2, lat2] = coords[idx + 1];
  return [lerp(lon1, lon2, localT), lerp(lat1, lat2, localT)];
}

export function createFiberOpticOverlay(viewer) {
  const ds = viewer?.dataSources;
  if (!viewer || !ds || typeof globalThis.Cesium === "undefined") {
    return { setItems() {}, focusItem() {}, destroy() {} };
  }
  const Cesium = globalThis.Cesium;
  const entities = [];
  const trafficState = [];
  let phase = 0;

  const timer = setInterval(() => {
    phase = (phase + 0.035) % 1;
    for (const entry of trafficState) {
      const [lon, lat] = samplePath(entry.coords, phase + entry.offset);
      entry.position = Cesium.Cartesian3.fromDegrees(lon, lat, 1200);
    }
  }, 120);

  function clearEntities() {
    for (const ent of entities) {
      try { viewer.entities?.remove?.(ent); } catch {}
    }
    entities.length = 0;
    trafficState.length = 0;
  }

  function setItems(items = []) {
    clearEntities();
    if (!viewer.entities || !Array.isArray(items)) return;

    for (const [id, coords] of Object.entries(CORRIDOR_PATHS)) {
      const positions = Cesium.Cartesian3.fromDegreesArray(coords.flat());
      const lineEnt = viewer.entities.add({
        id: "fo-line-" + id,
        polyline: {
          positions,
          width: 3,
          material: Cesium.Color.CYAN.withAlpha(0.85),
          clampToGround: true
        }
      });
      entities.push(lineEnt);

      const pulse = { coords, offset: 0, position: Cesium.Cartesian3.fromDegrees(coords[0][0], coords[0][1], 1200) };
      trafficState.push(pulse);
      const pulseEnt = viewer.entities.add({
        id: "fo-pulse-" + id,
        position: new Cesium.CallbackProperty(() => pulse.position, false),
        point: {
          pixelSize: 8,
          color: Cesium.Color.fromCssColorString("#38bdf8"),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 1.5
        }
      });
      entities.push(pulseEnt);
    }

    for (const it of items) {
      if (typeof it.latitude !== "number" || typeof it.longitude !== "number") continue;
      const isCorridor = Boolean(CORRIDOR_PATHS[it.id]);
      const nodeEnt = viewer.entities.add({
        id: "fo-node-" + it.id,
        position: Cesium.Cartesian3.fromDegrees(it.longitude, it.latitude, isCorridor ? 600 : 200),
        point: {
          pixelSize: isCorridor ? 7 : 5,
          color: isCorridor ? Cesium.Color.fromCssColorString("#6ee7b7") : Cesium.Color.fromCssColorString("#38bdf8").withAlpha(0.85),
          outlineColor: Cesium.Color.fromCssColorString("#0f172a"),
          outlineWidth: 1
        },
        label: isCorridor ? {
          text: it.name || it.id,
          font: "10px monospace",
          fillColor: Cesium.Color.fromCssColorString("#e2e8f0"),
          showBackground: true,
          backgroundColor: Cesium.Color.fromCssColorString("#0f172a").withAlpha(0.75),
          pixelOffset: new Cesium.Cartesian2(0, -14),
          scaleByDistance: new Cesium.NearFarScalar(5000, 1.0, 600000, 0.0)
        } : undefined
      });
      entities.push(nodeEnt);
    }
  }

  return {
    setItems,
    destroy() {
      clearInterval(timer);
      clearEntities();
    }
  };
}
