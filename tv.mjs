import fs from 'node:fs';

const all = JSON.parse(fs.readFileSync('config/cctv_medan.json', 'utf8')).filter(c => !c.id.startsWith('id-tv-'));
const m3u = await (await fetch('https://iptv-org.github.io/iptv/countries/id.m3u')).text();
const lines = m3u.split(/\r?\n/);
const list = [];

for (let i = 0; i < lines.length; i++) {
  if (lines[i].startsWith('#EXTINF') && lines[i + 1]?.includes('.m3u8')) {
    list.push({ name: lines[i].split(',').pop().trim(), url: lines[i + 1].trim() });
  }
}

const regions = [
  [/aceh/i, 'Banda Aceh, Aceh', 5.5483, 95.3238],
  [/north sumatra|sumut|sumatera utara|medan|daai/i, 'Medan, Sumatera Utara', 3.5968, 98.6763],
  [/west sumatra|sumbar|padang/i, 'Padang, Sumatera Barat', -0.9471, 100.4172],
  [/kepri|batam|tanjung pinang/i, 'Batam, Kepulauan Riau', 1.1301, 104.0529],
  [/riau|pekanbaru/i, 'Pekanbaru, Riau', 0.5071, 101.4478],
  [/jambi/i, 'Jambi, Jambi', -1.6101, 103.6131],
  [/bengkulu/i, 'Bengkulu, Bengkulu', -3.7928, 102.2608],
  [/south sumatra|sumsel|palembang/i, 'Palembang, Sumatera Selatan', -2.9761, 104.7754],
  [/bangka|belitung/i, 'Pangkal Pinang, Babel', -2.1316, 106.1169],
  [/lampung/i, 'Bandar Lampung, Lampung', -5.3971, 105.2668],
  [/banten|serang|tangerang/i, 'Serang, Banten', -6.12, 106.1503],
  [/west java|jabar|bandung|bogor|bekasi|cirebon/i, 'Bandung, Jawa Barat', -6.9175, 107.6191],
  [/central java|jateng|semarang|solo|purwokerto/i, 'Semarang, Jawa Tengah', -6.9667, 110.4167],
  [/yogyakarta|jogja/i, 'Yogyakarta, DIY', -7.7956, 110.3695],
  [/east java|jatim|surabaya|malang|jember|tv 9/i, 'Surabaya, Jawa Timur', -7.2575, 112.7521],
  [/bali|denpasar/i, 'Denpasar, Bali', -8.6705, 115.2126],
  [/west nusa|ntb|mataram/i, 'Mataram, NTB', -8.5833, 116.1167],
  [/east nusa|ntt|kupang/i, 'Kupang, NTT', -10.1772, 123.607],
  [/west kalimantan|kalbar|pontianak/i, 'Pontianak, Kalbar', -0.0263, 109.3425],
  [/central kalimantan|kalteng|palangka/i, 'Palangka Raya, Kalteng', -2.2161, 113.9135],
  [/south kalimantan|kalsel|banjarmasin/i, 'Banjarmasin, Kalsel', -3.3186, 114.5944],
  [/east kalimantan|kaltim|samarinda|balikpapan/i, 'Samarinda, Kaltim', -0.5022, 117.1536],
  [/north kalimantan|kaltara|tarakan/i, 'Tarakan, Kaltara', 3.3274, 117.5785],
  [/north sulawesi|sulut|manado/i, 'Manado, Sulut', 1.4748, 124.8421],
  [/gorontalo/i, 'Gorontalo, Gorontalo', 0.5435, 123.0568],
  [/central sulawesi|sulteng|palu/i, 'Palu, Sulteng', -0.8917, 119.8707],
  [/west sulawesi|sulbar|mamuju/i, 'Mamuju, Sulbar', -2.6748, 118.8885],
  [/south sulawesi|sulsel|makassar/i, 'Makassar, Sulsel', -5.1477, 119.4327],
  [/southeast sulawesi|sultra|kendari/i, 'Kendari, Sultra', -3.9985, 122.5129],
  [/north maluku|malut|ternate/i, 'Ternate, Malut', 0.7893, 127.3776],
  [/maluku|ambon/i, 'Ambon, Maluku', -3.6954, 128.1814],
  [/west papua|papua barat|manokwari/i, 'Manokwari, Papua Barat', -0.8615, 134.062],
  [/papua|jayapura/i, 'Jayapura, Papua', -2.5916, 140.669]
];

console.log(`Menguji ${list.length} saluran TV Indonesia...`);
let n = 0;

for (let i = 0; i < list.length; i += 20) {
  await Promise.all(list.slice(i, i + 20).map(async (tv) => {
    try {
      const r = await fetch(tv.url, { signal: AbortSignal.timeout(3500) });
      if (!r.ok || !(await r.text()).includes('#EXTM3U')) return;
      const g = regions.find(([rx]) => rx.test(tv.name));
      const k = ++n;
      const j = ((k % 12) - 6) * 0.0018;
      const city = g ? g[1] : 'Jakarta, DKI Jakarta';
      all.push({
        id: `id-tv-id-${k}`,
        name: `[TV INDONESIA] ${tv.name}`,
        city,
        cityId: 'indonesia',
        provider: `Siaran TV Indonesia · ${city}`,
        sourceKind: 'configured',
        feedType: 'hls',
        url: tv.url,
        lat: +((g ? g[2] : -6.195) + j).toFixed(6),
        lon: +((g ? g[3] : 106.823) + j).toFixed(6),
        headingDeg: 0,
        headingConfidence: 'high',
        pitchDeg: -15,
        fovDeg: 74,
        rangeM: 800,
        mountHeightM: 90,
        groundElevationM: 25,
        license: 'Public Broadcast'
      });
      console.log('[ONLINE]', tv.name);
    } catch {}
  }));
}

fs.writeFileSync('config/cctv_medan.json', JSON.stringify(all, null, 2));
console.log(`SUKSES! TV Online: ${n} | Total katalog: ${all.length}`);
