import React, { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Sky, Stars, KeyboardControls } from '@react-three/drei';
import { Physics } from '@react-three/rapier';
import { Player } from './Game/Player';
import { Level } from './Game/Level';
import { RemotePlayer } from './Game/RemotePlayer';
import { useGameStore } from '../store/gameStore';
import { PlayerState } from '../types';

export const GameScene: React.FC = () => {
  const { players, localId } = useGameStore();

  return (
    <KeyboardControls
      map={[
        { name: 'forward', keys: ['ArrowUp', 'w', 'W'] },
        { name: 'backward', keys: ['ArrowDown', 's', 'S'] },
        { name: 'left', keys: ['ArrowLeft', 'a', 'A'] },
        { name: 'right', keys: ['ArrowRight', 'd', 'D'] },
        { name: 'jump', keys: ['Space'] },
      ]}
    >
      <div className="absolute inset-0 bg-gray-900 z-0">
        <Canvas shadows camera={{ position: [0, 5, 10], fov: 60 }}>
          <Suspense fallback={null}>
            <Sky sunPosition={[100, 20, 100]} />
            <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
            <ambientLight intensity={0.5} />
            <pointLight position={[10, 10, 10]} intensity={1} castShadow />
            
            <Physics gravity={[0, -30, 0]}>
              <Level />
              <Player />
            </Physics>

            {/* Render Remote Players */}
            {(Object.values(players) as PlayerState[]).map((p) => (
               p.id !== localId && <RemotePlayer key={p.id} data={p} />
            ))}
            
          </Suspense>
        </Canvas>
      </div>
    </KeyboardControls>
  );
};