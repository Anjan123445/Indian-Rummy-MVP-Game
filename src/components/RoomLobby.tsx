import React, { useState, useEffect } from 'react';
import { useMultiplayerGame } from '../hooks/useMultiplayerGame';
import { useAuth } from '../hooks/useAuth';
import { 
  Users, 
  Plus, 
  Copy, 
  Play, 
  LogOut, 
  Crown, 
  Clock,
  CheckCircle,
  AlertCircle,
  Sparkles
} from 'lucide-react';

interface RoomLobbyProps {
  onGameStart: () => void;
}

export function RoomLobby({ onGameStart }: RoomLobbyProps) {
  const { user, signOut } = useAuth();
  const multiplayerGame = useMultiplayerGame(user?.id || null);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showJoinRoom, setShowJoinRoom] = useState(false);
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (multiplayerGame.gameState?.gamePhase === 'playing') {
      onGameStart();
    }
  }, [multiplayerGame.gameState?.gamePhase, onGameStart]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim()) return;
    
    try {
      await multiplayerGame.actions.createRoom(playerName.trim());
      setShowCreateRoom(false);
      setPlayerName('');
    } catch (error) {
      console.error('Failed to create room:', error);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerName.trim() || !roomCode.trim()) return;
    
    try {
      await multiplayerGame.actions.joinRoom(roomCode.trim().toUpperCase(), playerName.trim());
      setShowJoinRoom(false);
      setPlayerName('');
      setRoomCode('');
    } catch (error) {
      console.error('Failed to join room:', error);
    }
  };

  const copyRoomCode = async () => {
    if (multiplayerGame.roomCode) {
      await navigator.clipboard.writeText(multiplayerGame.roomCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleStartGame = () => {
    multiplayerGame.actions.startGame();
  };

  const handleLeaveRoom = () => {
    multiplayerGame.actions.leaveRoom();
  };

  // Show room lobby if in a room
  if (multiplayerGame.roomId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-2xl">
          
          {/* Header */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="bg-emerald-100 p-3 rounded-full">
                <Users className="w-8 h-8 text-emerald-600" />
              </div>
              <Sparkles className="w-6 h-6 text-yellow-500" />
            </div>
            <h1 className="text-3xl font-bold text-gray-800 mb-2">Game Room</h1>
            
            {/* Room Code */}
            <div className="bg-emerald-50 rounded-lg p-4 mb-4">
              <p className="text-sm text-gray-600 mb-2">Share this code with your friends:</p>
              <div className="flex items-center justify-center gap-3">
                <span className="text-2xl font-bold text-emerald-700 tracking-wider">
                  {multiplayerGame.roomCode}
                </span>
                <button
                  onClick={copyRoomCode}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white p-2 rounded-lg transition-colors"
                  title="Copy room code"
                >
                  {copied ? <CheckCircle className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                </button>
              </div>
              {copied && (
                <p className="text-sm text-emerald-600 mt-2">Room code copied!</p>
              )}
            </div>
          </div>

          {/* Players List */}
          <div className="mb-8">
            <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Players ({multiplayerGame.players.length}/2)
            </h3>
            <div className="space-y-3">
              {multiplayerGame.players.map((player) => (
                <div
                  key={player.id}
                  className="flex items-center justify-between bg-gray-50 rounded-lg p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${
                      player.connected ? 'bg-green-500' : 'bg-gray-400'
                    }`} />
                    <span className="font-medium text-gray-800">{player.name}</span>
                    {player.isHost && (
                      <Crown className="w-4 h-4 text-yellow-500" title="Host" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    {player.connected ? (
                      <span className="flex items-center gap-1">
                        <CheckCircle className="w-4 h-4 text-green-500" />
                        Online
                      </span>
                    ) : (
                      <span className="flex items-center gap-1">
                        <Clock className="w-4 h-4 text-gray-400" />
                        Offline
                      </span>
                    )}
                  </div>
                </div>
              ))}
              
              {multiplayerGame.players.length < 2 && (
                <div className="flex items-center justify-center bg-gray-50 rounded-lg p-4 border-2 border-dashed border-gray-300">
                  <span className="text-gray-500 flex items-center gap-2">
                    <Clock className="w-4 h-4" />
                    Waiting for another player...
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Error Display */}
          {multiplayerGame.error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-500" />
                <p className="text-red-700">{multiplayerGame.error}</p>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            {multiplayerGame.isHost && multiplayerGame.players.length === 2 && (
              <button
                onClick={handleStartGame}
                disabled={multiplayerGame.loading}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" />
                Start Game
              </button>
            )}
            
            <button
              onClick={handleLeaveRoom}
              className="bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center gap-2"
            >
              <LogOut className="w-5 h-5" />
              Leave Room
            </button>
          </div>

          {/* Instructions */}
          <div className="mt-8 bg-blue-50 rounded-lg p-4">
            <h4 className="font-semibold text-blue-800 mb-2">How to Play:</h4>
            <ul className="text-sm text-blue-700 space-y-1">
              <li>• Share the room code with a friend to invite them</li>
              <li>• Once both players join, the host can start the game</li>
              <li>• Form valid sets and sequences to win</li>
              <li>• You must have at least one pure sequence to declare</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // Show main lobby
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-blue-50 to-purple-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md">
        
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="bg-emerald-100 p-3 rounded-full">
              <Users className="w-8 h-8 text-emerald-600" />
            </div>
            <Sparkles className="w-6 h-6 text-yellow-500" />
          </div>
          <h1 className="text-3xl font-bold text-gray-800 mb-2">Indian Rummy</h1>
          <p className="text-gray-600">Play with friends online</p>
          
          {/* User Info */}
          <div className="mt-4 bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-600">
              Welcome, <span className="font-semibold">{user?.email}</span>
            </p>
            <button
              onClick={signOut}
              className="text-xs text-gray-500 hover:text-gray-700 mt-1"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-4 mb-8">
          <button
            onClick={() => setShowCreateRoom(true)}
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-3"
          >
            <Plus className="w-5 h-5" />
            Create New Room
          </button>
          
          <button
            onClick={() => setShowJoinRoom(true)}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-3"
          >
            <Users className="w-5 h-5" />
            Join Room
          </button>
        </div>

        {/* Error Display */}
        {multiplayerGame.error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-red-500" />
              <p className="text-red-700 text-sm">{multiplayerGame.error}</p>
            </div>
          </div>
        )}

        {/* Create Room Modal */}
        {showCreateRoom && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Create Room</h3>
              <form onSubmit={handleCreateRoom}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
                    placeholder="Enter your display name"
                    required
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateRoom(false)}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={multiplayerGame.loading}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white py-2 px-4 rounded-lg transition-colors"
                  >
                    {multiplayerGame.loading ? 'Creating...' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Join Room Modal */}
        {showJoinRoom && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white rounded-xl p-6 w-full max-w-sm">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Join Room</h3>
              <form onSubmit={handleJoinRoom}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Room Code
                  </label>
                  <input
                    type="text"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 uppercase tracking-wider text-center text-lg font-bold"
                    placeholder="ABC123"
                    maxLength={6}
                    required
                  />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Enter your display name"
                    required
                  />
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowJoinRoom(false)}
                    className="flex-1 bg-gray-300 hover:bg-gray-400 text-gray-700 py-2 px-4 rounded-lg transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={multiplayerGame.loading}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white py-2 px-4 rounded-lg transition-colors"
                  >
                    {multiplayerGame.loading ? 'Joining...' : 'Join'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Instructions */}
        <div className="bg-emerald-50 rounded-lg p-4">
          <h3 className="font-semibold text-emerald-800 mb-2">Getting Started:</h3>
          <ul className="text-sm text-emerald-700 space-y-1">
            <li>• Create a room to host a game with friends</li>
            <li>• Join a room using a 6-digit code from a friend</li>
            <li>• Games support exactly 2 players</li>
            <li>• The host starts the game when both players are ready</li>
          </ul>
        </div>
      </div>
    </div>
  );
}