import React, { useState } from 'react';
import { Joystick } from 'react-joystick-component';
import { motion } from 'framer-motion';

interface Props {
  onMove: (x: number, y: number) => void;
  onStop: () => void;
  className?: string;
}

export const MobileJoystick: React.FC<Props> = ({ onMove, onStop, className = "" }) => {
  const [isActive, setIsActive] = useState(false);

  return (
    <motion.div 
      className={`relative z-50 flex items-center justify-center ${className}`}
      animate={{ scale: isActive ? 1.1 : 1 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
    >
      {/* Outer Glow Ring when active */}
      <motion.div 
        className="absolute inset-0 rounded-full bg-emerald-400/20 blur-xl"
        initial={{ opacity: 0 }}
        animate={{ opacity: isActive ? 1 : 0 }}
      />

      <Joystick 
        size={120} 
        sticky={false} 
        baseColor="rgba(255, 255, 255, 0.1)" 
        stickColor="rgba(255, 255, 255, 0.8)" 
        move={(e) => {
          if (e.x !== null && e.y !== null) {
            onMove(e.x, e.y);
          }
        }}
        start={() => setIsActive(true)}
        stop={() => {
          setIsActive(false);
          onStop();
        }}
      />
    </motion.div>
  );
};