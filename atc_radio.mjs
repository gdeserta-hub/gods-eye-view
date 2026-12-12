import fs from 'node:fs';
import path from 'node:path';

// 1. Bersihkan entri [LIVE ATC] dari config/cctv_medan.json agar tidak muncul sebagai placeholder CCTV merah
const cctvPath = path.resolve(process.cwd(), 'config/cctv_medan.json');
const cctvList = JSON.parse(fs.readFileSync(cctvPath, 'utf8')).filter(
  (c) => !String(c.id || '').startsWith('live-atc-')
);
fs.writeFileSync(cctvPath, JSON.stringify(cctvList, null, 2));

// 2. Muat config/radio_medan.json yang sudah ada (jika ada) dan pertahankan stasiun non-ATC
const radioPath = path.resolve(process.cwd(), 'config/radio_medan.json');
let existingRadio = [];
if (fs.existsSync(radioPath)) {
  const parsed = JSON.parse(fs.readFileSync(radioPath, 'utf8'));
  if (Array.isArray(parsed)) {
    existingRadio = parsed.filter((s) => !String(s.name || '').startsWith('[LIVE ATC]'));
  }
}

// 3. Tambahkan saluran Live ATC dengan field yang lolos normalizeRadioBrowserStation
const atcStations = [
  {
    stationuuid: '11111111-1111-4111-8111-000000000001',
    name: '[LIVE ATC] Singapore Changi (WSSS) Tower / Approach',
    url: 'https://d.liveatc.net/wsss_twr',
    url_resolved: 'https://d.liveatc.net/wsss_twr',
    codec: 'MP3',
    hls: 0,
    lastcheckok: 1,
    country: 'Singapore',
    countrycode: 'SG',
    language: 'English',
    tags: 'atc,aviation,wsss,singapore',
    geo_lat: 1.3644,
    geo_long: 103.9915
  },
  {
    stationuuid: '11111111-1111-4111-8111-000000000002',
    name: '[LIVE ATC] Singapore Changi (WSSS) Departure / Radar',
    url: 'https://d.liveatc.net/wsss1_app',
    url_resolved: 'https://d.liveatc.net/wsss1_app',
    codec: 'MP3',
    hls: 0,
    lastcheckok: 1,
    country: 'Singapore',
    countrycode: 'SG',
    language: 'English',
    tags: 'atc,aviation,wsss,singapore',
    geo_lat: 1.3521,
    geo_long: 103.9898
  },
  {
    stationuuid: '11111111-1111-4111-8111-000000000003',
    name: '[LIVE ATC] Kuala Lumpur (WMKK) Tower / Approach',
    url: 'https://d.liveatc.net/wmkk_twr',
    url_resolved: 'https://d.liveatc.net/wmkk_twr',
    codec: 'MP3',
    hls: 0,
    lastcheckok: 1,
    country: 'Malaysia',
    countrycode: 'MY',
    language: 'English',
    tags: 'atc,aviation,wmkk,malaysia',
    geo_lat: 2.7456,
    geo_long: 101.7099
  },
  {
    stationuuid: '11111111-1111-4111-8111-000000000004',
    name: '[LIVE ATC] New York JFK (KJFK) Tower',
    url: 'https://d.liveatc.net/kjfk_twr',
    url_resolved: 'https://d.liveatc.net/kjfk_twr',
    codec: 'MP3',
    hls: 0,
    lastcheckok: 1,
    country: 'United States',
    
