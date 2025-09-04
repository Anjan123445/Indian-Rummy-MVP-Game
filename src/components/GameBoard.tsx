import React, { useEffect, useState } from 'react';
import { Hand } from './Hand';
import { Deck } from './Deck';
import { Scoreboard } from './Scoreboard';
import { JokerDisplay } from './JokerDisplay';
import { useGameState } from '../hooks/useGameState';
import { Card as CardType } from '../types';
import { Crown, RotateCcw, Sparkles, AlertCircle } from 'lucide-react';

export function GameBoard() {
  const { gameState, actions } = useGameState();
  const [selectedCard, setSelectedCard] = useState<CardType | null>(null);
  const [gamePhase, setGamePhase] = useState<'waiting_draw' | 'waiting_discard'>('waiting_draw');
  
  useEffect(() => {
    if (gameState.currentPlayer === 'ai' && gameState.gamePhase === 'playing') {
      const timer = setTimeout(() => {
        actions.executeAITurn();
      }, 1500); // Delay for better UX
      
      return () => clearTimeout(timer);
    }
  }, [gameState.currentPlayer, gameState.gamePhase, actions]);
  
  useEffect(() => {
    if (gameState.currentPlayer === 'player') {
      setGamePhase('waiting_draw');
      setSelectedCard(null);
    }
  }, [gameState.currentPlayer]);
  
  const handleDrawClosed = () => {
    if (gamePhase === 'waiting_draw') {
      actions.drawCard('closed');
      setGamePhase('waiting_discard');
    }
  };
  
  const handleDrawOpen = () => {
    if (gamePhase === 'waiting_draw') {
      actions.drawCard('open');
      setGamePhase('waiting_discard');
    }
  };
  
  const handleCardClick = (card: CardType) => {
    if (gamePhase === 'waiting_discard') {
      if (selectedCard?.id === card.id) {
        // Discard the selected card
        actions.discardCard(card);
        setSelectedCard(null);
        setGamePhase('waiting_draw');
      } else {
        setSelectedCard(card);
      }
    }
  };
  
  const handleDeclare = () => {
    actions.declareHand();
  };
  
  if (gameState.gamePhase === 'finished') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center p-4">
        <div className="grid lg:grid-cols-4 gap-6 w-full max-w-7xl">
          
          {/* Scoreboard */}
          <div className="lg:col-span-1">
            <Scoreboard 
              gameHistory={gameState.gameHistory}
              currentScore={gameState.score}
            />
          </div>
          
          {/* Game Over Screen */}
          <div className="lg:col-span-3 flex items-center justify-center">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center">
              <div className="mb-6">
                {gameState.winner === 'player' ? (
                  <Crown className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
                ) : (
                  <Sparkles className="w-16 h-16 text-blue-500 mx-auto mb-4" />
                )}
                <h2 className="text-3xl font-bold text-gray-800 mb-2">
                  {gameState.winner === 'player' ? 'You Won!' : 'AI Won!'}
                </h2>
                <p className="text-gray-600">{gameState.lastAction}</p>
              </div>
              
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-gray-700 mb-2">Final Score</h3>
                <div className="flex justify-between">
                  <span>Your Points: {gameState.score.player}</span>
                  <span>AI Points: {gameState.score.ai}</span>
                </div>
                {gameState.jokerCard && (
                  <div className="mt-2 text-sm text-gray-600 flex items-center justify-center gap-1">
                    <Sparkles className="w-4 h-4 text-yellow-500" />
                    <span>Joker was: {gameState.jokerCard.rank}</span>
                  </div>
                )}
              </div>
              
              <button
                onClick={actions.newGame}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-6 rounded-lg transition-colors flex items-center justify-center gap-2"
              >
                <RotateCcw className="w-5 h-5" />
                Play Again
              </button>
            </div>
          </div>
          
        </div>
      </div>
    );
  }
  
  const canDraw = gameState.currentPlayer === 'player' && gamePhase === 'waiting_draw';
  const canDiscard = gameState.currentPlayer === 'player' && gamePhase === 'waiting_discard';
  const canDeclare = gameState.currentPlayer === 'player' && gameState.playerHand.length === 13;
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-emerald-100 p-4">
      <div className="max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-4 gap-6">
          
          {/* Scoreboard Sidebar */}
          <div className="lg:col-span-1 order-2 lg:order-1">
            <Scoreboard 
              gameHistory={gameState.gameHistory}
              currentScore={gameState.score}
            />
          </div>
          
          {/* Main Game Area */}
          <div className="lg:col-span-3 order-1 lg:order-2">
        
            {/* Header */}
            <div className="text-center mb-6">
              <h1 className="text-4xl font-bold text-emerald-800 mb-2">Indian Rummy</h1>
              <div className="flex justify-center items-center gap-4 text-sm text-gray-600">
                <span className={`px-3 py-1 rounded-full ${
                  gameState.currentPlayer === 'player' ? 'bg-emerald-200 text-emerald-800' : 'bg-gray-200'
                }`}>
                  Your Turn
                </span>
                <span className={`px-3 py-1 rounded-full ${
                  gameState.currentPlayer === 'ai' ? 'bg-blue-200 text-blue-800' : 'bg-gray-200'
                }`}>
                  AI Turn
                </span>
                <span className="px-3 py-1 rounded-full bg-purple-200 text-purple-800">
                  Round {gameState.roundNumber}
                </span>
              </div>
            </div>
            
            {/* AI Hand */}
            <div className="mb-8">
              <h3 className="text-lg font-semibold text-gray-700 mb-4 text-center">AI Player ({gameState.aiHand.length} cards)</h3>
              <Hand 
                cards={gameState.aiHand} 
                isPlayerHand={false}
                jokerCard={gameState.jokerCard}
              />
            </div>
            
            {/* Decks and Game Info */}
            <div className="flex justify-center items-center gap-8 mb-8">
              <Deck 
                cards={gameState.deck} 
                type="closed"
                onDraw={handleDrawClosed}
                canDraw={canDraw}
                jokerCard={gameState.jokerCard}
              />
              
              <div className="text-center px-6 space-y-4">
                {/* Joker Display */}
                {gameState.jokerCard && (
                  <JokerDisplay jokerCard={gameState.jokerCard} />
                )}
                
                <div className="bg-white rounded-lg shadow-md p-4">
                  <h4 className="font-semibold text-gray-700 mb-2">Game Status</h4>
                  <p className="text-sm text-gray-600">{gameState.lastAction}</p>
                  {gamePhase === 'waiting_discard' && (
                    <p className="text-sm text-emerald-600 mt-2 flex items-center justify-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      Select a card to discard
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
                cards={gameState.openDeck} 
                type="open"
                onDraw={handleDrawOpen}
                canDraw={canDraw}
                jokerCard={gameState.jokerCard}
              />
            </div>
            
            {/* Player Hand */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mb-4 text-center">Your Hand ({gameState.playerHand.length} cards)</h3>
              <Hand 
                cards={gameState.playerHand}
                isPlayerHand={true}
                onCardClick={handleCardClick}
                selectedCard={selectedCard}
                canDiscard={canDiscard}
                jokerCard={gameState.jokerCard}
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
      </div>
    </div>
  );
}