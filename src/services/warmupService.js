import { fetchPlacesByCity } from './placesService';
import { generateGameCluesBatch } from './geminiService';
import { savePlaceClue, getCachedPlaceNames } from './clueCacheService';

const BATCH_SIZE = 10;
const DELAY_MS = 13000; // limit 5 req/menit -> 1 request per ~13 detik

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Isi clue_cache untuk semua tempat di satu kota.
 * Pakai dari console browser: await warmCity('Bogor')
 * Tempat yang sudah punya clue VALID di-skip, jadi aman dijalankan berulang.
 * { force: true } = generate ulang semuanya.
 */
export const warmCity = async (city, { force = false } = {}) => {
  const places = await fetchPlacesByCity(city);
  if (!places.length) {
    console.warn(`[warm] Tidak ada tempat untuk "${city}". Cek penulisan nama kota.`);
    return { total: 0, failedBatches: 0, missing: [] };
  }

  const cached = force ? new Set() : await getCachedPlaceNames(city);
  const todo = places.filter((p) => !cached.has(p.name));
  const totalBatches = Math.ceil(todo.length / BATCH_SIZE);
  console.log(`[warm] ${places.length} tempat, ${todo.length} perlu dibuat (${totalBatches} batch)`);

  let failedBatches = 0;

  for (let i = 0; i < todo.length; i += BATCH_SIZE) {
    const n = i / BATCH_SIZE + 1;
    const chunk = todo.slice(i, i + BATCH_SIZE);
    try {
      const results = await generateGameCluesBatch(chunk, places);
      let saved = 0;
      await Promise.all(
        chunk.map(async (p) => {
          const c = results.get(p.name);
          if (c) {
            await savePlaceClue(city, p.name, c);
            saved++;
          }
        })
      );
      console.log(`[warm] batch ${n}/${totalBatches} selesai (${saved}/${chunk.length} tersimpan)`);
    } catch (e) {
      failedBatches++;
      console.warn(`[warm] batch ${n}/${totalBatches} GAGAL: ${e.message}`);
    }
    if (i + BATCH_SIZE < todo.length) await sleep(DELAY_MS);
  }

  const after = await getCachedPlaceNames(city);
  const missing = places.filter((p) => !after.has(p.name)).map((p) => p.name);

  console.log('──────── LAPORAN WARM-UP ────────');
  console.log(`Kota            : ${city}`);
  console.log(`Ke-cache        : ${places.length - missing.length}/${places.length}`);
  console.log(`Batch gagal     : ${failedBatches}/${totalBatches}`);
  console.log(`Belum ke-cache  : ${missing.length}`, missing);
  if (missing.length) console.log(`Jalankan lagi: await warmCity('${city}')`);

  return { total: places.length, failedBatches, missing };
};