import { Card, Meld, Rank } from '../types';
import { getRankValue, isCardJoker } from './cardUtils';

export function isValidSet(cards: Card[], jokerCard: Card | null): boolean {
  if (cards.length < 3 || cards.length > 4) return false;
  
  const nonJokers = cards.filter(card => !isCardJoker(card, jokerCard));
  if (nonJokers.length === 0) return false;
  
  // All non-joker cards must have same rank
  const rank = nonJokers[0].rank;
  const hasSameRank = nonJokers.every(card => card.rank === rank);
  
  // Check for duplicate suits (not allowed in sets)
  const suits = nonJokers.map(card => card.suit);
  const uniqueSuits = new Set(suits);
  
  return hasSameRank && uniqueSuits.size === nonJokers.length;
}

export function isValidSequence(cards: Card[], jokerCard: Card | null, allowJokers = true): boolean {
  if (cards.length < 3) return false;
  
  const nonJokers = cards.filter(card => !isCardJoker(card, jokerCard));
  if (nonJokers.length === 0) return false;
  
  // All non-joker cards must have same suit
  const suit = nonJokers[0].suit;
  if (!nonJokers.every(card => card.suit === suit)) return false;
  
  // Sort by rank value
  const sortedNonJokers = nonJokers.sort((a, b) => getRankValue(a.rank) - getRankValue(b.rank));
  
  // Check if we can form a sequence with jokers filling gaps
  const jokerCount = cards.length - nonJokers.length;
  let expectedValue = getRankValue(sortedNonJokers[0].rank);
  let jokersUsed = 0;
  
  for (let i = 0; i < sortedNonJokers.length; i++) {
    const currentValue = getRankValue(sortedNonJokers[i].rank);
    const gap = currentValue - expectedValue;
    
    if (gap < 0) return false; // Duplicate or wrong order
    if (gap > 0) {
      if (!allowJokers || jokersUsed + gap > jokerCount) return false;
      jokersUsed += gap;
    }
    
    expectedValue = currentValue + 1;
  }
  
  // Check for Ace wrapping (A-2-3 or Q-K-A)
  if (sortedNonJokers.length > 0) {
    const firstRank = getRankValue(sortedNonJokers[0].rank);
    const lastRank = getRankValue(sortedNonJokers[sortedNonJokers.length - 1].rank);
    
    // Don't allow sequences that wrap around (like K-A-2)
    if (firstRank === 1 && lastRank > 11) return false;
  }
  
  return true;
}

export function isPureSequence(cards: Card[], jokerCard: Card | null): boolean {
  return isValidSequence(cards, jokerCard, false) && !cards.some(card => isCardJoker(card, jokerCard));
}

export function findAllMelds(hand: Card[], jokerCard: Card | null): Meld[] {
  const melds: Meld[] = [];
  const usedCards = new Set<string>();
  
  // Try to find pure sequences first (highest priority)
  for (let len = 3; len <= Math.min(hand.length, 13); len++) {
    for (let i = 0; i <= hand.length - len; i++) {
      const cards = hand.slice(i, i + len);
      
      if (cards.every(card => !usedCards.has(card.id))) {
        if (isPureSequence(cards, jokerCard)) {
          melds.push({ type: 'sequence', cards, isPure: true });
          cards.forEach(card => usedCards.add(card.id));
        }
      }
    }
  }
  
  // Then find other sequences
  for (let len = 3; len <= Math.min(hand.length, 13); len++) {
    for (let i = 0; i <= hand.length - len; i++) {
      const cards = hand.slice(i, i + len);
      
      if (cards.every(card => !usedCards.has(card.id))) {
        if (isValidSequence(cards, jokerCard)) {
          melds.push({ type: 'sequence', cards, isPure: false });
          cards.forEach(card => usedCards.add(card.id));
        }
      }
    }
  }
  
  // Finally find sets
  for (let len = 3; len <= 4; len++) {
    for (let i = 0; i <= hand.length - len; i++) {
      const cards = hand.slice(i, i + len);
      
      if (cards.every(card => !usedCards.has(card.id))) {
        if (isValidSet(cards, jokerCard)) {
          melds.push({ type: 'set', cards });
          cards.forEach(card => usedCards.add(card.id));
        }
      }
    }
  }
  
  return melds;
}

export function isValidDeclaration(hand: Card[], jokerCard: Card | null): boolean {
  if (hand.length !== 13) return false;
  
  const melds = findAllMelds(hand, jokerCard);
  const usedCardIds = new Set(melds.flatMap(meld => meld.cards.map(card => card.id)));
  
  // Check if all cards are used in melds
  if (usedCardIds.size !== 13) return false;
  
  // Must have at least one pure sequence
  const hasPureSequence = melds.some(meld => meld.type === 'sequence' && meld.isPure);
  
  return hasPureSequence;
}

export function calculatePoints(hand: Card[], jokerCard: Card | null): number {
  if (isValidDeclaration(hand, jokerCard)) return 0;
  
  const melds = findAllMelds(hand, jokerCard);
  const usedCardIds = new Set(melds.flatMap(meld => meld.cards.map(card => card.id)));
  const unmatchedCards = hand.filter(card => !usedCardIds.has(card.id));
  
  // Check if player has at least one pure sequence
  const hasPureSequence = melds.some(meld => meld.type === 'sequence' && meld.isPure);
  
  if (!hasPureSequence) {
    return 80; // Full penalty for no pure sequence
  }
  
  return unmatchedCards.reduce((total, card) => {
    if (isCardJoker(card, jokerCard)) return total;
    
    switch (card.rank) {
      case 'A':
      case 'J':
      case 'Q':
      case 'K': return total + 10;
      default: return total + parseInt(card.rank);
    }
  }, 0);
}

export function getUnmatchedCards(hand: Card[], jokerCard: Card | null): Card[] {
  const melds = findAllMelds(hand, jokerCard);
  const usedCardIds = new Set(melds.flatMap(meld => meld.cards.map(card => card.id)));
  return hand.filter(card => !usedCardIds.has(card.id));
}