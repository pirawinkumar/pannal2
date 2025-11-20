
import React, { useState } from 'react';
import Game from './components/Game';
import { DPad, ActionButton } from './components/TouchControls';
import { Moon, Sun, Trophy, Navigation, Volume2, VolumeX, Activity } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function App() {
  const [isNight, setIsNight] = useState(false);
  const [isSoundOn, setIsSoundOn] = useState(true);
  const [stats, setStats] = useState({ score: 0, location: 'Pannal', hp: 100 });
  const [achievements, setAchievements] = useState<string[]>([]);
  const [showAchievement, setShowAchievement] = useState<string | null>(null);
  
  const handleAchievement = (title: string) => {
    if (!achievements.includes(title)) {
      setAchievements(prev => [...prev, title]);
      setShowAchievement(title);
      setTimeout(() => setShowAchievement(null), 4000);
    }
  };

  return (
    <div className={`relative w-full h-dvh overflow-hidden transition-colors duration-1000 ${isNight ? 'bg-slate-900' : 'bg-emerald-50'}`}>
      
      {/* --- LAYER 1: GAME MAP (Full View Background) --- */}
      <div className="absolute inset-0 z-0">
        <Game 
          isNight={isNight} 
          isSoundOn={isSoundOn}
          onUpdateStats={setStats} 
          onAchievement={handleAchievement}
        />
      </div>

      {/* --- LAYER 2: HUD OVERLAY --- */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between">
        
        {/* NEW: TOP LEFT HUD (Score & Controls) */}
        <div className="absolute top-6 left-6 z-50 flex flex-col gap-3 pointer-events-auto items-start">
          {/* Score Display */}
          <div className="flex items-center gap-3 bg-slate-900/60 backdrop-blur-md px-5 py-2.5 rounded-full border border-white/10 shadow-xl">
            <Trophy size={20} className="text-yellow-400" />
            <span className="text-yellow-400 font-mono font-bold text-2xl tracking-widest">
              {stats.score.toString().padStart(5, '0')}
            </span>
          </div>

          {/* Control Toggles Row */}
          <div className="flex gap-3">
            <button 
              onClick={() => setIsSoundOn(!isSoundOn)}
              className="p-3 rounded-full bg-slate-900/60 backdrop-blur-md border border-white/10 hover:bg-white/10 active:scale-95 transition-all text-white shadow-lg"
              aria-label="Toggle Sound"
            >
              {isSoundOn ? <Volume2 size={20} /> : <VolumeX size={20} className="opacity-50" />}
            </button>

            <button 
              onClick={() => setIsNight(!isNight)}
              className="p-3 rounded-full bg-slate-900/60 backdrop-blur-md border border-white/10 hover:bg-white/10 active:scale-95 transition-all text-white shadow-lg"
              aria-label="Toggle Theme"
            >
              {isNight ? <Sun size={20} className="text-yellow-400" /> : <Moon size={20} />}
            </button>
          </div>
        </div>

        {/* TOP CENTER: Title Only */}
        <div className="w-full pt-6 flex flex-col items-center z-20 pointer-events-none">
          <motion.h1 
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="text-3xl md:text-5xl font-black uppercase tracking-[0.1em] text-transparent bg-clip-text bg-gradient-to-b from-white to-white/70 drop-shadow-2xl filter text-center px-4" 
            style={{ textShadow: '0 4px 12px rgba(0,0,0,0.5)' }}
          >
            Namma Pannal
          </motion.h1>
        </div>

        {/* LEFT SIDEBAR: Status & D-Pad (Desktop Only) */}
        <div className="absolute top-1/2 -translate-y-1/2 left-4 md:left-8 flex flex-col gap-4 pointer-events-auto w-52 md:w-64 hidden md:flex">
          
          {/* Status Card */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-white/10 p-4 rounded-2xl shadow-2xl text-white">
            
            {/* Location Display */}
            <div className="flex items-center gap-4 mb-4 pb-4 border-b border-white/10">
              <div className={`p-3 rounded-xl shadow-inner ${isNight ? 'bg-blue-500/20 text-blue-400' : 'bg-emerald-500/20 text-emerald-400'}`}>
                <Navigation size={24} />
              </div>
              <div className="overflow-hidden">
                <p className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-0.5">Current Zone</p>
                <p className="font-bold text-lg truncate leading-tight">{stats.location}</p>
              </div>
            </div>

            {/* Health Bar */}
            <div>
              <div className="flex justify-between items-center mb-2">
                <div className="flex items-center gap-2">
                    <Activity size={14} className="text-red-400" />
                    <p className="text-[10px] font-bold uppercase tracking-wider opacity-60">Hull Integrity</p>
                </div>
                <p className={`text-xs font-bold ${stats.hp < 30 ? 'text-red-500 animate-pulse' : 'text-white'}`}>{stats.hp}%</p>
              </div>
              <div className="w-full h-3 bg-black/40 rounded-full overflow-hidden border border-white/5 box-border">
                <motion.div 
                  className={`h-full ${stats.hp < 30 ? 'bg-red-500' : 'bg-gradient-to-r from-emerald-400 to-cyan-400'}`}
                  initial={{ width: '100%' }}
                  animate={{ width: `${stats.hp}%` }}
                  transition={{ type: 'spring', stiffness: 50, damping: 15 }}
                />
              </div>
            </div>
          </div>

          {/* Manual Touch Controls (In Sidebar for PC users) */}
          <div className="bg-slate-900/80 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl flex flex-col items-center justify-center py-4 gap-2">
              <div className="scale-90 origin-center">
                 <DPad onMove={(x, y) => window.handleJoystickMove && window.handleJoystickMove(x, y)} />
              </div>
              <div className="text-[10px] text-white/40 font-mono uppercase tracking-widest">Manual Override</div>
          </div>

        </div>
      </div>

      {/* --- MOBILE ELEMENTS --- */}
      <div className="absolute inset-0 pointer-events-none md:hidden z-50">
          
          {/* Top Right: Health Display (Moved here to balance Top Left Score) */}
          <div className="absolute top-6 right-6 pointer-events-auto">
             <div className="bg-slate-900/60 backdrop-blur-md rounded-full px-4 py-2 flex items-center gap-2 border border-white/10 shadow-xl">
                <Activity size={16} className="text-red-400" />
                <span className={`font-bold font-mono ${stats.hp < 30 ? 'text-red-500 animate-pulse' : 'text-white'}`}>{stats.hp}%</span>
             </div>
          </div>

          {/* Action Button (Bottom Right) - Boost/Dash */}
          <div className="absolute bottom-8 right-8 pointer-events-auto">
            <ActionButton 
              onPressStart={() => window.handleActionStart && window.handleActionStart()}
              onPressEnd={() => window.handleActionEnd && window.handleActionEnd()}
            />
          </div>
      </div>


      {/* --- Achievement Toast --- */}
      <AnimatePresence>
        {showAchievement && (
          <motion.div 
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 100, opacity: 0 }}
            className="absolute bottom-8 left-1/2 md:left-auto md:right-8 transform -translate-x-1/2 md:translate-x-0 z-50 pointer-events-none"
          >
            <div className="flex items-center gap-4 bg-gradient-to-r from-yellow-500 to-orange-600 text-white px-6 py-4 rounded-2xl shadow-2xl border border-white/20">
              <div className="bg-white/20 p-2 rounded-full">
                <Trophy size={24} className="text-white" />
              </div>
              <div>
                <p className="text-[10px] font-bold uppercase text-yellow-100 tracking-wider">Unlocked</p>
                <p className="font-bold text-lg leading-none">{showAchievement}</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- PC Controls Hint --- */}
      <div className="absolute bottom-4 left-4 z-0 opacity-30 hidden md:block pointer-events-none">
        <div className="bg-black/40 text-white px-4 py-2 rounded-lg text-xs font-mono backdrop-blur-sm">
          WASD to Move • SPACE to Boost
        </div>
      </div>

    </div>
  );
}

export default App;
