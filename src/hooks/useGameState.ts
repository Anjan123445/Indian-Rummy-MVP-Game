import { useState, useCallback } from 'react';
import { GameState, Card, PlayerAction, GameResult } from '../types';
import { createDeck, sortCards, markDynamicJokers } from '../utils/cardUtils';
import { isValidDeclaration, calculatePoints, findAllMelds, getUnmatchedCards } from '../utils/meldUtils';
import { AIPlayer } from '../utils/aiPlayer';

const aiPlayer = new AIPlayer();

export function useGameState() {
  const [gameState, setGameState] = useState<GameState>(() => initializeGame());
  
  function initializeGame(): GameState {
    const deck = createDeck();
    const playerHand: Card[] = [];
    const aiHand: Card[] = [];
    
    // Deal 13 cards to each player
    for (let i = 0; i < 13; i++) {
      playerHand.push(deck.pop()!);
      aiHand.push(deck.pop()!);
    }
    
    // Select joker card
    const jokerCard = deck.pop()!;
    
    // Start open deck with one card
    const openDeck = [deck.pop()!];
    
    // Mark dynamic jokers in hands
    const markedPlayerHand = markDynamicJokers(playerHand, jokerCard);
    const markedAiHand = markDynamicJokers(aiHand, jokerCard);
    
    return {
      deck,
      openDeck,
      playerHand: sortCards(markedPlayerHand),
      aiHand: sortCards(markedAiHand),
      currentPlayer: 'player',
      gamePhase: 'playing',
      winner: null,
      jokerCard,
      score: { player: 0, ai: 0 },
      gameHistory: [],
      lastAction: `Game started. Joker card: ${jokerCard.rank} of ${jokerCard.suit}`,
      roundNumber: 1
    };
  }
  
  const drawCard = useCallback((source: 'closed' | 'open') => {
    setGameState(prev => {
      if (prev.currentPlayer !== 'player' || prev.gamePhase !== 'playing') return prev;
      
      let drawnCard: Card;
      let newDeck = [...prev.deck];
      let newOpenDeck = [...prev.openDeck];
      
      if (source === 'open') {
        drawnCard = newOpenDeck.pop()!;
      } else {
        drawnCard = newDeck.pop()!;
      }
      
      // Mark as dynamic joker if applicable
      const markedCard = markDynamicJokers([drawnCard], prev.jokerCard)[0];
      const newPlayerHand = sortCards([...prev.playerHand, markedCard]);
      
      return {
        ...prev,
        deck: newDeck,
        openDeck: newOpenDeck,
        playerHand: newPlayerHand,
        lastAction: `You drew a card from the ${source} deck`
      };
    });
  }, []);
  
  const discardCard = useCallback((card: Card) => {
    setGameState(prev => {
      if (prev.currentPlayer !== 'player' || prev.gamePhase !== 'playing') return prev;
      
      const newPlayerHand = prev.playerHand.filter(c => c.id !== card.id);
      const newOpenDeck = [...prev.openDeck, card];
      
      return {
        ...prev,
        playerHand: newPlayerHand,
        openDeck: newOpenDeck,
        currentPlayer: 'ai',
        lastAction: `You discarded ${card.rank} of ${card.suit}`
      };
    });
  }, []);
  
  const declareHand = useCallback(() => {
    setGameState(prev => {
      if (prev.currentPlayer !== 'player' || prev.gamePhase !== 'playing') return prev;
      
      const isValid = isValidDeclaration(prev.playerHand, prev.jokerCard);
      const playerMelds = findAllMelds(prev.playerHand, prev.jokerCard);
      const aiMelds = findAllMelds(prev.aiHand, prev.jokerCard);
      const playerUnmatched = getUnmatchedCards(prev.playerHand, prev.jokerCard);
      const aiUnmatched = getUnmatchedCards(prev.aiHand, prev.jokerCard);
      
      const gameResult: GameResult = {
        id: `game-${Date.now()}`,
        winner: isValid ? 'player' : 'ai',
        playerPoints: isValid ? 0 : calculatePoints(prev.playerHand, prev.jokerCard),
        aiPoints: isValid ? calculatePoints(prev.aiHand, prev.jokerCard) : 0,
        timestamp: new Date(),
        gameType: isValid ? 'valid_declaration' : 'invalid_declaration',
        playerMelds,
        aiMelds,
        jokerCard: prev.jokerCard!,
        roundNumber: prev.roundNumber
      };
      
      if (isValid) {
        const aiPoints = calculatePoints(prev.aiHand, prev.jokerCard);
        return {
          ...prev,
          gamePhase: 'finished',
          winner: 'player',
          score: { player: 0, ai: aiPoints },
          gameHistory: [...prev.gameHistory, gameResult],
          lastAction: 'You won! Valid declaration.'
        };
      } else {
        const playerPoints = calculatePoints(prev.playerHand, prev.jokerCard);
        return {
          ...prev,
          gamePhase: 'finished',
          winner: 'ai',
          score: { player: playerPoints, ai: 0 },
          gameHistory: [...prev.gameHistory, gameResult],
          lastAction: 'Invalid declaration! You lose.'
        };
      }
    });
  }, []);
  
  const executeAITurn = useCallback(() => {
    setGameState(prev => {
      if (prev.currentPlayer !== 'ai' || prev.gamePhase !== 'playing') return prev;
      
      const action = aiPlayer.decideAction(prev);
      
      if (action.type === 'declare') {
        const playerMelds = findAllMelds(prev.playerHand, prev.jokerCard);
        const aiMelds = findAllMelds(prev.aiHand, prev.jokerCard);
        const playerPoints = calculatePoints(prev.playerHand, prev.jokerCard);
        
        const gameResult: GameResult = {
          id: `game-${Date.now()}`,
          winner: 'ai',
          playerPoints,
          aiPoints: 0,
          timestamp: new Date(),
          gameType: 'valid_declaration',
          playerMelds,
          aiMelds,
          jokerCard: prev.jokerCard!,
          roundNumber: prev.roundNumber
        };
        
        return {
          ...prev,
          gamePhase: 'finished',
          winner: 'ai',
          score: { player: playerPoints, ai: 0 },
          gameHistory: [...prev.gameHistory, gameResult],
          lastAction: 'AI declared and won!'
        };
      }
      
      // AI draws a card
      let drawnCard: Card;
      let newDeck = [...prev.deck];
      let newOpenDeck = [...prev.openDeck];
      
      if (action.type === 'draw_open') {
        drawnCard = newOpenDeck.pop()!;
      } else {
        drawnCard = newDeck.pop()!;
      }
      
      // Mark as dynamic joker if applicable
      const markedCard = markDynamicJokers([drawnCard], prev.jokerCard)[0];
      const handWithDrawnCard = [...prev.aiHand, markedCard];
      
      // AI discards a card
      const discardedCard = aiPlayer.chooseDiscardCard(handWithDrawnCard, prev.jokerCard);
      const newAIHand = sortCards(handWithDrawnCard.filter(c => c.id !== discardedCard.id));
      newOpenDeck.push(discardedCard);
      
      return {
        ...prev,
        deck: newDeck,
        openDeck: newOpenDeck,
        aiHand: newAIHand,
        currentPlayer: 'player',
        lastAction: `AI drew from ${action.type === 'draw_open' ? 'open' : 'closed'} deck and discarded ${discardedCard.rank} of ${discardedCard.suit}`
      };
    });
  }, []);
  
  const newGame = useCallback(() => {
    setGameState(prev => ({
      ...initializeGame(),
      gameHistory: prev.gameHistory,
      roundNumber: prev.roundNumber + 1
    }));
  }, []);
  
  return {
    gameState,
    actions: {
      drawCard,
      discardCard,
      declareHand,
      executeAITurn,
      newGame
    }
  };
}