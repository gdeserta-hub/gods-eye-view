import fs from 'node:fs';

const all = JSON.parse(fs.readFileSync('config/cctv_medan.json', 'utf8')).filter(c => !c.id.startsWith('world-tv-'));
const byUrl = new Map(all.map(c => [c.url, c]));

const hubs = [
  { rx: /\b(cnn|abc news|cbs news|nbc|fox|msnbc|bloomberg|cnbc|nasa)\b/i, city: 'New York / Washington, USA', lat: 40.7580, lon: -73.9855 },
  { rx: /\b(bbc|sky news|gb news|itv|channel 4)\b/i, city: 'London, United Kingdom', lat: 51.5186, lon: -0.1438 },
  { rx: /\b(al jazeera)\b/i, city: 'Doha, Qatar', lat: 25.3176, lon: 51.4911 },
  { rx: /\b(nhk|nippon|tbs|fuji|tv asahi)\b/i, city: 'Tokyo, Japan', lat: 35.6646, lon: 139.6960 },
  { rx: /\b(france 24|euronews|tv5monde|bfm)\b/i, city: 'Paris / Lyon, France', lat: 48.8315, lon: 2.2633 },
  { rx: /\b(dw|deutsche welle|zdf|ard|welt)\b/i, city: 'Berlin / Bonn, Germany', lat: 52.5351, lon: 13.3903 },
  { rx: /\b(cna|channel newsasia|mediacorp)\b/i, city: 'Singapore', lat: 1.3127, lon: 103.7885 },
  { rx: /\b(kbs|arirang|ytn|sbs|mbc|jtbc)\b/i, city: 'Seoul, South Korea', lat: 37.5248, lon: 126.9167 },
  { rx: /\b(trt world|trt)\b/i, city: 'Istanbul, Turkey', lat: 41.0772, lon: 29.0132 },
  { rx: /\b(cgtn|cctv)\b/i, city: 'Beijing, China', lat: 39.9145, lon: 116.4622 },
  { rx: /\b(wion|ndtv|india today|dd india)\b/i, city: 'New Delhi, India', lat: 28.5672, lon: 77.2100 },
  { rx: /\b(cbc|ctv|global news)\b/i, city: 'Toronto, Canada', lat: 43.6443, lon: -79.3877 },
  { rx: /\b(abc australia|sbs australia|sky news australia)\b/i, city: 'Sydney, Australia', lat: -33.8825, lon: 151.2015 },
  { rx: /\b(al arabiya|sky news arabia)\b/i, city: 'Dubai / Abu Dhabi, UAE', lat: 25.0956, lon: 55.1561 },
  { rx: /\b(rt|russia|tass)\b/i, city: 'Moscow, Russia', lat: 55.7558, lon: 37.6173 },
  { rx: /\b(rai|tgcom24)\b/i, city: 'Rome, Italy', lat: 41.9234, lon: 12.4632 },
  { rx: /\b(rtve|24 horas)\b/i, city: 'Madrid, Spain', lat: 40.4216, lon: -3.6634 },
  { rx: /\b(africa news|africanews|sabc)\b/i, city: 'Johannesburg, South Africa', lat: -26.1583, lon: 28.0075 }
];

const m3u = await (await fetch('https://iptv-org.github.io/iptv/categories/news.m3u')).text();
const lines = m3u.split(/\r?\n/);
const cands = [];

for (let i = 0; i < lines.length; i++) {
  if (!lines[i].startsWith('#EXTINF')) continue;
  const name = (lines[i].split(',').pop() || '').trim();
  const url = (lines[i + 1] || '').trim();
  if (!url.startsWith('http') || !url.includes('.m3u8') || byUrl.has(url)) continue;
  const hub = hubs.find(h => h.rx.test(name));
  if (hub) cands.push({ name, url, hub });
}

console.log(`Menguji ${cands.length} stasiun TV global populer...`);
let n = 0;

for (let i = 0; i < cands.length; i += 20) {
  await Promise.all(cands.slice(i, i + 20).map(async (tv) => {
    try {
      const r = await fetch(tv.url, { signal: AbortSignal.timeout(4000), headers: { 'User-Agent': 'Mozilla/5.0' } });
      if (!r.ok || !(await r.text()).includes('#EXTM3U')) return;
      const k = ++n;
      const j = ((k % 10) - 5) * 0.0025;
      all.push({
        id: `world-tv-${k}`,
        name: `[TV DUNIA] ${tv.name}`,
        city: tv.hub.city,
        cityId: 'world',
        provider: `Global TV · ${tv.hub.city}`,
        sourceKind: 'configured',
        feedType: 'hls',
        url: tv.url,
        lat: +(tv.hub.lat + j).toFixed(6),
        lon: +(tv.hub.lon + j).toFixed(6),
        headingDeg: 0,
        headingConfidence: 'high',
        pitchDeg: -15,
        fovDeg: 74,
        rangeM: 900,
        mountHeightM: 120,
        groundElevationM: 30,
        license: 'Public International Broadcast Stream'
      });
      byUrl.set(tv.url, true);
      console.log('[ONLINE]', tv.name, '->', tv.hub.city);
    } catch {}
  }));
}

fs.writeFileSync('config/cctv_medan.json', JSON.stringify(all, null, 2));
console.log(`SUKSES! TV Dunia online: ${n} | Total katalog: ${all.length}`);
