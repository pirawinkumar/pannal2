import { GameNode, NodeType } from './types';

// Map Scale: 1 unit = ~10 meters visually.
// Pannal is center (0,0)

export const MAP_DATA: GameNode[] = [
  // Central Area
  { id: 'pannal', name: 'Pannal', x: 0, y: 0, type: NodeType.VILLAGE, connections: ['panchanathikulam', 'kadinevayal', 'ayakkaranbulam'], visited: true },
  
  // West
  { id: 'panchanathikulam', name: 'Panchanathikulam', x: -600, y: -100, type: NodeType.VILLAGE, connections: ['pannal', 'vaimedu'], visited: false },
  { id: 'vaimedu', name: 'Vaimedu', x: -1000, y: -400, type: NodeType.HUB, connections: ['panchanathikulam', 'thanikottagam', 'thulasiyapattinam'], visited: false },
  
  // West (Route extending from Vaimedu)
  { id: 'thulasiyapattinam', name: 'Thulasiyapattinam', x: -1400, y: -400, type: NodeType.VILLAGE, connections: ['vaimedu', 'muthupettai'], visited: false },
  { id: 'muthupettai', name: 'Muthupettai', x: -1800, y: -400, type: NodeType.HUB, connections: ['thulasiyapattinam', 'parakkalaikkottai'], visited: false },
  { id: 'parakkalaikkottai', name: 'Parakkalaikkottai', x: -2200, y: -400, type: NodeType.VILLAGE, connections: ['muthupettai', 'pattukottai'], visited: false },
  { id: 'pattukottai', name: 'Pattukottai', x: -2600, y: -400, type: NodeType.HUB, connections: ['parakkalaikkottai'], visited: false },

  // North-West (Route above Vaimedu)
  { id: 'thanikottagam', name: 'Thanikottagam', x: -1000, y: -700, type: NodeType.VILLAGE, connections: ['vaimedu', 'adhirangam'], visited: false },
  { id: 'adhirangam', name: 'Adhirangam', x: -1000, y: -1000, type: NodeType.VILLAGE, connections: ['thanikottagam', 'thiruthooraipoondi'], visited: false },
  { id: 'thiruthooraipoondi', name: 'Thiruthooraipoondi', x: -1000, y: -1400, type: NodeType.HUB, connections: ['adhirangam'], visited: false },

  // North
  { id: 'ayakkaranbulam', name: 'Ayakkaranbulam', x: 100, y: -500, type: NodeType.VILLAGE, connections: ['pannal', 'kuravapuram', 'marudur'], visited: false },
  { id: 'kuravapuram', name: 'Kuravapuram', x: 400, y: -800, type: NodeType.VILLAGE, connections: ['ayakkaranbulam', 'thopputhurai'], visited: false },

  // North-Central (Branch from Ayakkaranbulam)
  { id: 'marudur', name: 'Marudur Vadakku', x: -100, y: -850, type: NodeType.VILLAGE, connections: ['ayakkaranbulam', 'kariyapattinam'], visited: false },
  { id: 'kariyapattinam', name: 'Kariyapattinam', x: -200, y: -1200, type: NodeType.HUB, connections: ['marudur'], visited: false },

  // East (Coastal Route South)
  { id: 'thopputhurai', name: 'Thopputhurai', x: 1000, y: -600, type: NodeType.HUB, connections: ['kuravapuram', 'vedaranyam', 'sembodai'], visited: false },
  { id: 'vedaranyam', name: 'Vedaranyam', x: 1200, y: 200, type: NodeType.HUB, connections: ['thopputhurai', 'adhanur', 'kodiakkarai'], visited: false },
  
  // East (Coastal Route North Extension)
  { id: 'sembodai', name: 'Sembodai', x: 1000, y: -1000, type: NodeType.VILLAGE, connections: ['thopputhurai', 'kallimedu'], visited: false },
  { id: 'kallimedu', name: 'Kallimedu', x: 1000, y: -1400, type: NodeType.VILLAGE, connections: ['sembodai', 'kovilpathu'], visited: false },
  { id: 'kovilpathu', name: 'Kovilpathu', x: 1000, y: -1800, type: NodeType.VILLAGE, connections: ['kallimedu', 'thirupoondi'], visited: false },
  { id: 'thirupoondi', name: 'Thirupoondi', x: 1000, y: -2200, type: NodeType.HUB, connections: ['kovilpathu', 'velankanni'], visited: false },
  { id: 'velankanni', name: 'Velankanni', x: 1000, y: -2600, type: NodeType.HUB, connections: ['thirupoondi', 'nagapattinam'], visited: false },
  { id: 'nagapattinam', name: 'Nagapattinam', x: 1000, y: -3000, type: NodeType.HUB, connections: ['velankanni', 'nagoor'], visited: false },
  { id: 'nagoor', name: 'Nagoor', x: 1000, y: -3300, type: NodeType.HUB, connections: ['nagapattinam', 'karaikkal'], visited: false },
  { id: 'karaikkal', name: 'Karaikkal', x: 1000, y: -3700, type: NodeType.HUB, connections: ['nagoor'], visited: false },

  // South
  { id: 'kadinevayal', name: 'Kadinevayal', x: 300, y: 300, type: NodeType.VILLAGE, connections: ['pannal', 'adhanur', 'siruthalaikadu'], visited: false },
  { id: 'adhanur', name: 'Adhanur', x: 800, y: 400, type: NodeType.VILLAGE, connections: ['kadinevayal', 'vedaranyam', 'bakhtharkulam'], visited: false },
  { id: 'bakhtharkulam', name: 'Bakhtharkulam', x: 900, y: 700, type: NodeType.VILLAGE, connections: ['adhanur'], visited: false },

  // South Vertical (New Route replacing Mullipallam)
  { id: 'siruthalaikadu', name: 'Siruthalaikadu', x: 300, y: 700, type: NodeType.VILLAGE, connections: ['kadinevayal', 'mannaram_island'], visited: false },
  { id: 'mannaram_island', name: 'Mannaram Island', x: 300, y: 1100, type: NodeType.BEACH, connections: ['siruthalaikadu'], visited: false },

  // Deep South (End Game)
  { id: 'kodiakkarai', name: 'Kodiakkarai (Point Calimere)', x: 1400, y: 1500, type: NodeType.BEACH, connections: ['vedaranyam'], visited: false },
];

