import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Trophy, RotateCcw, CheckCircle, XCircle, X } from 'lucide-react';
import confetti from 'canvas-confetti';
import { saveScore, updateUserStats, getLeaderboard } from '../services/firebaseService';
import { useRef } from 'react';
import { updateUserData, getUserData } from '../services/tokenService';
import { increment } from 'firebase/firestore';
import { useContext } from 'react';
import { GameContext } from '../context/GameContext';
import { playSfx } from '../services/soundService';

const ResultScreen = () => {
  const { state, dispatch } = useContext(GameContext);
  const resetGame = () => dispatch({ type: 'RESET_GAME' });
  const scoreSaved = useRef(false);

  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);

  const fetchLeaderboard = async () => {
    setLoadingLeaderboard(true);
    try {
      const data = await getLeaderboard();
      setLeaderboard(data);
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    } finally {
      setLoadingLeaderboard(false);
    }
  };

  // Suara game selesai: sekali saat layar hasil muncul
  useEffect(() => {
    playSfx('finish');
  }, []);

  useEffect(() => {
    if (state.score > 0 && !scoreSaved.current && state.nickname) {
      scoreSaved.current = true;
      saveScore({
        nickname: state.nickname,
        city: state.city,
        score: state.score,
        rounds: state.maxRounds,
        created_at: Date.now(),
        token: state.token || null
      }).catch(err => console.error("Failed to save score:", err));

      const identifier = state.googleUser?.uid || state.token;
      if (identifier) {
        getUserData(identifier).then(userData => {
          const currentHighestScore = userData?.highest_score || 0;
          updateUserStats(identifier, {
            total_games: increment(1),
            highest_score: Math.max(state.score, currentHighestScore),
            total_answers: increment(state.total_answers),
            correct_answers: increment(state.correct_answers)
          }).catch(err => console.error("Failed to update user stats:", err));
        });
      }
    }

    if (state.score > 0) {
      // Tembak confetti 4x dengan interval 700ms — ringan tapi tetap meriah
      const shots = [0, 700, 1400, 2100];
      shots.forEach((delay) => {
        setTimeout(() => {
          confetti({
            particleCount: 40,
            angle: 60,
            spread: 55,
            origin: { x: 0 },
            colors: ['#0D9488', '#FBBF24']
          });
          confetti({
            particleCount: 40,
            angle: 120,
            spread: 55,
            origin: { x: 1 },
            colors: ['#0D9488', '#FBBF24']
          });
        }, delay);
      });
    }
  }, [state.score]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="min-h-screen flex items-center justify-center p-4 py-10"
    >
      <div className="bg-white dark:bg-slate-800 rounded-3xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-100 dark:border-slate-700/50 transition-colors duration-300">
        
        <div className="bg-gradient-to-br from-primary to-primary-dark p-10 text-center text-white relative">
          <div className="absolute top-0 left-0 w-full h-full opacity-10" style={{ backgroundImage: 'radial-gradient(circle at 2px 2px, white 1px, transparent 0)', backgroundSize: '20px 20px' }}></div>
          <Trophy size={64} className="mx-auto mb-4 text-secondary drop-shadow-lg" fill="currentColor" />
          <h1 className="text-3xl font-heading font-bold mb-2 relative z-10">Permainan Selesai!</h1>
          <p className="text-primary-light font-medium relative z-10">Total Skor Akhir Kamu</p>
          <div className="text-7xl font-extrabold text-secondary mt-2 mb-4 drop-shadow-md relative z-10">
            {state.score} <span className="text-2xl font-bold">pts</span>
          </div>
          <div className="bg-white/20 backdrop-blur-sm inline-block px-4 py-2 rounded-xl text-white font-semibold text-sm relative z-10">
            Akurasi Sesi ini: {state.correct_answers}/{state.total_answers} benar ({state.total_answers > 0 ? ((state.correct_answers / state.total_answers) * 100).toFixed(0) : 0}%)
          </div>
        </div>

        <div className="p-8">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 mb-6 border-b border-slate-100 dark:border-slate-700/50 pb-2 transition-colors duration-300">Rangkuman Perjalanan</h2>
          
          <div className="space-y-4 mb-8 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
            {state.funFacts.map((item, idx) => (
              <div key={idx} className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-xl border border-slate-100 dark:border-slate-700/50 flex gap-4 transition-colors duration-300">
                <div className="shrink-0 mt-1">
                  {item.correct ? (
                    <CheckCircle className="text-green-500 text-green-400" size={24} />
                  ) : (
                    <XCircle className="text-red-500 text-red-400" size={24} />
                  )}
                </div>
                <div>
                  <h4 className="font-bold text-slate-800 dark:text-slate-200 flex items-center gap-2 transition-colors duration-300">
                    Ronde {idx + 1}: {item.name}
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors duration-300">
                      via {item.method}
                    </span>
                  </h4>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 leading-relaxed transition-colors duration-300">
                    {item.fact}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button 
              onClick={resetGame}
              className="flex-1 bg-secondary hover:bg-secondary-dark text-dark font-extrabold py-4 px-6 rounded-xl shadow-[0_4px_0_0_#D97706] hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#D97706] transition-all flex items-center justify-center gap-2 text-lg"
            >
              Main Lagi <RotateCcw size={20} />
            </button>

            <button
              onClick={() => {
                setShowLeaderboard(true);
                fetchLeaderboard();
              }}
              className="flex-1 bg-primary hover:bg-primary-dark text-white font-extrabold py-4 px-6 rounded-xl shadow-[0_4px_0_0_#0F766E] hover:translate-y-[2px] hover:shadow-[0_2px_0_0_#0F766E] transition-all flex items-center justify-center gap-2 text-lg"
            >
              Leaderboard 🏆
            </button>
          </div>

          {showLeaderboard && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div
                className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                onClick={() => setShowLeaderboard(false)}
              />
              <div className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700/50 rounded-3xl shadow-2xl p-6 max-w-md w-full relative z-10 max-h-[80vh] flex flex-col transition-colors duration-300">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 transition-colors duration-300">🏆 Leaderboard Global</h3>
                  <button
                    onClick={() => setShowLeaderboard(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors duration-300"
                  >
                    <X size={24} />
                  </button>
                </div>

                {loadingLeaderboard ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : leaderboard.length === 0 ? (
                  <p className="text-center text-slate-500 dark:text-slate-400 py-8 transition-colors duration-300">Belum ada skor. Jadilah yang pertama!</p>
                ) : (
                  <div className="overflow-y-auto flex-1">
                    <table className="w-full text-sm">
                      <thead className="sticky top-0 bg-white dark:bg-slate-800 transition-colors duration-300">
                        <tr className="border-b border-slate-100 dark:border-slate-700/50">
                          <th className="text-left py-2 text-slate-500 dark:text-slate-400 font-semibold transition-colors duration-300">#</th>
                          <th className="text-left py-2 text-slate-500 dark:text-slate-400 font-semibold transition-colors duration-300">Nama</th>
                          <th className="text-left py-2 text-slate-500 dark:text-slate-400 font-semibold transition-colors duration-300">Kota</th>
                          <th className="text-right py-2 text-slate-500 dark:text-slate-400 font-semibold transition-colors duration-300">Skor</th>
                        </tr>
                      </thead>
                      <tbody>
                        {leaderboard.map((entry, idx) => (
                          <tr
                            key={idx}
                            className={`border-b border-slate-50 dark:border-slate-700/30 transition-colors duration-300 ${
                              entry.token === state.token || entry.token === state.googleUser?.uid
                                ? 'bg-primary-light dark:bg-primary/20 font-bold text-primary dark:text-primary-light'
                                : ''
                            }`}
                          >
                            <td className="py-3 text-slate-500 dark:text-slate-400">
                              {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                            </td>
                            <td className="py-3 text-slate-800 dark:text-slate-200">{entry.nickname}</td>
                            <td className="py-3 text-slate-500 dark:text-slate-400">{entry.city}</td>
                            <td className="py-3 text-right text-primary dark:text-primary-light font-bold">{entry.score}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

      </div>
    </motion.div>
  );
};

export default ResultScreen;