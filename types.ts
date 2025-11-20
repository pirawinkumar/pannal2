
export enum NodeType {
  VILLAGE = 'VILLAGE',
  HUB = 'HUB',
  LAKE = 'LAKE',
  BEACH = 'BEACH'
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface GameNode {
  id: string;
  name: string;
  x: number;
  y: number;
  type: NodeType;
  connections: string[]; // IDs of connected nodes
  visited: boolean;
}

export interface Obstacle {
  id: string;
  x: number;
  y: number;
  type: 'BIRD' | 'SPIKE' | 'WIND' | 'FOG' | 'DRONE' | 'PULSE' | 'GLITCH' | 'MISSILE' | 'BLACK_HOLE' | 'SWARMER' | 'RIVAL' | 'INTERCEPTOR';
  dx: number;
  dy: number;
  size: number;
  state: number; // Animation state (rotation angle, pulse phase, etc)
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
}

export interface GameState {
  score: number;
  currentLocation: string;
  unlockedNodes: string[];
  isNight: boolean;
  isPlaying: boolean;
  achievements: string[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}
