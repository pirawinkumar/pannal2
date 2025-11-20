
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GAME_CONFIG, MAP_DATA, ACHIEVEMENTS } from '../constants';
import { GameNode, NodeType, Obstacle, PlayerState, Particle } from '../types';
import { playSound } from '../services/sound';
import { MapPin, AlertTriangle, Wind, CloudFog } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface GameProps {
  isNight: boolean;
  isSoundOn: boolean;
  onUpdateStats: (stats: { score: number; location: string; hp: number }) => void;
  onAchievement: (ach: string) => void;
}

const Game: React.FC<GameProps> = ({ isNight, isSoundOn, onUpdateStats, onAchievement }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  
  // Game State Refs
  const playerRef = useRef<PlayerState>({ x: 0, y: 0, vx: 0, vy: 0, hp: 100, maxHp: 100 });
  
  // Input State: Separated sources to prevent conflict
  const controlsRef = useRef({
    keys: { x: 0, y: 0 },      // Keyboard (WASD/Arrows)
    external: { x: 0, y: 0 },  // DOM Controls (Sidebar DPad)
    joystick: { x: 0, y: 0 },  // Canvas Touch Joystick
    isBoosting: false
  });

  // Canvas Joystick State
  const joyRef = useRef({
    active: false,
    touchId: null as number | null,
    baseX: 120, // Default, updated on resize
    baseY: 0,   // Updated on resize
    stickX: 0,
    stickY: 0,
    maxDist: 50,
    baseRadius: 60,
    handleRadius: 35
  });

  const facingRef = useRef<number>(1); // 1 = Right, -1 = Left
  const obstaclesRef = useRef<Obstacle[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const cameraRef = useRef({ x: 0, y: 0 });
  const nodesRef = useRef<GameNode[]>(JSON.parse(JSON.stringify(MAP_DATA)));
  const visitedIdsRef = useRef<Set<string>>(new Set(['pannal']));
  const scoreRef = useRef(0);
  const lastLocationRef = useRef<string>("Wilderness");
  
  const [toast, setToast] = useState<string | null>(null);

  // Helper to spawn particles
  const spawnParticles = (x: number, y: number, count: number, color: string) => {
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x, y,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5,
        life: 1.0,
        color
      });
    }
  };

  // Helper: Speak Location Name
  const speakLocation = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1.0;
      utterance.lang = 'en-IN';
      window.speechSynthesis.speak(utterance);
    }
  };

  // Helper: Create Obstacles
  const spawnObstacle = (px: number, py: number) => {
    const typeRoll = Math.random();
    let type: Obstacle['type'] = 'BIRD';
    let size = 20;
    let count = 1;
    
    // Probabilities
    if (typeRoll > 0.96) { type = 'BLACK_HOLE'; size = 40; } 
    else if (typeRoll > 0.92) { type = 'INTERCEPTOR'; size = 28; } 
    else if (typeRoll > 0.86) { type = 'MISSILE'; size = 12; } 
    else if (typeRoll > 0.78) { type = 'SWARMER'; size = 10; count = 4; } 
    else if (typeRoll > 0.65) { type = 'RIVAL'; size = 18; } 
    else if (typeRoll > 0.58) { type = 'DRONE'; size = 25; } 
    else if (typeRoll > 0.52) { type = 'PULSE'; size = 30; } 
    else if (typeRoll > 0.46) { type = 'GLITCH'; size = 50; } 
    else if (typeRoll > 0.35) { type = 'SPIKE'; size = 20; } 
    else if (typeRoll > 0.2) { type = 'WIND'; size = 20; } 
    else if (typeRoll > 0.1) { type = 'FOG'; size = 100; } 
    else { type = 'BIRD'; }

    const spawnDistMin = 600;
    const spawnDistMax = 1000;

    for(let i=0; i<count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = spawnDistMin + Math.random() * (spawnDistMax - spawnDistMin);
      
      obstaclesRef.current.push({
        id: Math.random().toString(36).substr(2, 9),
        x: px + Math.cos(angle) * dist + (Math.random() * 50),
        y: py + Math.sin(angle) * dist + (Math.random() * 50),
        type,
        dx: (Math.random() - 0.5) * 2,
        dy: (Math.random() - 0.5) * 2,
        size,
        state: Math.random() * Math.PI * 2 
      });
    }
  };

  // Touch Event Handlers for Joystick
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const j = joyRef.current;
      const rect = canvas.getBoundingClientRect();

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        const tx = t.clientX - rect.left;
        const ty = t.clientY - rect.top;
        const dist = Math.hypot(tx - j.baseX, ty - j.baseY);

        // Check if touch is within activation radius (base radius + margin)
        if (dist < j.baseRadius * 2 && j.touchId === null) {
          j.touchId = t.identifier;
          j.active = true;
          
          // Calculate initial stick position
          let dx = tx - j.baseX;
          let dy = ty - j.baseY;
          const dragDist = Math.hypot(dx, dy);
          
          // Clamp to max distance
          if (dragDist > j.maxDist) {
             const angle = Math.atan2(dy, dx);
             dx = Math.cos(angle) * j.maxDist;
             dy = Math.sin(angle) * j.maxDist;
          }
          
          j.stickX = dx;
          j.stickY = dy;
          
          // Update control state
          controlsRef.current.joystick.x = j.stickX / j.maxDist;
          controlsRef.current.joystick.y = j.stickY / j.maxDist;
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const j = joyRef.current;
      if (!j.active) return;

      const rect = canvas.getBoundingClientRect();

      for (let i = 0; i < e.changedTouches.length; i++) {
        const t = e.changedTouches[i];
        if (t.identifier === j.touchId) {
          const tx = t.clientX - rect.left;
          const ty = t.clientY - rect.top;
          
          let dx = tx - j.baseX;
          let dy = ty - j.baseY;
          const dist = Math.hypot(dx, dy);

          if (dist > j.maxDist) {
            const angle = Math.atan2(dy, dx);
            dx = Math.cos(angle) * j.maxDist;
            dy = Math.sin(angle) * j.maxDist;
          }

          j.stickX = dx;
          j.stickY = dy;

          controlsRef.current.joystick.x = j.stickX / j.maxDist;
          controlsRef.current.joystick.y = j.stickY / j.maxDist;
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      e.preventDefault();
      const j = joyRef.current;
      
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === j.touchId) {
          j.active = false;
          j.touchId = null;
          
          // Snap back
          j.stickX = 0;
          j.stickY = 0;
          controlsRef.current.joystick.x = 0;
          controlsRef.current.joystick.y = 0;
        }
      }
    };

    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
    canvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
      canvas.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, []);


  // Loop
  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 1. Update Physics
    const p = playerRef.current;
    
    // Combine Inputs
    const c = controlsRef.current;
    const rawX = c.keys.x + c.external.x + c.joystick.x;
    const rawY = c.keys.y + c.external.y + c.joystick.y;
    
    // Clamp Input Vector
    const inputX = Math.max(-1, Math.min(1, rawX));
    const inputY = Math.max(-1, Math.min(1, rawY));

    // Update facing direction
    if (inputX !== 0) {
      facingRef.current = inputX > 0 ? 1 : -1;
    }

    // Boost Multiplier
    const isBoosting = c.isBoosting;
    const speedMult = isBoosting ? 2.0 : 1.0;
    const maxSpeed = isBoosting ? GAME_CONFIG.PLAYER_MAX_SPEED * 1.5 : GAME_CONFIG.PLAYER_MAX_SPEED;

    // Input acceleration
    p.vx += inputX * GAME_CONFIG.PLAYER_SPEED * speedMult;
    p.vy += inputY * GAME_CONFIG.PLAYER_SPEED * speedMult;
    
    // Friction
    p.vx *= GAME_CONFIG.PLAYER_FRICTION;
    p.vy *= GAME_CONFIG.PLAYER_FRICTION;

    // Cap speed
    const speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
    if (speed > maxSpeed) {
      p.vx = (p.vx / speed) * maxSpeed;
      p.vy = (p.vy / speed) * maxSpeed;
    }

    p.x += p.vx;
    p.y += p.vy;

    // Spawn Trail if boosting
    if (isBoosting && speed > 2) {
        if (Math.random() > 0.5) {
            spawnParticles(p.x, p.y, 1, '#fbbf24');
        }
    }

    // Camera follow
    cameraRef.current.x += (p.x - cameraRef.current.x) * GAME_CONFIG.CAMERA_SMOOTHING;
    cameraRef.current.y += (p.y - cameraRef.current.y) * GAME_CONFIG.CAMERA_SMOOTHING;

    // 2. Game Logic (Collisions, Nodes, Obstacles) -> UNCHANGED LOGIC
    
    let currentLocationName = "Wilderness";
    
    nodesRef.current.forEach(node => {
      const dist = Math.hypot(node.x - p.x, node.y - p.y);
      if (dist < GAME_CONFIG.NODE_TRIGGER_RADIUS + 20) currentLocationName = node.name;
      if (dist < GAME_CONFIG.NODE_TRIGGER_RADIUS) {
        if (!visitedIdsRef.current.has(node.id)) {
          visitedIdsRef.current.add(node.id);
          node.visited = true;
          const points = node.type === NodeType.HUB || node.type === NodeType.BEACH ? 20 : 10;
          scoreRef.current += points;
          if (isSoundOn) playSound('unlock');
          setToast(`Discovered: ${node.name} (+${points})`);
          spawnParticles(node.x, node.y, 20, '#4ade80');
          const visitedArr = Array.from(visitedIdsRef.current);
          ACHIEVEMENTS.forEach(ach => { if (ach.condition(visitedArr)) onAchievement(ach.title); });
        }
      }
    });

    if (currentLocationName !== lastLocationRef.current) {
      if (currentLocationName !== "Wilderness" && isSoundOn) speakLocation(currentLocationName);
      lastLocationRef.current = currentLocationName;
    }

    if (Math.random() < 0.025 && obstaclesRef.current.length < 50) spawnObstacle(p.x, p.y);

    obstaclesRef.current = obstaclesRef.current.filter(obs => {
      // Obstacle Logic update
      if (obs.type === 'BIRD' || obs.type === 'WIND') {
        obs.x += obs.dx + Math.sin(Date.now() / 1000) * 0.5;
        obs.y += obs.dy;
      } else if (obs.type === 'DRONE') {
        const angle = Math.atan2(p.y - obs.y, p.x - obs.x);
        obs.x += Math.cos(angle) * 1.8; obs.y += Math.sin(angle) * 1.8; obs.state += 0.15; 
      } else if (obs.type === 'PULSE') {
        obs.state += 0.05;
      } else if (obs.type === 'GLITCH') {
        obs.state += 0.5;
      } else if (obs.type === 'MISSILE') {
        const angle = Math.atan2(p.y - obs.y, p.x - obs.x);
        obs.dx += Math.cos(angle) * 0.25; obs.dy += Math.sin(angle) * 0.25;
        obs.dx *= 0.95; obs.dy *= 0.95; obs.x += obs.dx; obs.y += obs.dy;
        obs.state = Math.atan2(obs.dy, obs.dx);
        if(Math.random() > 0.3) spawnParticles(obs.x, obs.y, 1, isNight ? '#f97316' : '#ef4444');
      } else if (obs.type === 'BLACK_HOLE') {
        const dx = obs.x - p.x; const dy = obs.y - p.y; const dist = Math.hypot(dx, dy);
        if (dist < 400 && dist > 10) { const force = 150 / dist; p.vx += (dx / dist) * force * 0.05; p.vy += (dy / dist) * force * 0.05; }
        obs.state += 0.03;
      } else if (obs.type === 'SWARMER') {
        const angle = Math.atan2(p.y - obs.y, p.x - obs.x); const noise = (Math.random() - 0.5) * 1.0;
        obs.dx += Math.cos(angle + noise) * 0.3; obs.dy += Math.sin(angle + noise) * 0.3;
        obs.dx *= 0.92; obs.dy *= 0.92; obs.x += obs.dx; obs.y += obs.dy; obs.state += 0.2;
      } else if (obs.type === 'RIVAL') {
        const angle = Math.atan2(p.y - obs.y, p.x - obs.x); const wobble = Math.sin(Date.now() * 0.008 + parseInt(obs.id, 36)) * 2.0;
        obs.dx += Math.cos(angle + wobble) * 0.6; obs.dy += Math.sin(angle + wobble) * 0.6;
        obs.dx *= 0.9; obs.dy *= 0.9; obs.x += obs.dx * 3.5; obs.y += obs.dy * 3.5;
        obs.state = Math.atan2(obs.dy, obs.dx);
        if (Math.random() > 0.7) spawnParticles(obs.x, obs.y, 1, '#ef4444');
      } else if (obs.type === 'INTERCEPTOR') {
        const angle = Math.atan2(p.y - obs.y, p.x - obs.x);
        obs.dx += Math.cos(angle) * 0.15; obs.dy += Math.sin(angle) * 0.15;
        obs.dx *= 0.96; obs.dy *= 0.96; obs.x += obs.dx * 2.5; obs.y += obs.dy * 2.5; obs.state += 0.2;
      }

      const distToPlayer = Math.hypot(obs.x - p.x, obs.y - p.y);
      let collisionRadius = obs.size;
      if (obs.type === 'PULSE') collisionRadius = obs.size + Math.sin(obs.state) * 10;
      else if (obs.type === 'BLACK_HOLE') collisionRadius = 10;

      if (distToPlayer < (collisionRadius + GAME_CONFIG.PLAYER_RADIUS)) {
        scoreRef.current = Math.max(0, scoreRef.current - 0.2);
        if (obs.type === 'SPIKE' || obs.type === 'BIRD') { p.hp -= 0.5; if (Math.random() > 0.8 && isSoundOn) playSound('hit'); }
        else if (obs.type === 'WIND') { p.vx += obs.dx * 0.5; p.vy += obs.dy * 0.5; }
        else if (obs.type === 'DRONE') { p.hp -= 0.8; if (Math.random() > 0.9 && isSoundOn) playSound('hit'); }
        else if (obs.type === 'PULSE') { p.hp -= 1.5; const angle = Math.atan2(p.y - obs.y, p.x - obs.x); p.vx += Math.cos(angle) * 8; p.vy += Math.sin(angle) * 8; if (isSoundOn) playSound('hit'); }
        else if (obs.type === 'GLITCH') { if (Math.random() > 0.8) { p.vx += (Math.random() - 0.5) * 10; p.vy += (Math.random() - 0.5) * 10; } }
        else if (obs.type === 'MISSILE') { p.hp -= 15; scoreRef.current = Math.max(0, scoreRef.current - 5); spawnParticles(p.x, p.y, 15, '#ef4444'); if (isSoundOn) playSound('hit'); return false; }
        else if (obs.type === 'BLACK_HOLE') { p.hp -= 0.5; }
        else if (obs.type === 'SWARMER') { p.hp -= 0.2; }
        else if (obs.type === 'RIVAL') { p.hp -= 5; const angle = Math.atan2(p.y - obs.y, p.x - obs.x); p.vx += Math.cos(angle) * 10; p.vy += Math.sin(angle) * 10; obs.dx *= -1; obs.dy *= -1; if (isSoundOn) playSound('hit'); spawnParticles(p.x, p.y, 5, '#ffffff'); }
        else if (obs.type === 'INTERCEPTOR') { p.hp -= 8; const angle = Math.atan2(p.y - obs.y, p.x - obs.x); p.vx += Math.cos(angle) * 15; p.vy += Math.sin(angle) * 15; if (isSoundOn) playSound('hit'); spawnParticles(p.x, p.y, 8, '#3b82f6'); }
      }
      const distToCam = Math.hypot(obs.x - cameraRef.current.x, obs.y - cameraRef.current.y);
      return distToCam < 1800;
    });

    if (requestRef.current && requestRef.current % 10 === 0) {
      onUpdateStats({
        score: Math.floor(scoreRef.current),
        location: currentLocationName,
        hp: Math.max(0, Math.ceil(p.hp))
      });
    }

    // 3. Drawing
    const width = canvas.width;
    const height = canvas.height;
    const cx = width / 2 - cameraRef.current.x;
    const cy = height / 2 - cameraRef.current.y;

    ctx.fillStyle = isNight ? '#0f172a' : '#ecfdf5';
    ctx.fillRect(0, 0, width, height);

    // Draw World (Camera Transformed)
    ctx.save();
    ctx.translate(cx, cy);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    nodesRef.current.forEach(node => {
      node.connections.forEach(connId => {
        const target = nodesRef.current.find(n => n.id === connId);
        if (target) {
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(target.x, target.y);
          const isDiscoveredPath = visitedIdsRef.current.has(node.id) && visitedIdsRef.current.has(target.id);
          ctx.lineWidth = isDiscoveredPath ? 12 : 8;
          ctx.strokeStyle = isNight ? (isDiscoveredPath ? '#6366f1' : '#334155') : (isDiscoveredPath ? '#93c5fd' : '#cbd5e1');
          ctx.stroke();
        }
      });
    });

    nodesRef.current.forEach(node => {
      const isVisited = visitedIdsRef.current.has(node.id);
      const dist = Math.hypot(node.x - p.x, node.y - p.y);
      const isActive = dist < GAME_CONFIG.NODE_TRIGGER_RADIUS; 
      let nodeColor; let radius; let textColor;
      if (isActive) { nodeColor = '#22c55e'; radius = 30; textColor = isNight ? '#fff' : '#166534'; } 
      else if (isVisited) { nodeColor = isNight ? '#0ea5e9' : '#3b82f6'; radius = 20; textColor = isNight ? '#e2e8f0' : '#334155'; } 
      else { nodeColor = isNight ? '#1e293b' : '#94a3b8'; radius = 15; textColor = isNight ? '#64748b' : '#64748b'; }
      ctx.beginPath(); ctx.arc(node.x, node.y, radius, 0, Math.PI * 2); ctx.fillStyle = nodeColor; ctx.fill();
      if (isActive) { ctx.shadowBlur = 25; ctx.shadowColor = '#22c55e'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.stroke(); ctx.shadowBlur = 0; } 
      else if (isVisited) { ctx.strokeStyle = isNight ? '#7dd3fc' : '#bfdbfe'; ctx.lineWidth = 2; ctx.stroke(); }
      ctx.font = `bold ${isActive ? '18px' : (isVisited ? '14px' : '12px')} Outfit`; ctx.fillStyle = textColor; ctx.textAlign = 'center'; ctx.fillText(node.name, node.x, node.y - (radius + 15));
    });

    obstaclesRef.current.forEach(obs => {
      ctx.save(); ctx.translate(obs.x, obs.y);
      if (obs.type === 'FOG') { ctx.globalAlpha = 0.6; ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(0, 0, obs.size, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; } 
      else if (obs.type === 'SPIKE') { ctx.fillStyle = '#ef4444'; ctx.beginPath(); for (let i = 0; i < 5; i++) { ctx.rotate((Math.PI * 2) / 5); ctx.lineTo(0, -obs.size); ctx.lineTo(10, 0); } ctx.fill(); } 
      else if (obs.type === 'DRONE') { ctx.rotate(obs.state); ctx.fillStyle = isNight ? '#f43f5e' : '#dc2626'; ctx.fillRect(-8, -8, 16, 16); ctx.fillStyle = '#38bdf8'; [[-12,-12], [12,-12], [12,12], [-12,12]].forEach(([dx, dy]) => { ctx.beginPath(); ctx.arc(dx, dy, 5, 0, Math.PI*2); ctx.fill(); }); ctx.rotate(-obs.state); const angleToPlayer = Math.atan2(p.y - obs.y, p.x - obs.x); ctx.rotate(angleToPlayer); ctx.fillStyle = 'rgba(255, 50, 50, 0.2)'; ctx.beginPath(); ctx.moveTo(0,0); ctx.arc(0, 0, 80, -0.3, 0.3); ctx.fill(); } 
      else if (obs.type === 'PULSE') { const r = obs.size + Math.sin(obs.state) * 10; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = 'rgba(239, 68, 68, 0.3)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill(); } 
      else if (obs.type === 'GLITCH') { ctx.fillStyle = `rgba(${Math.random()*100}, 255, ${Math.random()*255}, 0.2)`; const w = obs.size * 1.8; const h = obs.size * 1.8; ctx.fillRect(-w/2 + Math.random()*4, -h/2 + Math.random()*4, w, h); ctx.fillStyle = 'rgba(0,0,0,0.3)'; for(let i=0; i<h; i+=8) { if(Math.random() > 0.5) ctx.fillRect(-w/2, -h/2 + i, w, 2); } } 
      else if (obs.type === 'MISSILE') { ctx.rotate(obs.state); ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-10, -6); ctx.lineTo(-10, 6); ctx.fill(); ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(-10, 0, 4 + Math.random()*3, 0, Math.PI*2); ctx.fill(); } 
      else if (obs.type === 'BLACK_HOLE') { ctx.rotate(obs.state); const grad = ctx.createRadialGradient(0,0,10, 0,0, obs.size); grad.addColorStop(0, '#000'); grad.addColorStop(0.5, '#7e22ce'); grad.addColorStop(1, 'transparent'); ctx.fillStyle = grad; ctx.beginPath(); ctx.arc(0, 0, obs.size, 0, Math.PI*2); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.lineWidth = 2; for(let i=0; i<3; i++) { ctx.beginPath(); ctx.arc(0,0, obs.size * 0.6, i*2, i*2 + 1); ctx.stroke(); } ctx.fillStyle = '#000'; ctx.beginPath(); ctx.arc(0,0, 12, 0, Math.PI*2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); } 
      else if (obs.type === 'SWARMER') { ctx.rotate(obs.state); ctx.fillStyle = isNight ? '#a855f7' : '#9333ea'; ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-6, -6); ctx.lineTo(-2, 0); ctx.lineTo(-6, 6); ctx.fill(); } 
      else if (obs.type === 'RIVAL') { ctx.rotate(obs.state); ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(-8, -6); ctx.lineTo(-4, 0); ctx.lineTo(-8, 6); ctx.fill(); ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke(); } 
      else if (obs.type === 'INTERCEPTOR') { const angle = Math.atan2(obs.dy, obs.dx); ctx.rotate(angle); ctx.fillStyle = '#1e293b'; ctx.fillRect(-14, -10, 28, 20); const phase = Math.sin(obs.state); ctx.fillStyle = phase > 0 ? '#3b82f6' : '#1e1e1e'; ctx.fillRect(-4, -8, 8, 6); ctx.fillStyle = phase <= 0 ? '#ef4444' : '#1e1e1e'; ctx.fillRect(-4, 2, 8, 6); ctx.fillStyle = '#94a3b8'; ctx.fillRect(4, -8, 6, 16); } 
      else { ctx.fillStyle = isNight ? '#f8fafc' : '#475569'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
    });

    particlesRef.current.forEach((part, i) => {
      part.x += part.vx; part.y += part.vy; part.life -= 0.02;
      if (part.life > 0) { ctx.globalAlpha = part.life; ctx.fillStyle = part.color; ctx.beginPath(); ctx.arc(part.x, part.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
    });
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);

    // Draw Player
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(facingRef.current, 1);
    const bikeColor = isNight ? '#38bdf8' : '#ef4444';
    const wheelColor = isNight ? '#cbd5e1' : '#334155';
    if (isNight) { ctx.save(); ctx.translate(10, -5); ctx.fillStyle = 'rgba(255, 255, 200, 0.15)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(80, -30); ctx.arc(80, 0, 30, -Math.PI / 2, Math.PI / 2); ctx.lineTo(80, 30); ctx.lineTo(0, 0); ctx.fill(); ctx.restore(); }
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(-10, 8, 5, 0, Math.PI * 2); ctx.arc(12, 8, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = wheelColor; ctx.beginPath(); ctx.arc(-10, 8, 2, 0, Math.PI * 2); ctx.arc(12, 8, 2, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = bikeColor; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(-10, 8); ctx.lineTo(-4, 0); ctx.lineTo(8, 0); ctx.lineTo(12, 8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(6, -8); ctx.lineTo(4, -8); ctx.stroke();
    ctx.fillStyle = '#1e293b'; ctx.fillRect(-8, -2, 7, 3);
    ctx.strokeStyle = isNight ? '#334155' : '#1e293b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(0, 4); ctx.lineTo(-2, 8); ctx.stroke();
    ctx.strokeStyle = isNight ? '#60a5fa' : '#3b82f6'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(3, -12); ctx.stroke();
    ctx.fillStyle = '#facc15'; ctx.beginPath(); ctx.arc(4, -16, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#000'; ctx.fillRect(7, -18, 2, 3);
    ctx.strokeStyle = isNight ? '#93c5fd' : '#60a5fa'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(3, -12); ctx.lineTo(5, -8); ctx.stroke();
    ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(7, -5, 2, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'destination-over'; ctx.shadowBlur = 15; ctx.shadowColor = bikeColor; ctx.fillStyle = bikeColor; ctx.beginPath(); ctx.ellipse(0, 10, 12, 4, 0, 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
    ctx.restore();

    ctx.restore(); // Restore from World Transform

    // --- UI LAYER (Canvas Joystick) ---
    const j = joyRef.current;
    
    // Draw Joystick Base
    ctx.save();
    ctx.beginPath();
    ctx.arc(j.baseX, j.baseY, j.baseRadius, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.stroke();
    ctx.fill();

    // Draw Joystick Handle
    ctx.beginPath();
    ctx.arc(j.baseX + j.stickX, j.baseY + j.stickY, j.handleRadius, 0, Math.PI * 2);
    // Glassy gradient for handle
    const grad = ctx.createRadialGradient(j.baseX + j.stickX - 10, j.baseY + j.stickY - 10, 5, j.baseX + j.stickX, j.baseY + j.stickY, j.handleRadius);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(1, 'rgba(220, 220, 220, 0.8)');
    ctx.fillStyle = grad;
    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fill();
    ctx.restore();


    requestRef.current = requestAnimationFrame(animate);
  }, [isNight, isSoundOn, onUpdateStats, onAchievement]);

  useEffect(() => {
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
    requestRef.current = requestAnimationFrame(animate);
    
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        // Update Joystick Position (Bottom Left)
        const j = joyRef.current;
        j.baseX = 100; 
        j.baseY = window.innerHeight - 100;
      }
    };
    
    window.addEventListener('resize', handleResize);
    handleResize();

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      window.removeEventListener('resize', handleResize);
    };
  }, [animate]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'w') controlsRef.current.keys.y = -1;
      if (e.key === 'ArrowDown' || e.key === 's') controlsRef.current.keys.y = 1;
      if (e.key === 'ArrowLeft' || e.key === 'a') controlsRef.current.keys.x = -1;
      if (e.key === 'ArrowRight' || e.key === 'd') controlsRef.current.keys.x = 1;
      if (e.key === ' ') controlsRef.current.isBoosting = true;
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'w' || e.key === 's') controlsRef.current.keys.y = 0;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'a' || e.key === 'd') controlsRef.current.keys.x = 0;
      if (e.key === ' ') controlsRef.current.isBoosting = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Expose handlers
  window.handleJoystickMove = (x: number, y: number) => {
    // Used by Sidebar DPad
    controlsRef.current.external.x = x;
    controlsRef.current.external.y = -y; 
  };
  window.handleJoystickStop = () => {
    controlsRef.current.external.x = 0;
    controlsRef.current.external.y = 0;
  };
  window.handleActionStart = () => {
    controlsRef.current.isBoosting = true;
  };
  window.handleActionEnd = () => {
    controlsRef.current.isBoosting = false;
  };

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  return (
    <div className="relative w-full h-full">
      <canvas ref={canvasRef} className="block w-full h-full" />
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="absolute top-24 left-1/2 transform -translate-x-1/2 bg-black/70 backdrop-blur-md text-white px-6 py-3 rounded-full font-bold border border-yellow-400/50 shadow-lg z-30"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

declare global {
  interface Window {
    handleJoystickMove: (x: number, y: number) => void;
    handleJoystickStop: () => void;
    handleActionStart: () => void;
    handleActionEnd: () => void;
  }
}

export default Game;
