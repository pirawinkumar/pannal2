import React, { useRef, useState } from 'react';
import { ChevronUp, ChevronDown, ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { motion } from 'framer-motion';

interface DPadProps {
  onMove: (x: number, y: number) => void;
}

export const DPad: React.FC<DPadProps> = ({ onMove }) => {
  const keys = useRef({ up: false, down: false, left: false, right: false });
  
  const handleInput = () => {
    let x = 0;
    let y = 0;
    if (keys.current.up) y += 1;
    if (keys.current.down) y -= 1;
    if (keys.current.left) x -= 1;
    if (keys.current.right) x += 1;
    
    // Normalize vector so diagonal movement isn't faster
    if (x !== 0 && y !== 0) {
      const len = Math.sqrt(x*x + y*y);
      x /= len;
      y /= len;
    }
    
    onMove(x, y);
  };

  const start = (k: keyof typeof keys.current) => (e: React.PointerEvent | React.TouchEvent) => {
    if (e.cancelable) e.preventDefault();
    keys.current[k] = true;
    handleInput();
  };

  const end = (k: keyof typeof keys.current) => (e: React.PointerEvent | React.TouchEvent) => {
    if (e.cancelable) e.preventDefault();
    keys.current[k] = false;
    handleInput();
  };

  const DButton = ({ dir, icon: Icon, className }: { dir: keyof typeof keys.current, icon: any, className: string }) => (
    <div
      className={`absolute flex items-center justify-center w-14 h-14 md:w-16 md:h-16 
                  bg-slate-900/40 backdrop-blur-md border border-white/20 rounded-full shadow-xl
                  active:bg-emerald-500 active:border-emerald-300 active:scale-95 transition-all duration-75
                  touch-none select-none cursor-pointer z-50 ${className}`}
      onPointerDown={start(dir)}
      onPointerUp={end(dir)}
      onPointerLeave={end(dir)}
      onPointerEnter={(e) => { 
        if(e.buttons > 0) {
            keys.current[dir] = true;
            handleInput();
        }
      }}
      onTouchStart={start(dir)}
      onTouchEnd={end(dir)}
    >
      <Icon size={32} className="text-white drop-shadow-md" strokeWidth={3} />
    </div>
  );

  return (
    <div className="relative w-48 h-48 pointer-events-auto opacity-70 hover:opacity-100 transition-opacity touch-none">
       <DButton dir="up" icon={ChevronUp} className="top-0 left-1/2 -translate-x-1/2" />
       <DButton dir="down" icon={ChevronDown} className="bottom-0 left-1/2 -translate-x-1/2" />
       <DButton dir="left" icon={ChevronLeft} className="left-0 top-1/2 -translate-y-1/2" />
       <DButton dir="right" icon={ChevronRight} className="right-0 top-1/2 -translate-y-1/2" />
       <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-white/10 rounded-full blur-[1px]" />
    </div>
  );
};

interface ActionButtonProps {
  onPressStart: () => void;
  onPressEnd: () => void;
}

export const ActionButton: React.FC<ActionButtonProps> = ({ onPressStart, onPressEnd }) => {
  return (
    <motion.button
      className="w-20 h-20 rounded-full bg-gradient-to-br from-orange-400/80 to-red-500/80 
                 backdrop-blur-md border-2 border-white/30 shadow-xl flex items-center justify-center
                 focus:outline-none touch-none"
      whileTap={{ scale: 0.9 }}
      initial={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 30 }}
      onPointerDown={(e) => { e.preventDefault(); onPressStart(); }}
      onPointerUp={(e) => { e.preventDefault(); onPressEnd(); }}
      onPointerLeave={(e) => { e.preventDefault(); onPressEnd(); }}
      onTouchStart={(e) => { e.preventDefault(); onPressStart(); }}
      onTouchEnd={(e) => { e.preventDefault(); onPressEnd(); }}
    >
      <Zap size={40} className="text-white drop-shadow-lg" fill="white" />
      <div className="absolute inset-0 rounded-full bg-white/20 blur-md opacity-0 active:opacity-100 transition-opacity" />
    </motion.button>
  );
};