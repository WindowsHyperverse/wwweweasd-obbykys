import { create } from 'zustand';
import { GamePhase, PlayerState, ChatMessage, ItemType, Role, NetworkMessage } from '../types';

interface VirtualInput {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  run: boolean;
}

interface GameStore {
  phase: GamePhase;
  roomId: string | null;
  username: string;
  localId: string;
  role: Role;
  isHost: boolean; // Multiplayer Topology Flag
  players: Record<string, PlayerState>;
  chatMessages: ChatMessage[];
  
  // Inventory & Controls
  inventory: ItemType[];
  selectedSlot: number;
  isShiftLock: boolean;
  isMobile: boolean;
  virtualInput: VirtualInput;

  // Player Status
  isFlying: boolean;
  isRunning: boolean;
  isAttacking: boolean; // Local attack state

  // Networking Queue
  outgoingMessages: NetworkMessage[];

  // Game Modifiers
  speedMultiplier: number;
  jumpMultiplier: number;

  // Actions
  setPhase: (phase: GamePhase) => void;
  setUsername: (name: string) => void;
  setRoomId: (id: string) => void;
  setRole: (role: Role) => void;
  setIsHost: (isHost: boolean) => void;
  toggleShiftLock: () => void;
  toggleFly: () => void;
  setRunning: (isRunning: boolean) => void;
  setAttacking: (isAttacking: boolean) => void;
  selectSlot: (index: number) => void;
  setIsMobile: (isMobile: boolean) => void;
  setVirtualInput: (input: Partial<VirtualInput>) => void;
  
  setModifiers: (speed: number, jump: number) => void;

  addPlayer: (id: string, player: PlayerState) => void;
  updatePlayer: (id: string, pos: [number, number, number], rot: [number, number, number], isAttacking?: boolean) => void;
  removePlayer: (id: string) => void;
  addChatMessage: (msg: ChatMessage) => void;
  
  // Network Actions
  queueMessage: (msg: NetworkMessage) => void;
  clearMessageQueue: () => void;

  resetGame: () => void;
}

const generateId = () => Math.random().toString(36).substr(2, 9);

export const useGameStore = create<GameStore>((set) => ({
  phase: GamePhase.MENU,
  roomId: null,
  username: 'Tamu',
  localId: generateId(),
  role: 'GUEST',
  isHost: false,
  players: {},
  chatMessages: [],
  
  inventory: ['SWORD'],
  selectedSlot: 0,
  isShiftLock: false,
  isMobile: false,
  virtualInput: { forward: false, backward: false, left: false, right: false, jump: false, run: false },

  isFlying: false,
  isRunning: false,
  isAttacking: false,

  outgoingMessages: [],

  speedMultiplier: 1,
  jumpMultiplier: 1,

  setPhase: (phase) => set({ phase }),
  setUsername: (username) => set({ username }),
  setRoomId: (roomId) => set({ roomId }),
  setRole: (role) => set({ 
    role,
    inventory: (role === 'ADMIN' || role === 'OWNER') 
      ? ['GUN', 'SWORD', 'BUILD'] 
      : ['SWORD'] 
  }),
  setIsHost: (isHost) => set({ isHost }),
  
  toggleShiftLock: () => set((state) => ({ isShiftLock: !state.isShiftLock })),
  toggleFly: () => set((state) => ({ isFlying: !state.isFlying })),
  setRunning: (isRunning) => set({ isRunning }),
  setAttacking: (isAttacking) => set({ isAttacking }),
  
  selectSlot: (index) => set({ selectedSlot: index }),
  setIsMobile: (isMobile) => set({ isMobile }),
  
  setVirtualInput: (input) => set((state) => ({
    virtualInput: { ...state.virtualInput, ...input }
  })),

  setModifiers: (speed, jump) => set({ speedMultiplier: speed, jumpMultiplier: jump }),
  
  addPlayer: (id, player) => set((state) => ({
    players: { ...state.players, [id]: player }
  })),

  updatePlayer: (id, position, rotation, isAttacking) => set((state) => {
    if (!state.players[id]) return state;
    return {
      players: {
        ...state.players,
        [id]: { 
          ...state.players[id], 
          position, 
          rotation,
          isAttacking: isAttacking ?? state.players[id].isAttacking 
        }
      }
    };
  }),

  removePlayer: (id) => set((state) => {
    const newPlayers = { ...state.players };
    delete newPlayers[id];
    return { players: newPlayers };
  }),

  addChatMessage: (msg) => set((state) => ({
    chatMessages: [...state.chatMessages, msg].slice(-50)
  })),

  queueMessage: (msg) => set((state) => ({
    outgoingMessages: [...state.outgoingMessages, msg]
  })),

  clearMessageQueue: () => set({ outgoingMessages: [] }),

  resetGame: () => set((state) => ({
    roomId: null,
    players: {},
    chatMessages: [],
    phase: GamePhase.MENU,
    role: 'GUEST',
    isHost: false,
    inventory: ['SWORD'],
    isShiftLock: false,
    speedMultiplier: 1,
    jumpMultiplier: 1,
    isFlying: false,
    isRunning: false,
    isAttacking: false,
    outgoingMessages: []
  }))
}));