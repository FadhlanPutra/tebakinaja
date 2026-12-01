// File audio ditaruh di public/sounds/ (nama file harus persis sama).
// Format lain (.ogg/.wav) boleh, cukup ubah ekstensinya di sini.
const SOUND_PATHS = {
  bgm: '/sounds/bgm.mp3',
  correct: '/sounds/correct.mp3',
  wrong: '/sounds/wrong.mp3',
  finish: '/sounds/finish.mp3',
};

const BGM_VOLUME = 0.3;
const SFX_VOLUME = 0.8;

let bgm = null;
const sfxCache = {};

// Browser bisa memblokir audio kalau belum ada interaksi user; jangan sampai crash.
const safePlay = (audio) => {
  try {
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch((e) => console.warn('[Sound] Gagal diputar:', e.message));
    }
  } catch (e) {
    console.warn('[Sound] Gagal diputar:', e.message);
  }
};

const getSfx = (name) => {
  if (!sfxCache[name]) {
    const audio = new Audio(SOUND_PATHS[name]);
    audio.preload = 'auto';
    audio.volume = SFX_VOLUME;
    sfxCache[name] = audio;
  }
  return sfxCache[name];
};

// Muat efek lebih awal supaya tidak telat bunyi saat pertama dipakai
export const preloadSounds = () => {
  ['correct', 'wrong', 'finish'].forEach(getSfx);
};

// Musik latar game: looping sampai stopBgm dipanggil
export const playBgm = () => {
  if (!bgm) {
    bgm = new Audio(SOUND_PATHS.bgm);
    bgm.loop = true;
    bgm.volume = BGM_VOLUME;
  }
  if (!bgm.paused) return;
  safePlay(bgm);
};

export const stopBgm = () => {
  if (!bgm) return;
  bgm.pause();
  bgm.currentTime = 0;
};

// Efek sekali putar: 'correct' | 'wrong' | 'finish'
export const playSfx = (name) => {
  if (!SOUND_PATHS[name]) return;
  const audio = getSfx(name);
  audio.currentTime = 0;
  safePlay(audio);
};