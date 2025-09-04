import React, { useState } from 'react';
import { GameResult, Card } from '../types';
import { Trophy, Calendar, Target, Eye, EyeOff, Crown, Medal, Sparkles } from 'lucide-react';
import { getCardValue, isCardJoker } from '../utils/cardUtils';
import { getUnmatchedCards } from '../utils/meldUtils';

interface ScoreboardProps {
  gameHistory: GameResult[];
  currentScore: { player: number; ai: number };
}

export function Scoreboard({ gameHistory, currentScore }: ScoreboardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [selectedGame, setSelectedGame] = useState<GameResult | null>(null);
  
  const playerWins = gameHistory.filter(game => game.winner === 'player').length;
  const aiWins = gameHistory.filter(game => game.winner === 'ai').length;
  const totalGames = gameHistory.length;
  
  const averagePlayerPoints = totalGames > 0 
    ? Math.round(gameHistory.reduce((sum, game) => sum + game.playerPoints, 0) / totalGames)
    : 0;
  
  const averageAiPoints = totalGames > 0
    ? Math.round(gameHistory.reduce((sum, game) => sum + game.aiPoints, 0) / totalGames)
    : 0;

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const renderMeldBreakdown = (melds: any[], hand: Card[], jokerCard: Card) => {
    const unmatchedCards = getUnmatchedCards(hand, jokerCard);
    
    return (
      <div className="space-y-3">
        {melds.length > 0 && (
          <div>
            <h5 className="font-semibold text-gray-700 mb-2">Valid Melds:</h5>
            <div className="space-y-2">
              {melds.map((meld, index) => (
                <div key={index} className="bg-emerald-50 rounded-lg p-2">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      meld.type === 'sequence' 
                        ? meld.isPure 
                          ? 'bg-emerald-200 text-emerald-800' 
                          : 'bg-blue-200 text-blue-800'
                        : 'bg-purple-200 text-purple-800'
                    }`}>
                      {meld.type === 'sequence' 
                        ? meld.isPure ? 'Pure Sequence' : 'Sequence'
                        : 'Set'
                      }
                    </span>
                  </div>
                  <div className="flex gap-1 flex-wrap">
                    {meld.cards.map((card: Card, cardIndex: number) => (
                      <span key={cardIndex} className={`text-xs px-2 py-1 rounded border ${
                        isCardJoker(card, jokerCard) ? 'bg-yellow-100 border-yellow-300' : 'bg-white'
                      }`}>
                        {card.isJoker ? '🃏' : `${card.rank}${card.suit.charAt(0).toUpperCase()}`}
                        {isCardJoker(card, jokerCard) && !card.isJoker && (
                          <span className="ml-1 text-yellow-600">J</span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {unmatchedCards.length > 0 && (
          <div>
            <h5 className="font-semibold text-gray-700 mb-2">Unmatched Cards:</h5>
            <div className="bg-red-50 rounded-lg p-2">
              <div className="flex flex-wrap gap-1 mb-2">
                {unmatchedCards.map((card, index) => (
                  <span key={index} className="text-xs bg-white px-2 py-1 rounded border">
                    {card.isJoker ? '🃏' : `${card.rank}${card.suit.charAt(0).toUpperCase()}`}
                    <span className="ml-1 text-red-600">({getCardValue(card)}pts)</span>
                  </span>
                ))}
              </div>
              <div className="text-sm font-semibold text-red-700">
                Total: {unmatchedCards.reduce((sum, card) => sum + getCardValue(card), 0)} points
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-lg border border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Trophy className="w-6 h-6 text-yellow-500" />
            <h3 className="text-lg font-bold text-gray-800">Scoreboard</h3>
          </div>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="flex items-center gap-2 px-3 py-1 text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            {isExpanded ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {isExpanded ? 'Collapse' : 'Expand'}
          </button>
        </div>
      </div>

      {/* Current Game Score */}
      <div className="p-4 bg-gradient-to-r from-emerald-50 to-blue-50">
        <h4 className="font-semibold text-gray-700 mb-3">Current Game</h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-emerald-600">{currentScore.player}</div>
            <div className="text-sm text-gray-600">Your Points</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">{currentScore.ai}</div>
            <div className="text-sm text-gray-600">AI Points</div>
          </div>
        </div>
      </div>

      {/* Overall Statistics */}
      <div className="p-4 border-b border-gray-200">
        <h4 className="font-semibold text-gray-700 mb-3">Overall Statistics</h4>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="bg-emerald-50 rounded-lg p-3">
            <Crown className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-emerald-600">{playerWins}</div>
            <div className="text-xs text-gray-600">Your Wins</div>
          </div>
          <div className="bg-blue-50 rounded-lg p-3">
            <Medal className="w-5 h-5 text-blue-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-blue-600">{aiWins}</div>
            <div className="text-xs text-gray-600">AI Wins</div>
          </div>
          <div className="bg-gray-50 rounded-lg p-3">
            <Target className="w-5 h-5 text-gray-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-gray-600">{averagePlayerPoints}</div>
            <div className="text-xs text-gray-600">Avg Points</div>
          </div>
          <div className="bg-purple-50 rounded-lg p-3">
            <Calendar className="w-5 h-5 text-purple-600 mx-auto mb-1" />
            <div className="text-lg font-bold text-purple-600">{totalGames}</div>
            <div className="text-xs text-gray-600">Games Played</div>
          </div>
        </div>
      </div>

      {/* Game History */}
      {isExpanded && (
        <div className="p-4">
          <h4 className="font-semibold text-gray-700 mb-3">Game History</h4>
          {gameHistory.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No games played yet</p>
          ) : (
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {gameHistory.slice().reverse().map((game, index) => (
                <div key={game.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-3 rounded-full ${
                        game.winner === 'player' ? 'bg-emerald-500' : 'bg-blue-500'
                      }`} />
                      <div>
                        <div className="font-medium text-gray-800">
                          {game.winner === 'player' ? 'You Won' : 'AI Won'}
                        </div>
                        <div className="text-xs text-gray-500 flex items-center gap-1">
                          <span>{formatDate(game.timestamp)}</span>
                          <span>•</span>
                          <span>Round {game.roundNumber}</span>
                          <Sparkles className="w-3 h-3 text-yellow-500" />
                          <span>{game.jokerCard.rank}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        You: {game.playerPoints} | AI: {game.aiPoints}
                      </div>
                      <div className="text-xs text-gray-500 capitalize">
                        {game.gameType.replace('_', ' ')}
                      </div>
                    </div>
                    <button
                      onClick={() => setSelectedGame(selectedGame?.id === game.id ? null : game)}
                      className="text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                  </div>
                  
                  {/* Detailed Game Breakdown */}
                  {selectedGame?.id === game.id && (
                    <div className="mt-4 pt-4 border-t border-gray-200">
                      <div className="mb-3 p-2 bg-yellow-50 rounded-lg border border-yellow-200">
                        <div className="flex items-center justify-center gap-2 text-yellow-700">
                          <Sparkles className="w-4 h-4" />
                          <span className="font-semibold">Joker: {game.jokerCard.rank} of {game.jokerCard.suit}</span>
                          <Sparkles className="w-4 h-4" />
                        </div>
                      </div>
                      
                      <div className="grid md:grid-cols-2 gap-4">
                        <div>
                          <h5 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                            <Crown className="w-4 h-4" />
                            Your Hand
                          </h5>
                          {game.playerMelds && renderMeldBreakdown(
                            game.playerMelds,
                            [], // We'd need the actual hand here for unmatched cards
                            game.jokerCard
                          )}
                        </div>
                        <div>
                          <h5 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
                            <Medal className="w-4 h-4" />
                            AI Hand
                          </h5>
                          {game.aiMelds && renderMeldBreakdown(
                            game.aiMelds,
                            [], // We'd need the actual hand here for unmatched cards
                            game.jokerCard
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}