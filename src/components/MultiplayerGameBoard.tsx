import React, { useEffect, useState } from 'react';
import { Hand } from './Hand';
import { Deck } from './Deck';
import { JokerDisplay } from './JokerDisplay';
import { useMultiplayerGame } from '../hooks/useMultiplayerGame';
import { useAuth } from '../hooks/useAuth';
import { Card as CardType } from '../types';
import { Crown, RotateCcw, Sparkles, AlertCircle, Users, LogOut } from 'lucide-react';

interface MultiplayerGameBoardProps {
  onLeaveGame: () => void;
}

export function MultiplayerGameBoard({ onLeaveGame }: MultiplayerGameBoardProps) {
  const { user } = useAuth();
  const multiplayerGame = useMultiplayerGame(user?.id || null);
  const [selectedCard, setSelectedCard] = useState<CardType | null>(null);
  const [gamePhase, setGamePhase] = useState<'waiting_draw' | 'waiting_discard'>('waiting_draw');

  const isMyTurn = multiplayerGame.gameState?.currentPlayer === 'player';
  const currentPlayer = multiplayerGame.players.find(p => 
    p.id === (multiplayerGame.gameState?.currentPlayer === 'player' ? user?.id : 
    multiplayerGame.players.find(p => p.id !== user?.id)?.id)
  );
  const opponent = multiplayerGame.players.find(p => p.id !== user?.id);

  useEffect(() => {
    if (isMyTurn) {
      setGamePhase('waiting_draw');
      setSelectedCard(null);
    }
  }, [isMyTurn]);

  const handleDrawClosed = () => {
    if (gamePhase === 'waiting_draw' && isMyTurn) {
      multiplayerGame.actions.executeAction({ type: 'draw_closed' });
      setGamePhase('waiting_discard');
    }
  };

  const handleDrawOpen = () => {
    if (gamePhase === 'waiting_draw' && isMyTurn) {
      multiplayerGame.actions.executeAction({ type: 'draw_open' });
      setGamePhase('waiting_discard');
    }
  };

  const handleCardClick = (card: CardType) => {
    if (gamePhase === 'waiting_discard' && isMyTurn) {
      if (selectedCard?.id === card.id) {
        // Discard the selected card
        multiplayerGame.actions.executeAction({ type: 'discard', card });
        setSelectedCard(null);
        setGamePhase('waiting_draw');
      } else {
        setSelectedCard(card);
      }
    }
  };

  const handleDeclare = () => {
    if (isMyTurn) {
      multiplayerGame.actions.executeAction({ type: 'declare' });
    }
  };

  if (!multiplayerGame.gameState) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Loading game...</p>
        </div>
      </div>
    );
  }

  if (multiplayerGame.gameState.gamePhase === 'finished') {
    const winner = multiplayerGame.gameState.winner === 'player' ? 'You' : opponent?.name || 'Opponent';
    
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
          <div className="mb-6">
            {multiplayerGame.gameState.winner === 'player' ? (
              <Crown className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            ) : (
              <Sparkles className="w-16 h-16 text-blue-500 mx-auto mb-4" />
            )}
            <h2 className="text-3xl font-bold text-gray-800 mb-2">
              {winner} Won!
            </h2>
            <p className="text-gray-600">{multiplayerGame.gameState.lastAction}</p>
          </div>
          
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-gray-700 mb-2">Game Over</h3>
            <div className="text-sm text-gray-600">
              <p>Room: {multiplayerGame.roomCode}</p>
              <p>Round: {multiplayerGame.gameState.roundNumber}</p>
              {multiplayerGame.gameState.jokerCard && (
                <div className="mt-2 flex items-center justify-center gap-1">
                  <Sparkles className="w-4 h-4 text-yellow-500" />
                  <span>Joker was: {multiplayerGame.gameState.jokerCard.rank}</span>
                </div>
              )}
            </div>
          </div>
          
          <div className="space-y-3">
            {multiplayerGame.isHost && (
              <button
                onClick={() => {/* TODO: Implement new round */}}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                New Round
              </button>
            )}
            
            <button
              onClick={onLeaveGame}
              className="w-full bg-gray-600 hover:bg-gray-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
            >
              <LogOut className="w-5 h-5" />
              Leave Game
            </button>
          </div>
        </div>
      </div>
    );
  }

  const canDraw = isMyTurn && gamePhase === 'waiting_draw';
  const canDiscard = isMyTurn && gamePhase === 'waiting_discard';
  const canDeclare = isMyTurn && multiplayerGame.playerHand.length === 13;

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100 p-4">
      <div className="max-w-7xl mx-auto">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div className="text-center flex-1">
            <h1 className="text-4xl font-bold text-emerald-800 mb-2">Indian Rummy</h1>
            <div className="flex justify-center items-center gap-4 text-sm">
              <span className="px-3 py-1 rounded-full bg-purple-200 text-purple-800">
                Room: {multiplayerGame.roomCode}
              </span>
              <span className="px-3 py-1 rounded-full bg-blue-200 text-blue-800">
                Round {multiplayerGame.gameState.roundNumber}
              </span>
            </div>
          </div>
          
          <button
            onClick={onLeaveGame}
            className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Leave
          </button>
        </div>

        {/* Players Status */}
        <div className="flex justify-center gap-8 mb-6">
          <div className={`px-4 py-2 rounded-full flex items-center gap-2 ${
            isMyTurn ? 'bg-emerald-200 text-emerald-800' : 'bg-gray-200 text-gray-600'
          }`}>
            <Crown className="w-4 h-4" />
            <span>You</span>
            {isMyTurn && <span className="text-xs">(Your Turn)</span>}
          </div>
          
          <div className={`px-4 py-2 rounded-full flex items-center gap-2 ${
            !isMyTurn ? 'bg-blue-200 text-blue-800' : 'bg-gray-200 text-gray-600'
          }`}>
            <Users className="w-4 h-4" />
            <span>{opponent?.name || 'Opponent'}</span>
            {!isMyTurn && <span className="text-xs">(Their Turn)</span>}
          </div>
        </div>
        
        {/* Opponent Hand */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-700 mb-4 text-center">
            {opponent?.name || 'Opponent'} ({multiplayerGame.opponentHand.length} cards)
          </h3>
          <Hand 
            cards={multiplayerGame.opponentHand} 
            isPlayerHand={false}
            jokerCard={multiplayerGame.gameState.jokerCard}
          />
        </div>
        
        {/* Decks and Game Info */}
        <div className="flex justify-center items-center gap-8 mb-8">
          <Deck 
            cards={multiplayerGame.gameState.deck} 
            type="closed"
            onDraw={handleDrawClosed}
            canDraw={canDraw}
            jokerCard={multiplayerGame.gameState.jokerCard}
          />
          
          <div className="text-center px-6 space-y-4">
            {/* Joker Display */}
            {multiplayerGame.gameState.jokerCard && (
              <JokerDisplay jokerCard={multiplayerGame.gameState.jokerCard} />
            )}
            
            <div className="bg-white rounded-lg shadow-md p-4">
              <h4 className="font-semibold text-gray-700 mb-2">Game Status</h4>
              <p className="text-sm text-gray-600">{multiplayerGame.gameState.lastAction}</p>
              {gamePhase === 'waiting_discard' && isMyTurn && (
                <p className="text-sm text-emerald-600 mt-2 flex items-center justify-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  Select a card to discard
                </p>
              )}
              {!isMyTurn && (
                <p className="text-sm text-blue-600 mt-2 flex items-center justify-center gap-1">
                  <AlertCircle className="w-4 h-4" />
                  Waiting for {opponent?.name || 'opponent'}...
                </p>
              )}
            </div>
            
            {canDeclare && (
              <button
                onClick={handleDeclare}
                className="bg-yellow-500 hover:bg-yellow-600 text-white font-bold py-2 px-4 rounded-lg transition-colors shadow-md flex items-center gap-2 mx-auto"
              >
                <Crown className="w-4 h-4" />
                Declare Hand
              </button>
            )}
          </div>
          
          <Deck 
            cards={multiplayerGame.gameState.openDeck} 
            type="open"
            onDraw={handleDrawOpen}
            canDraw={canDraw}
            jokerCard={multiplayerGame.gameState.jokerCard}
          />
        </div>
        
        {/* Player Hand */}
        <div>
          <h3 className="text-lg font-semibold text-gray-700 mb-4 text-center">
            Your Hand ({multiplayerGame.playerHand.length} cards)
          </h3>
          <Hand 
            cards={multiplayerGame.playerHand}
            isPlayerHand={true}
            onCardClick={handleCardClick}
            selectedCard={selectedCard}
            canDiscard={canDiscard}
            jokerCard={multiplayerGame.gameState.jokerCard}
          />
        </div>
        
        {/* Instructions */}
        <div className="mt-8 bg-white rounded-lg shadow-md p-6">
          <h4 className="font-semibold text-gray-700 mb-3">How to Play Indian Rummy</h4>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-600">
            <div>
              <h5 className="font-semibold text-gray-700 mb-2">Basic Rules:</h5>
              <ul className="space-y-1">
                <li>• Draw a card from either deck, then discard one card</li>
                <li>• Form sets (same rank, different suits) and sequences (consecutive ranks, same suit)</li>
                <li>• You must have at least one pure sequence (no jokers) to declare</li>
                <li>• Declare when all 13 cards are in valid sets and sequences</li>
              </ul>
            </div>
            <div>
              <h5 className="font-semibold text-gray-700 mb-2">Scoring & Jokers:</h5>
              <ul className="space-y-1">
                <li>• Cards 2-10 = face value, J/Q/K/A = 10 points each</li>
                <li>• All cards of the joker rank become wild cards</li>
                <li>• Jokers can complete sets/sequences but not pure sequences</li>
                <li>• No pure sequence = 80 point penalty</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}