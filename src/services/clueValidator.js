const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/;

const EN_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'and', 'of', 'with', 'in', 'on', 'at',
  'for', 'to', 'this', 'that', 'it', 'its', 'by', 'from', 'be', 'has', 'have', 'which', 'who',
]);

// Buang nama tempat dulu supaya nama berbahasa Inggris tidak dihitung
const stripName = (text, name = '') =>
  name ? text.toLowerCase().split(name.toLowerCase()).join(' ') : text.toLowerCase();

const looksEnglish = (text, name) => {
  const words = stripName(text, name).match(/[a-z]+/g) || [];
  if (words.length < 6) return false;
  const hits = words.filter((w) => EN_WORDS.has(w)).length;
  return hits >= 3 && hits / words.length >= 0.12;
};

/**
 * true kalau clue layak dipakai/disimpan:
 * - bukan fallback generik
 * - clue & fun_fact ada isinya
 * - tidak ada karakter Mandarin/Jepang/Korea
 * - tidak terdeteksi berbahasa Inggris
 */
export const isClueValid = (clue, placeName = '') => {
  if (!clue || typeof clue !== 'object' || clue.is_fallback) return false;
  const { clue: text, fun_fact: fact } = clue;
  if (typeof text !== 'string' || typeof fact !== 'string' || !text.trim() || !fact.trim()) return false;

  const accepted = Array.isArray(clue.accepted_answers) ? clue.accepted_answers.join(' ') : '';
  if (CJK.test(`${text} ${fact} ${accepted}`)) return false;
  if (looksEnglish(text, placeName) || looksEnglish(fact, placeName)) return false;
  return true;
};