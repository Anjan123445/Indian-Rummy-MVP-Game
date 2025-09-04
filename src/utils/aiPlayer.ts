import { Card, GameState, PlayerAction } from '../types';
import { findAllMelds, isValidDeclaration } from './meldUtils';
import { getCardValue, getRankValue, isCardJoker } from './cardUtils';

export class AIPlayer {
  
  decideAction(gameState: GameState): PlayerAction {
    const { aiHand, jokerCard } = gameState;
    
    // Check if we can declare
    if (isValidDeclaration(aiHand, jokerCard)) {
      return { type: 'declare' };
    }
    
    // Decide whether to draw from open or closed deck
    const topOpenCard = gameState.openDeck[gameState.openDeck.length - 1];
    const shouldDrawFromOpen = this.shouldDrawFromOpen(aiHand, topOpenCard, jokerCard);
    
    return shouldDrawFromOpen 
      ? { type: 'draw_open' }
      : { type: 'draw_closed' };
  }
  
  private shouldDrawFromOpen(hand: Card[], topCard: Card, jokerCard: Card | null): boolean {
    // Test if adding this card would complete or improve any melds
    const testHand = [...hand, topCard];
    const currentMelds = findAllMelds(hand, jokerCard);
    const newMelds = findAllMelds(testHand, jokerCard);
    
    // If we get more or better melds, draw from open
    if (newMelds.length > currentMelds.length) return true;
    
    // Check if it improves our sequences (especially pure sequences)
    const currentPureSequences = currentMelds.filter(m => m.type === 'sequence' && m.isPure).length;
    const newPureSequences = newMelds.filter(m => m.type === 'sequence' && m.isPure).length;
    
    if (newPureSequences > currentPureSequences) return true;
    
    // Check if the card fits well with existing cards
    return this.cardFitsWell(hand, topCard, jokerCard);
  }
  
  private cardFitsWell(hand: Card[], card: Card, jokerCard: Card | null): boolean {
    if (isCardJoker(card, jokerCard)) return true;
    
    // Count how many cards of same rank or consecutive ranks in same suit
    let connections = 0;
    
    for (const handCard of hand) {
      if (isCardJoker(handCard, jokerCard)) continue;
      
      // Same rank (for sets)
      if (handCard.rank === card.rank && handCard.suit !== card.suit) {
        connections++;
      }
      
      // Consecutive rank in same suit (for sequences)
      if (handCard.suit === card.suit) {
        const rankDiff = Math.abs(getRankValue(handCard.rank) - getRankValue(card.rank));
        if (rankDiff === 1) connections++;
      }
    }
    
    return connections >= 1;
  }
  
  chooseDiscardCard(hand: Card[], jokerCard: Card | null): Card {
    // Never discard jokers
    const nonJokers = hand.filter(card => !isCardJoker(card, jokerCard));
    
    // Find cards that are not part of any potential meld
    const melds = findAllMelds(hand, jokerCard);
    const usedCardIds = new Set(melds.flatMap(meld => meld.cards.map(card => card.id)));
    const unusedCards = nonJokers.filter(card => !usedCardIds.has(card.id));
    
    if (unusedCards.length > 0) {
      // Discard highest value unused card
      return unusedCards.reduce((highest, card) => 
        getCardValue(card) > getCardValue(highest) ? card : highest
      );
    }
    
    // If all cards are used in melds, discard from the least complete meld
    const incompleteCards = nonJokers.filter(card => {
      const cardMelds = melds.filter(meld => meld.cards.some(c => c.id === card.id));
      return cardMelds.some(meld => meld.cards.length === 3); // Prefer cards from 3-card melds
    });
    
    if (incompleteCards.length > 0) {
      return incompleteCards.reduce((highest, card) => 
        getCardValue(card) > getCardValue(highest) ? card : highest
      );
    }
    
    // Last resort: discard highest value card
    return nonJokers.reduce((highest, card) => 
      getCardValue(card) > getCardValue(highest) ? card : highest
    );
  }
}