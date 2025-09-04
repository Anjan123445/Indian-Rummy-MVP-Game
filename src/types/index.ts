export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'Joker'; // <-- FIXED

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  isJoker?: boolean;
  isDynamicJoker?: boolean;
  isSelected?: boolean;
}

export interface Meld {
  type: 'set' | 'sequence';
  cards: Card[];
  isPure?: boolean;
}

export interface GameState {
  deck: Card[];
  openDeck: Card[];
  playerHand: Card[];
  aiHand: Card[];
  currentPlayer: 'player' | 'ai';
  gamePhase: 'dealing' | 'playing' | 'finished';
  winner: 'player' | 'ai' | null;
  jokerCard: Card | null;
  score: {
    player: number;
    ai: number;
  };
  gameHistory: GameResult[];
  lastAction: string;
  roundNumber: number;
}

export interface GameResult {
  id: string;
  winner: 'player' | 'ai';
  playerPoints: number;
  aiPoints: number;
  timestamp: Date;
  gameType: 'valid_declaration' | 'invalid_declaration';
  playerMelds?: Meld[];
  aiMelds?: Meld[];
  jokerCard: Card;
  roundNumber: number;
}

export interface PlayerAction {
  type: 'draw_closed' | 'draw_open' | 'discard' | 'declare';
  card?: Card;
}

// Multiplayer types for future Supabase integration
export interface GameRoom {
  id: string;
  code: string;
  host_id: string;
  status: 'waiting' | 'playing' | 'finished';
  max_players: number;
  current_players: number;
  created_at: string;
  updated_at: string;
}

export interface Player {
  id: string;
  name: string;
  room_id: string;
  is_host: boolean;
  hand: Card[];
  connected: boolean;
  joined_at: string;
}

export interface MultiplayerGameState extends Omit<GameState, 'playerHand' | 'aiHand'> {
  room_id: string;
  players: Player[];
  turn_order: string[];
  current_turn_index: number;
}