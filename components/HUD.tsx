import React, { useState, useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import { generateAiResponse } from '../services/geminiService';

export const HUD: React.FC = () => {
  const { 
    roomId, username, role, chatMessages, addChatMessage, players, 
    inventory, selectedSlot, selectSlot, 
    isShiftLock, toggleShiftLock, isMobile, setIsMobile,
    setVirtualInput, virtualInput, setModifiers, removePlayer, toggleFly
  } = useGameStore();
  
  const [chatInput, setChatInput] = useState('');
  const [showMobileChat, setShowMobileChat] = useState(false);
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Detect Mobile
  useEffect(() => {
    const checkMobile = () => {
        setIsMobile(window.innerWidth <= 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, [setIsMobile]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, showMobileChat]);

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (document.activeElement?.tagName === 'INPUT') return;
        if (e.key === 'Shift') toggleShiftLock();
        if (['1', '2', '3'].includes(e.key)) {
            const index = parseInt(e.key) - 1;
            if (index < inventory.length) selectSlot(index);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inventory, selectSlot, toggleShiftLock]);

  // COMMAND SYSTEM LOGIC
  const processCommand = (msg: string) => {
    const args = msg.split(' ');
    const cmd = args[0].toLowerCase();

    // Owner Commands
    if (role === 'OWNER') {
        if (cmd === '/speed' && args[1]) {
            const val = parseFloat(args[1]);
            setModifiers(val, useGameStore.getState().jumpMultiplier);
            addChatMessage({ id: Date.now().toString(), sender: 'System', text: `Speed set to ${val}`, isSystem: true });
            return true;
        }
        if (cmd === '/jump' && args[1]) {
            const val = parseFloat(args[1]);
            setModifiers(useGameStore.getState().speedMultiplier, val);
            addChatMessage({ id: Date.now().toString(), sender: 'System', text: `Jump force set to ${val}`, isSystem: true });
            return true;
        }
    }

    // Owner & Admin Commands
    if (role === 'OWNER' || role === 'ADMIN') {
        if (cmd === '/fly') {
            toggleFly();
            addChatMessage({ id: Date.now().toString(), sender: 'System', text: `Fly Mode Toggled`, isSystem: true });
            return true;
        }
        if (cmd === '/announce') {
            const text = args.slice(1).join(' ');
            addChatMessage({ id: Date.now().toString(), sender: '[ANNOUNCEMENT]', text: text, isSystem: true });
            return true;
        }
        if (cmd === '/kick' && args[1]) {
            const targetName = args[1];
            const targetId = Object.keys(players).find(key => players[key].username === targetName);
            if (targetId) {
                removePlayer(targetId);
                addChatMessage({ id: Date.now().toString(), sender: 'System', text: `${targetName} has been kicked.`, isSystem: true });
            } else {
                addChatMessage({ id: Date.now().toString(), sender: 'System', text: `Player ${targetName} not found.`, isSystem: true });
            }
            return true;
        }
    }

    return false;
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const msg = chatInput;
    setChatInput('');
    if(isMobile) setShowMobileChat(false); // Close chat on send in mobile

    // Check if it's a command
    if (msg.startsWith('/')) {
        const isCommand = processCommand(msg);
        if (isCommand) return; 
    }

    addChatMessage({
      id: Date.now().toString(),
      sender: username,
      text: msg
    });

    if (msg.toLowerCase().startsWith('ai ')) {
      const query = msg.replace(/^ai\s+/i, '');
      setIsAiProcessing(true);
      const response = await generateAiResponse(query, `User di room ${roomId}. Role: ${role}.`);
      addChatMessage({
        id: Date.now().toString(),
        sender: 'Gemini Bot',
        text: response,
        isAi: true
      });
      setIsAiProcessing(false);
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none z-40 flex flex-col justify-between p-4 select-none">
      {/* Top Bar */}
      <div className="flex justify-between items-start pointer-events-auto">
        <div className="bg-black/50 p-2 rounded-lg text-white flex flex-col gap-1">
          <div className="font-bold text-yellow-400">ROOM: {roomId}</div>
          <div className="text-xs text-gray-300">Pemain: {Object.keys(players).length + 1}</div>
          {/* Mobile Chat Toggle */}
          {isMobile && (
              <button 
                onClick={() => setShowMobileChat(!showMobileChat)}
                className="mt-2 bg-blue-500/80 p-2 rounded text-white text-xs font-bold"
              >
                <i className="fas fa-comment-dots mr-1"></i> CHAT
              </button>
          )}
        </div>
        
        <div className="flex gap-4">
            <div 
                onClick={toggleShiftLock}
                className={`cursor-pointer p-2 rounded-full border-2 transition-all ${isShiftLock ? 'bg-roblox-blue border-white' : 'bg-black/50 border-gray-500'}`}
            >
                <div className="w-8 h-8 flex items-center justify-center text-white">
                    <i className={`fas ${isShiftLock ? 'fa-crosshairs' : 'fa-lock-open'}`}></i>
                </div>
            </div>

            <div className="bg-white/90 p-2 rounded-lg text-black text-xs font-bold shadow-lg flex items-center gap-2 h-fit">
                {role === 'OWNER' && <i className="fas fa-crown text-yellow-500"></i>}
                {role === 'ADMIN' && <i className="fas fa-shield-alt text-red-500"></i>}
                {username}
            </div>
        </div>
      </div>

      <div className="flex flex-row items-end gap-4 w-full h-full relative">
        
        {/* MOBILE CONTROLS */}
        {isMobile && (
            <>
                {/* D-PAD */}
                <div className="absolute bottom-20 left-4 w-40 h-40 bg-white/10 rounded-full pointer-events-auto backdrop-blur-sm border border-white/20">
                    <div className="relative w-full h-full">
                        <div 
                            className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-16 bg-black/20 rounded-t-lg active:bg-roblox-blue/50"
                            onTouchStart={() => setVirtualInput({ forward: true })}
                            onTouchEnd={() => setVirtualInput({ forward: false })}
                        ></div>
                        <div 
                            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-12 h-16 bg-black/20 rounded-b-lg active:bg-roblox-blue/50"
                            onTouchStart={() => setVirtualInput({ backward: true })}
                            onTouchEnd={() => setVirtualInput({ backward: false })}
                        ></div>
                        <div 
                            className="absolute top-1/2 left-0 -translate-y-1/2 h-12 w-16 bg-black/20 rounded-l-lg active:bg-roblox-blue/50"
                            onTouchStart={() => setVirtualInput({ left: true })}
                            onTouchEnd={() => setVirtualInput({ left: false })}
                        ></div>
                        <div 
                            className="absolute top-1/2 right-0 -translate-y-1/2 h-12 w-16 bg-black/20 rounded-r-lg active:bg-roblox-blue/50"
                            onTouchStart={() => setVirtualInput({ right: true })}
                            onTouchEnd={() => setVirtualInput({ right: false })}
                        ></div>
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 bg-white/20 rounded-full"></div>
                    </div>
                </div>

                {/* RUN BUTTON (Mobile) */}
                <div 
                    className={`absolute bottom-56 right-6 w-16 h-16 rounded-full pointer-events-auto flex items-center justify-center border-4 border-white/20 transition ${virtualInput.run ? 'bg-yellow-500' : 'bg-yellow-500/50'}`}
                    onTouchStart={() => setVirtualInput({ run: true })}
                    onTouchEnd={() => setVirtualInput({ run: false })}
                >
                    <i className="fas fa-running text-2xl text-white"></i>
                </div>

                {/* JUMP BUTTON */}
                <div 
                    className="absolute bottom-32 right-8 w-20 h-20 bg-green-500/50 rounded-full pointer-events-auto flex items-center justify-center border-4 border-white/20 active:bg-green-600/80 active:scale-95 transition"
                    onTouchStart={() => setVirtualInput({ jump: true })}
                    onTouchEnd={() => setVirtualInput({ jump: false })}
                >
                    <i className="fas fa-arrow-up text-3xl text-white"></i>
                </div>
            </>
        )}

        {/* Chat Box (Conditional for Mobile) */}
        {(!isMobile || showMobileChat) && (
            <div className={`w-80 pointer-events-auto ${isMobile ? 'absolute top-16 left-2 z-50 shadow-2xl' : ''}`}>
                <div className="bg-black/60 backdrop-blur-md rounded-t-lg h-32 overflow-y-auto p-2 space-y-2">
                {chatMessages.map((msg) => (
                    <div key={msg.id} className={`text-sm ${msg.isSystem ? 'text-yellow-300 italic' : 'text-white'}`}>
                    <span className={`font-bold ${msg.isAi ? 'text-blue-400' : 'text-roblox-blue'}`}>
                        {msg.sender}:
                    </span> 
                    <span className="ml-1 text-gray-100">{msg.text}</span>
                    </div>
                ))}
                <div ref={chatEndRef} />
                </div>
                <form onSubmit={handleSend} className="bg-black/80 p-2 rounded-b-lg flex gap-2">
                    <input
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        className="flex-1 bg-transparent border border-gray-500 rounded px-2 py-1 text-white text-sm focus:outline-none"
                        placeholder={isMobile ? "Chat..." : "Chat or /command..."}
                    />
                    {isMobile && <button type="submit" className="text-blue-400 font-bold px-2">Send</button>}
                </form>
            </div>
        )}

        {/* INVENTORY BAR */}
        {inventory.length > 0 && !showMobileChat && (
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-auto">
                <div className="flex bg-black/50 p-2 rounded-xl gap-2 backdrop-blur-sm border border-white/10">
                    {inventory.map((item, index) => (
                        <div 
                            key={index}
                            onClick={() => selectSlot(index)}
                            className={`
                                w-12 h-12 sm:w-16 sm:h-16 rounded-lg flex items-center justify-center cursor-pointer transition-all border-2 relative
                                ${selectedSlot === index ? 'bg-white/20 border-white scale-110' : 'bg-black/30 border-transparent hover:bg-white/10'}
                            `}
                        >
                            <span className="absolute top-1 left-2 text-[10px] sm:text-xs font-bold text-white/70">{index + 1}</span>
                            {item === 'GUN' && <i className="fas fa-bullseye text-xl sm:text-2xl text-red-400"></i>}
                            {item === 'SWORD' && <i className="fas fa-gavel text-xl sm:text-2xl text-blue-400"></i>}
                            {item === 'BUILD' && <i className="fas fa-hammer text-xl sm:text-2xl text-yellow-400"></i>}
                        </div>
                    ))}
                </div>
            </div>
        )}
      </div>
    </div>
  );
};