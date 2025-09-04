import { Card, Suit, Rank } from '../types';

export const suits: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
export const ranks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function createDeck(): Card[] {
  const deck: Card[] = [];
  
  // Standard 52 cards
  for (const suit of suits) {
    for (const rank of ranks) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        isJoker: false,
        isDynamicJoker: false
      });
    }
  }

  // Add the two printed jokers
  deck.push({
    id: `joker-1`,
    suit: 'clubs', // Or any suit, it's irrelevant for jokers
    rank: 'Joker',
    isJoker: true,
    isDynamicJoker: false
  });
  deck.push({
    id: `joker-2`,
    suit: 'spades',
    rank: 'Joker',
    isJoker: true,
    isDynamicJoker: false
  });
  
  return shuffleDeck(deck);
}

export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function getCardValue(card: Card): number {
  if (card.isJoker || card.isDynamicJoker) return 0;
  
  switch (card.rank) {
    case 'A': return 10;
    case 'J':
    case 'Q':
    case 'K': return 10;
    case '2':
    case '3':
    case '4':
    case '5':
    case '6':
    case '7':
    case '8':
    case '9':
    case '10': return parseInt(card.rank);
    default: return 0;
  }
}

export function getCardDisplay(card: Card): string {
  if (card.isJoker) return '🃏';
  
  const suitSymbols = {
    hearts: '♥️',
    diamonds: '♦️',
    clubs: '♣️',
    spades: '♠️'
  };
  
  return `${card.rank}${suitSymbols[card.suit]}`;
}

export function getRankValue(rank: Rank): number {
  switch (rank) {
    case 'A': return 1;
    case '2': return 2;
    case '3': return 3;
    case '4': return 4;
    case '5': return 5;
    case '6': return 6;
    case '7': return 7;
    case '8': return 8;
    case '9': return 9;
    case '10': return 10;
    case 'J': return 11;
    case 'Q': return 12;
    case 'K': return 13;
    default: return 0; // For 'Joker'
  }
}

export function sortCards(cards: Card[]): Card[] {
  return [...cards].sort((a, b) => {
    // Jokers first
    if (a.isJoker && !b.isJoker) return -1;
    if (!a.isJoker && b.isJoker) return 1;
    
    // Then by dynamic joker status
    if (a.isDynamicJoker && !b.isDynamicJoker) return -1;
    if (!a.isDynamicJoker && b.isDynamicJoker) return 1;

    // Then by suit (a fixed order)
    const suitOrder = { spades: 0, hearts: 1, diamonds: 2, clubs: 3 };
    if (suitOrder[a.suit] !== suitOrder[b.suit]) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    
    // Then by rank value
    return getRankValue(a.rank) - getRankValue(b.rank);
  });
}

export function markDynamicJokers(cards: Card[], jokerCard: Card | null): Card[] {
  if (!jokerCard) return cards;
  
  return cards.map(card => ({
    ...card,
    isDynamicJoker: !card.isJoker && card.rank === jokerCard.rank
  }));
}

export function isCardJoker(card: Card, jokerCard: Card | null): boolean {
  return card.isJoker || (jokerCard !== null && card.rank === jokerCard.rank);
}