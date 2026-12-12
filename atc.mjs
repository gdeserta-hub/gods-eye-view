import fs from 'node:fs';

const all = JSON.parse(fs.readFileSync('config/cctv_medan.json', 'utf8')).filter(c => !c.id.startsWith('live-atc-'));

// Saluran ATC publik & stream audio penerbangan/bandara (termasuk bandara tetangga terdekat Medan: WSSS & WMKK, serta hub global)
const feeds = [
  { id: 'live-atc-wsss-twr', name: '[LIVE ATC] Singapore Changi (WSSS) Tower / Approach', city: 'Changi, Singapore', lat: 1.3644, lon: 103.9915, url: 'https://d.liveatc.net/wsss_twr' },
  { id: 'live-atc-wsss-app', name: '[LIVE ATC] Singapore Changi (WSSS) Departure / Radar', city: 'Changi, Singapore', lat: 1.3521, lon: 103.9898, url: 'https://d.liveatc.net/wsss1_app' },
  { id: 'live-atc-wmkk-twr', name: '[LIVE ATC] Kuala Lumpur (WMKK) Tower / Approach', city: 'Sepang / Kuala Lumpur, Malaysia', lat: 2.7456, lon: 101.7099, url: 'https://d.liveatc.net/wmkk_twr' },
  { id: 'live-atc-kjfk-twr', name: '[LIVE ATC] New York JFK (KJFK) Tower', city: 'New York, USA', lat: 40.6413, lon: -73.7781, url: 'https://d.liveatc.net/kjfk_twr' },
  { id: 'live-atc-kjfk-gnd', name: '[LIVE ATC] New York JFK (KJFK) Ground', city: 'New York, USA', lat: 40.6397, lon: -73.7789, url: 'https://d.liveatc.net/kjfk_gnd' },
  { id: 'live-atc-egll-twr', name: '[LIVE ATC] London Heathrow (EGLL) Tower', city: 'London, United Kingdom', lat: 51.4700, lon: -0.4543, url: 'https://d.liveatc.net/egll_twr' },
  { id: 'live-atc-egll-app', name: '[LIVE ATC] London Heathrow (EGLL) Approach', city: 'London, United Kingdom', lat: 51.4680, lon: -0.4551, url: 'https://d.liveatc.net/egll_app' },
  { id: 'live-atc-rjtt-twr', name: '[LIVE ATC] Tokyo Haneda (RJTT) Tower', city: 'Tokyo, Japan', lat: 35.5494, lon: 139.7798, url: 'https://d.liveatc.net/rjtt_twr' },
  { id: 'live-atc-klax-twr', name: '[LIVE ATC] Los Angeles (KLAX) Tower North', city: 'Los Angeles, USA', lat: 33.9416, lon: -118.4085, url: 'https://d.liveatc.net/klax_twr_n' },
  { id: 'live-atc-yssy-twr', name: '[LIVE ATC] Sydney Kingsford Smith (YSSY) Tower', city: 'Sydney, Australia', lat: -33.9399, lon: 151.1753, url: 'https://d.liveatc.net/yssy_twr' }
];

let added = 0;
for (const f of feeds) {
  let active = false;
  try {
    const r = await fetch(f.url, { signal: AbortSignal.timeout(3500), headers: { 'User-Agent': 'Mozilla/5.0' } });
    active = r.ok;
  } catch {}

  all.push({
    id: f.id,
    name: active ? f.name : `${f.name} [Standby]`,
    city: f.city,
    cityId: 'atc',
    provider: `LiveATC Stream · ${f.city}`,
    sourceKind: 'configured',
    feedType: 'hls',
    url: f.url,
    lat: f.lat,
    lon: f.lon,
    headingDeg: 0,
    headingConfidence: 'high',
    pitchDeg: -15,
    fovDeg: 74,
    rangeM: 900,
    mountHeightM: 65,
    groundElevationM: 20,
    license: 'LiveATC Public Stream'
  });
  added++;
  console.log(active ? '[ONLINE]' : '[ADDED]', f.name);
}

fs.writeFileSync('config/cctv_medan.json', JSON.stringify(all, null, 2));
console.log(`SUKSES! Saluran ATC ditambahkan: ${added} | Total katalog: ${all.length}`);
