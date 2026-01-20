
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { getBestRanking, saveRanking } from './services/supabase';
import { Ranking, GuessHistory, GameStatus } from './types';
import { Trophy, Clock, RotateCcw, Play, History, User, ChevronUp, ChevronDown } from 'lucide-react';

const App: React.FC = () => {
  const [bestRanking, setBestRanking] = useState<Ranking | null>(null);
  const [playerName, setPlayerName] = useState('');
  const [gameStatus, setGameStatus] = useState<GameStatus>(GameStatus.IDLE);
  const [targetNumber, setTargetNumber] = useState(0);
  const [currentGuess, setCurrentGuess] = useState<string>('');
  const [history, setHistory] = useState<GuessHistory[]>([]);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsed, setElapsed] = useState<number>(0);
  const [isBestRecord, setIsBestRecord] = useState(false);

  const timerRef = useRef<number | null>(null);

  // Fetch best ranking on load
  useEffect(() => {
    fetchBestRanking();
  }, []);

  const fetchBestRanking = async () => {
    const best = await getBestRanking();
    setBestRanking(best);
  };

  const startGame = () => {
    if (!playerName.trim()) {
      alert('도전자 이름을 입력해주세요!');
      return;
    }
    const target = Math.floor(Math.random() * 100) + 1;
    setTargetNumber(target);
    setHistory([]);
    setGameStatus(GameStatus.PLAYING);
    setStartTime(Date.now());
    setElapsed(0);
    setIsBestRecord(false);
    
    timerRef.current = window.setInterval(() => {
      setElapsed(prev => prev + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(currentGuess);
    if (isNaN(num) || num < 1 || num > 100) {
      alert('1에서 100 사이의 숫자를 입력하세요.');
      return;
    }

    let hint: 'High' | 'Low' | 'Correct' = 'Correct';
    if (num > targetNumber) hint = 'High';
    else if (num < targetNumber) hint = 'Low';

    const newRecord: GuessHistory = {
      number: num,
      time: new Date().toLocaleTimeString(),
      hint
    };

    setHistory(prev => [newRecord, ...prev]);
    setCurrentGuess('');

    if (num === targetNumber) {
      handleWin();
    }
  };

  const handleWin = async () => {
    stopTimer();
    setGameStatus(GameStatus.FINISHED);
    
    const finalAttempts = history.length + 1;
    const finalTime = elapsed;

    // Check if new best record
    const isNewBest = !bestRanking || 
                      (finalAttempts < bestRanking.attempts) || 
                      (finalAttempts === bestRanking.attempts && finalTime < bestRanking.elapsed_time);

    if (isNewBest) {
      setIsBestRecord(true);
    }

    try {
      await saveRanking({
        player_name: playerName,
        attempts: finalAttempts,
        elapsed_time: finalTime
      });
      fetchBestRanking();
    } catch (err) {
      console.error('Failed to save ranking', err);
    }
  };

  const resetGame = () => {
    setGameStatus(GameStatus.IDLE);
    setCurrentGuess('');
    setHistory([]);
    setElapsed(0);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center py-10 px-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-xl overflow-hidden">
        
        {/* Header & Best Record */}
        <div className="bg-indigo-600 p-6 text-white text-center">
          <h1 className="text-2xl font-bold mb-4">Number Master</h1>
          <div className="bg-indigo-500/50 rounded-lg p-3 inline-flex flex-col items-center">
            <div className="flex items-center gap-2 text-sm font-semibold mb-1">
              <Trophy className="w-4 h-4 text-yellow-300" />
              <span>전설의 도전자 (역대 최고 기록)</span>
            </div>
            {bestRanking ? (
              <div className="text-sm">
                <span className="font-bold">{bestRanking.player_name}</span>님 | 
                <span className="mx-1">{bestRanking.attempts}회</span> | 
                <span>{bestRanking.elapsed_time}초</span>
              </div>
            ) : (
              <div className="text-sm opacity-80">기록이 없습니다. 첫 주인공이 되세요!</div>
            )}
          </div>
        </div>

        <div className="p-6">
          {gameStatus === GameStatus.IDLE && (
            <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
              <div className="text-center">
                <p className="text-gray-600 mb-6">1부터 100 사이의 숫자를 맞춰보세요!</p>
                <div className="relative">
                  <User className="absolute left-3 top-3 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    placeholder="도전자 이름 입력"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                  />
                </div>
              </div>
              <button
                onClick={startGame}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-transform active:scale-95"
              >
                <Play className="w-5 h-5" />
                게임 시작하기
              </button>
            </div>
          )}

          {gameStatus === GameStatus.PLAYING && (
            <div className="space-y-6">
              <div className="flex justify-between items-center text-sm text-gray-500 mb-2">
                <div className="flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  <span>{elapsed}초 경과</span>
                </div>
                <div className="flex items-center gap-1">
                  <History className="w-4 h-4" />
                  <span>시도: {history.length}회</span>
                </div>
              </div>

              <form onSubmit={handleGuess} className="flex gap-2">
                <input
                  type="number"
                  autoFocus
                  min="1"
                  max="100"
                  value={currentGuess}
                  onChange={(e) => setCurrentGuess(e.target.value)}
                  placeholder="?"
                  className="flex-1 text-center text-2xl font-bold border-2 border-gray-100 rounded-xl focus:border-indigo-500 outline-none p-2"
                />
                <button
                  type="submit"
                  className="bg-indigo-600 text-white px-6 rounded-xl font-bold hover:bg-indigo-700 transition-colors"
                >
                  입력
                </button>
              </form>

              <div className="border-t pt-4">
                <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">최근 기록</h3>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {history.length === 0 ? (
                    <p className="text-center text-sm text-gray-400 py-4">숫자를 입력하여 추측을 시작하세요!</p>
                  ) : (
                    history.map((h, i) => (
                      <div key={i} className={`flex items-center justify-between p-3 rounded-lg ${i === 0 ? 'bg-indigo-50 border border-indigo-100' : 'bg-gray-50'}`}>
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-bold text-indigo-700">{h.number}</span>
                          {h.hint === 'High' ? (
                            <span className="text-red-500 flex items-center text-xs gap-1 font-medium">
                              <ChevronDown className="w-3 h-3" /> 낮춰보세요
                            </span>
                          ) : (
                            <span className="text-blue-500 flex items-center text-xs gap-1 font-medium">
                              <ChevronUp className="w-3 h-3" /> 높여보세요
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-gray-400">{h.time}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {gameStatus === GameStatus.FINISHED && (
            <div className="text-center space-y-6 py-4 animate-in zoom-in-95 duration-500">
              <div className="w-20 h-20 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-2">
                <Trophy className="w-10 h-10" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-800">축하합니다!</h2>
                <p className="text-gray-500">정답은 <span className="font-bold text-indigo-600">{targetNumber}</span>였습니다.</p>
              </div>

              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-4 rounded-xl">
                <div>
                  <div className="text-xs text-gray-400 uppercase">시도 횟수</div>
                  <div className="text-xl font-bold">{history.length + 1}회</div>
                </div>
                <div>
                  <div className="text-xs text-gray-400 uppercase">걸린 시간</div>
                  <div className="text-xl font-bold">{elapsed}초</div>
                </div>
              </div>

              {isBestRecord && (
                <div className="bg-yellow-50 text-yellow-700 p-3 rounded-lg border border-yellow-200 text-sm font-bold flex items-center justify-center gap-2">
                  <Trophy className="w-4 h-4" />
                  새로운 역대 최고 기록입니다!
                </div>
              )}

              <button
                onClick={resetGame}
                className="w-full bg-slate-800 hover:bg-slate-900 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all active:scale-95"
              >
                <RotateCcw className="w-5 h-5" />
                다시 하기
              </button>
            </div>
          )}
        </div>
      </div>
      
      <p className="mt-8 text-sm text-gray-400">
        Powered by Gemini & Supabase
      </p>
    </div>
  );
};

export default App;
