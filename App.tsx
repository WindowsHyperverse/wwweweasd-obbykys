import React from 'react';
import { useGameStore } from './store/gameStore';
import { MainMenu } from './components/MainMenu';
import { HUD } from './components/HUD';
import { GameScene } from './components/GameScene';
import { NetworkManager } from './components/NetworkManager';
import { GamePhase } from './types';

function App() {
  const phase = useGameStore((state) => state.phase);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-black font-sans">
      {/* Logic Components */}
      <NetworkManager />

      {/* UI & Scene */}
      {phase === GamePhase.MENU ? (
        <MainMenu />
      ) : (
        <>
          <HUD />
          <GameScene />
        </>
      )}
    </div>
  );
}

export default App;
