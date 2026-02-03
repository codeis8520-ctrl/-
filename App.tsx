
import React, { useState, useEffect } from 'react';
import GameEngine from './components/GameEngine';
import { GameState } from './types';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.LOGIN);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [error, setError] = useState('');

  // Check if user is already "logged in" on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('slither_user');
    if (savedUser) {
      setPlayerName(savedUser);
      setGameState(GameState.MENU);
    }
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields');
      return;
    }
    
    // Simulated successful login
    const nickname = email.split('@')[0].toUpperCase();
    setPlayerName(nickname);
    localStorage.setItem('slither_user', nickname);
    setGameState(GameState.MENU);
    setError('');
  };

  const handleLogout = () => {
    localStorage.removeItem('slither_user');
    setGameState(GameState.LOGIN);
    setEmail('');
    setPassword('');
  };

  const handleStart = () => {
    setGameState(GameState.PLAYING);
  };

  return (
    <div className="w-screen h-screen bg-neutral-950 flex flex-col items-center justify-center overflow-hidden">
      {gameState === GameState.LOGIN && (
        <div className="z-50 max-w-md w-full p-10 bg-neutral-900/40 backdrop-blur-3xl border border-white/10 rounded-[2.5rem] shadow-2xl flex flex-col items-center animate-in fade-in zoom-in duration-500">
          <div className="mb-10 text-center">
            <h1 className="text-5xl font-black text-white tracking-tighter mb-2">
              SLITHER<span className="text-blue-500">PRO</span>
            </h1>
            <p className="text-neutral-500 text-xs font-bold uppercase tracking-[0.2em]">Secure Access Portal</p>
          </div>

          <form onSubmit={handleLogin} className="w-full space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">Email Address</label>
              <input
                type="email"
                placeholder="pilot@slither.pro"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-white placeholder-neutral-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">Access Key</label>
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-5 py-4 text-white placeholder-neutral-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-medium"
              />
            </div>
            
            {error && <div className="text-red-400 text-[10px] font-bold uppercase text-center">{error}</div>}

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl transition-all shadow-lg active:scale-[0.98] text-sm tracking-widest mt-4"
            >
              AUTHENTICATE
            </button>
          </form>
          
          <div className="mt-8 text-neutral-600 text-[10px] font-bold uppercase tracking-widest">
            v4.0 Enterprise Neural Link
          </div>
        </div>
      )}

      {gameState === GameState.MENU && (
        <div className="z-50 max-w-md w-full p-12 bg-neutral-900/40 backdrop-blur-3xl border border-white/10 rounded-[3rem] shadow-2xl flex flex-col items-center animate-in fade-in zoom-in duration-700">
          <div className="mb-12 text-center">
            <div className="inline-block px-4 py-1.5 bg-blue-500/10 border border-blue-500/20 rounded-full text-[10px] font-black text-blue-400 tracking-[0.4em] uppercase mb-6">
              Authenticated Session
            </div>
            <h1 className="text-6xl font-black text-white tracking-tighter mb-2 leading-none">
              WELCOME, <span className="text-blue-500">{playerName}</span>
            </h1>
            <p className="text-neutral-500 text-sm font-bold tracking-widest uppercase">Agent status: Active</p>
          </div>

          <div className="w-full space-y-4">
            <button
              onClick={handleStart}
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-black py-6 rounded-2xl transition-all shadow-[0_25px_50px_-12px_rgba(37,99,235,0.5)] active:scale-[0.97] text-xl tracking-[0.2em]"
            >
              LAUNCH SIMULATION
            </button>
            <button
              onClick={handleLogout}
              className="w-full bg-white/5 hover:bg-white/10 text-white/60 font-bold py-4 rounded-2xl transition-all text-xs tracking-[0.2em] uppercase border border-white/5"
            >
              Terminte Link (Logout)
            </button>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 w-full opacity-60">
            <div className="bg-white/5 p-5 rounded-[1.5rem] border border-white/5 text-center">
              <div className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-black mb-1">Pop. Index</div>
              <div className="text-xs text-blue-400 font-black">28 DYNAMIC</div>
            </div>
            <div className="bg-white/5 p-5 rounded-[1.5rem] border border-white/5 text-center">
              <div className="text-[9px] text-white/40 uppercase tracking-[0.2em] font-black mb-1">Protocol</div>
              <div className="text-xs text-green-400 font-black">STABLE</div>
            </div>
          </div>
        </div>
      )}

      {gameState === GameState.PLAYING && (
        <GameEngine playerName={playerName} />
      )}

      {/* Atmospheric Backgrounds for Non-Game States */}
      {(gameState === GameState.LOGIN || gameState === GameState.MENU) && (
          <div className="absolute inset-0 -z-10 pointer-events-none overflow-hidden">
            <div className="absolute -top-1/4 -left-1/4 w-[1000px] h-[1000px] bg-blue-600/10 rounded-full blur-[200px] animate-pulse"></div>
            <div className="absolute -bottom-1/4 -right-1/4 w-[1000px] h-[1000px] bg-indigo-600/10 rounded-full blur-[200px] animate-pulse delay-1000"></div>
            <div className="absolute inset-0 opacity-[0.05] [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:60px_60px]"></div>
          </div>
      )}
    </div>
  );
};

export default App;
