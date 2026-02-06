import React from 'react';

export enum GamePhase {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
}

export type Role = 'GUEST' | 'ADMIN' | 'OWNER';

export interface PlayerState {
  id: string;
  username: string;
  role: Role;
  position: [number, number, number];
  rotation: [number, number, number];
  color: string;
  isLocal: boolean;
  heldItem?: ItemType;
  isAttacking?: boolean; // New state for animation
}

export type ItemType = 'NONE' | 'GUN' | 'SWORD' | 'BUILD';

export interface NetworkMessage {
  type: 'JOIN' | 'UPDATE' | 'CHAT' | 'KICK' | 'KILL';
  payload: any;
  senderId: string;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  isSystem?: boolean;
  isAi?: boolean;
}

// Shim to fix JSX IntrinsicElements errors for React Three Fiber in strict environments
declare global {
  namespace JSX {
    interface IntrinsicElements {
      // R3F Elements
      group: any;
      mesh: any;
      capsuleGeometry: any;
      meshStandardMaterial: any;
      boxGeometry: any;
      planeGeometry: any;
      meshBasicMaterial: any;
      ambientLight: any;
      pointLight: any;
      cylinderGeometry: any;
      primitive: any;

      // HTML Elements
      div: any;
      span: any;
      h1: any;
      p: any;
      button: any;
      input: any;
      label: any;
      form: any;
      i: any;
      
      // Catch-all
      [elemName: string]: any;
    }
  }
}