import React from 'react';
import { Card as CardComponent } from './Card';
import { Card as CardType } from '../types';

interface DeckProps {
  cards: CardType[];
  type: 'closed' | 'open';
  onDraw?: () => void;
  canDraw?: boolean;
  jokerCard?: CardType | null;
}

export function Deck({ cards, type, onDraw, canDraw = false, jokerCard = null }: DeckProps) {
  const topCard = cards[cards.length - 1];
  
  if (type === 'closed') {
    return (
      <div className="flex flex-col items-center space-y-2">
        <div className="text-sm font-semibold text-gray-700">Closed Deck</div>
        <div className="relative">
          {/* Stack effect with multiple card backs */}
          <CardComponent
            card={topCard}
            isBack={true}
            className="absolute transform translate-x-1 translate-y-1"
          />
          <CardComponent
            card={topCard}
            isBack={true}
            onClick={canDraw ? onDraw : undefined}
            className={canDraw ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}
          />
        </div>
        <div className="text-xs text-gray-500">{cards.length} cards</div>
      </div>
    );
  }
  
  return (
    <div className="flex flex-col items-center space-y-2">
      <div className="text-sm font-semibold text-gray-700">Open Deck</div>
      <div className="relative">
        {cards.length > 1 && (
          <CardComponent
            card={cards[cards.length - 2]}
            className="absolute transform translate-x-1 translate-y-1 opacity-50"
            jokerCard={jokerCard}
          />
        )}
        <CardComponent
          card={topCard}
          onClick={canDraw ? onDraw : undefined}
          className={`
            ${canDraw ? 'cursor-pointer hover:scale-105' : 'cursor-not-allowed opacity-50'}
            ${canDraw ? 'ring-2 ring-emerald-400 ring-opacity-50' : ''}
          `}
          jokerCard={jokerCard}
        />
      </div>
      <div className="text-xs text-gray-500">{cards.length} cards</div>
    </div>
  );
}