export const GAME_CONFIG = {
  PLAYER_SPEED: 0.5,
  PLAYER_FRICTION: 0.94,
  PLAYER_MAX_SPEED: 8,
  PLAYER_RADIUS: 18,
  CAMERA_SMOOTHING: 0.08,
  VISIBILITY_RADIUS: 500, // Fog of war
  NODE_TRIGGER_RADIUS: 80,
  OBSTACLE_SPAWN_RATE: 0.01, // Prob per frame
};

export const ACHIEVEMENTS = [
  { id: 'first_step', title: 'Pannal Border', desc: 'Left the starting village', condition: (nodes: string[]) => nodes.length > 1 },
  { id: 'hub_master', title: 'Vedaranyam Explorer', desc: 'Reached the main city', condition: (nodes: string[]) => nodes.includes('vedaranyam') },
  { id: 'beach_bum', title: 'Ocean Breeze', desc: 'Reached Kodiakkarai', condition: (nodes: string[]) => nodes.includes('kodiakkarai') },
  { id: 'north_star', title: 'Northern King', desc: 'Reached Thiruthooraipoondi', condition: (nodes: string[]) => nodes.includes('thiruthooraipoondi') },
  { id: 'long_ride', title: 'Long Drive', desc: 'Reached Karaikkal', condition: (nodes: string[]) => nodes.includes('karaikkal') },
  { id: 'western_frontier', title: 'Western Frontier', desc: 'Reached Pattukottai', condition: (nodes: string[]) => nodes.includes('pattukottai') },
  { id: 'cartographer', title: 'Master of Branches', desc: 'Unlock 15 locations', condition: (nodes: string[]) => nodes.length >= 15 },
];