import React, { useState } from 'react';
import { useAuth } from './hooks/useAuth';
import { Auth } from './components/Auth';
import { RoomLobby } from './components/RoomLobby';
import { MultiplayerGameBoard } from './components/MultiplayerGameBoard';
import { GameBoard } from './components/GameBoard';
import { Bot, Users, ArrowLeft } from 'lucide-react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';

type GameMode = 'menu' | 'single' | 'multiplayer';

function App() {
  const { user, loading } = useAuth();
  const [gameMode, setGameMode] = useState<GameMode>('menu');

  if (loading) {
    return (
      <div className="min-h-screen bg-pink-200 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <DndProvider backend={HTML5Backend}>
        <div className="min-h-screen bg-pink-200 flex items-center justify-center p-4">
          <Auth />
        </div>
      </DndProvider>
    );
  }

  if (gameMode === 'single') {
    return (
      <DndProvider backend={HTML5Backend}>
        <div className="min-h-screen bg-pink-200 p-4">
          <div className="absolute top-4 left-4">
            <button
              onClick={() => setGameMode('menu')}
              className="bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg shadow-md transition-colors flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Menu
            </button>
          </div>
          <GameBoard />
        </div>
      </DndProvider>
    );
  }

  if (gameMode === 'multiplayer') {
    return (
      <DndProvider backend={HTML5Backend}>
        <div className="min-h-screen bg-pink-200 p-4">
          <div className="absolute top-4 left-4">
            <button
              onClick={() => setGameMode('menu')}
              className="bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 rounded-lg shadow-md transition-colors flex items-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Menu
            </button>
          </div>
          <RoomLobby onGameStart={() => {}} />
        </div>
      </DndProvider>
    );
  }

  // Main menu
  return (
    <DndProvider backend={HTML5Backend}>
      <div className="min-h-screen bg-pink-200 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="bg-emerald-100 p-4 rounded-full w-20 h-20 mx-auto mb-4 flex items-center justify-center">
              <span className="text-3xl">🃏</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Indian Rummy</h1>
            <p className="text-gray-600">Choose your game mode</p>
            {/* User Info */}
            <div className="mt-4 bg-gray-50 rounded-lg p-3">
              <p className="text-sm text-gray-600">
                Welcome, <span className="font-semibold">{user?.email}</span>
              </p>
            </div>
          </div>
          {/* Game Mode Selection */}
          <div className="space-y-4">
            <button
              onClick={() => setGameMode('single')}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-3"
            >
              <Bot className="w-6 h-6" />
              <div className="text-left">
                <div>Play vs AI</div>
                <div className="text-sm opacity-90">Practice against computer</div>
              </div>
            </button>
            <button
              onClick={() => setGameMode('multiplayer')}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-3"
            >
              <Users className="w-6 h-6" />
              <div className="text-left">
                <div>Play with Friends</div>
                <div className="text-sm opacity-90">Real-time multiplayer</div>
              </div>
            </button>
          </div>
          {/* Game Rules Summary */}
          <div className="mt-8 bg-emerald-50 rounded-lg p-4">
            <h3 className="font-semibold text-emerald-800 mb-2">Quick Rules:</h3>
            <ul className="text-sm text-emerald-700 space-y-1">
              <li>• Form sets (same rank) and sequences (consecutive cards)</li>
              <li>• Must have at least one pure sequence (no jokers)</li>
              <li>• Dynamic joker changes each game</li>
              <li>• Declare when all 13 cards are in valid melds</li>
            </ul>
          </div>
        </div>
      </div>
    </DndProvider>
  );
}

export default App;