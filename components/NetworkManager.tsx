import React, { useEffect, useRef } from 'react';
import Peer, { DataConnection } from 'peerjs';
import { useGameStore } from '../store/gameStore';
import { PlayerState, NetworkMessage, GamePhase } from '../types';
import { PLAYER_COLORS } from '../constants';

export const NetworkManager: React.FC = () => {
  const { 
    roomId, localId, username, role, isHost,
    addPlayer, updatePlayer, removePlayer, addChatMessage, 
    outgoingMessages, clearMessageQueue, setPhase
  } = useGameStore();

  const peerRef = useRef<Peer | null>(null);
  const connectionsRef = useRef<DataConnection[]>([]);
  
  // Local state ref for broadcasting
  const localPlayerRef = useRef<PlayerState>({
    id: localId,
    username,
    role,
    position: [0, 5, 0],
    rotation: [0, 0, 0],
    color: PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)],
    isLocal: true
  });

  // Sync ref with store updates for Username/Role changes
  useEffect(() => {
    if (localPlayerRef.current) {
      localPlayerRef.current.username = username;
      localPlayerRef.current.role = role;
    }
  }, [username, role]);

  useEffect(() => {
    if (!roomId) return;
    
    // Destroy previous peer if exists
    if (peerRef.current) {
        peerRef.current.destroy();
    }

    let peer: Peer;

    if (isHost) {
        // HOST: Must claim the Room ID
        const hostId = `obby-room-${roomId}`;
        console.log(`Initializing Host with ID: ${hostId}`);
        peer = new Peer(hostId);
        
        peer.on('error', (err) => {
            console.error('PeerJS Error:', err);
            if (err.type === 'unavailable-id') {
                alert('Room ID tidak tersedia (sedang digunakan). Silakan buat room baru.');
                setPhase(GamePhase.MENU);
            }
        });
    } else {
        // CLIENT: Random ID
        console.log('Initializing Client...');
        peer = new Peer();
    }

    peerRef.current = peer;

    peer.on('open', (id: string) => {
      console.log('My Peer ID:', id);

      if (!isHost) {
          // Client: Connect to Host
          const hostId = `obby-room-${roomId}`;
          console.log(`Connecting to Host: ${hostId}`);
          
          const conn = peer.connect(hostId, { reliable: true });
          setupConnection(conn);
      }
    });

    peer.on('connection', (conn: DataConnection) => {
      console.log(`Incoming connection from: ${conn.peer}`);
      setupConnection(conn);
    });
    
    return () => {
      if (peerRef.current) peerRef.current.destroy();
      connectionsRef.current = [];
    };
  }, [roomId, isHost, setPhase]);

  const setupConnection = (conn: DataConnection) => {
    connectionsRef.current.push(conn);
    
    conn.on('open', () => {
        console.log(`Connection established with ${conn.peer}`);
        
        // Send initial JOIN message
        conn.send({
          type: 'JOIN',
          payload: localPlayerRef.current,
          senderId: localId
        });

        // If I am Host, sync existing players to the new client
        if (isHost) {
            const currentPlayers = useGameStore.getState().players;
            Object.values(currentPlayers).forEach(p => {
                if (p.id !== localId) {
                    conn.send({
                        type: 'JOIN',
                        payload: p,
                        senderId: p.id
                    });
                }
            });
        }
    });

    conn.on('data', (data: any) => {
      const msg = data as NetworkMessage;
      handleIncomingMessage(msg, conn);
    });

    conn.on('close', () => {
        console.log(`Connection closed: ${conn.peer}`);
        connectionsRef.current = connectionsRef.current.filter(c => c !== conn);
    });

    conn.on('error', (err) => {
        console.error('Connection Error:', err);
    });
  };

  const handleIncomingMessage = (msg: NetworkMessage, sourceConn: DataConnection) => {
      // 1. Process Message Locally
      if (msg.type === 'UPDATE') {
        const p = msg.payload;
        if (p.id !== localId) {
          updatePlayer(p.id, p.position, p.rotation, p.isAttacking);
        }
      } 
      else if (msg.type === 'JOIN') {
        const p = msg.payload;
        // Only add if not self
        if (p.id !== localId) {
             const exists = !!useGameStore.getState().players[p.id];
             addPlayer(p.id, p);
             
             if (!exists) {
                addChatMessage({
                    id: Math.random().toString(),
                    sender: 'System',
                    text: `${p.username} bergabung!`,
                    isSystem: true
                });
             }
        }
      } 
      else if (msg.type === 'CHAT') {
        addChatMessage(msg.payload);
      }
      else if (msg.type === 'KILL') {
        if (msg.payload.targetId === localId) {
           handleDeath(msg.senderId);
        }
      }

      // 2. RELAY Logic (Only Host Relays)
      if (isHost) {
          // Broadcast to everyone else EXCEPT the sender
          connectionsRef.current.forEach(conn => {
              if (conn !== sourceConn && conn.open) {
                  conn.send(msg);
              }
          });
      }
  };

  const handleDeath = (killerId: string) => {
    const event = new CustomEvent('player-death', { detail: { killerId } });
    window.dispatchEvent(event);
    
    addChatMessage({
      id: Date.now().toString(),
      sender: 'System',
      text: `Kamu dibunuh oleh pemain lain!`,
      isSystem: true
    });
  };

  // Broadcast Loop
  useEffect(() => {
    if (!roomId) return;
    
    const interval = setInterval(() => {
      const state = useGameStore.getState();
      const currentPlayerState = state.players[state.localId];
      
      // Update ref for new connections to use
      if (currentPlayerState) {
          localPlayerRef.current = { ...currentPlayerState, isLocal: true };
          
          const payload: NetworkMessage = {
            type: 'UPDATE',
            payload: {
              id: localId,
              position: currentPlayerState.position,
              rotation: currentPlayerState.rotation,
              isAttacking: state.isAttacking
            },
            senderId: localId
          };

          // Send to all open connections
          connectionsRef.current.forEach(conn => {
            if(conn.open) conn.send(payload);
          });
      }

      // Process Outgoing Queue (Chat, Kill events etc initiated by me)
      if (state.outgoingMessages.length > 0) {
        state.outgoingMessages.forEach(msg => {
          connectionsRef.current.forEach(conn => {
            if(conn.open) conn.send(msg);
          });
        });
        clearMessageQueue();
      }

    }, 50); // 20 updates per second
    
    return () => clearInterval(interval);
  }, [roomId, localId]);

  return null;
};