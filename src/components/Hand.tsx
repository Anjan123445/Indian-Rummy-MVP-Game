import React from 'react';
import { Card as CardComponent } from './Card';
import { Card as CardType } from '../types';

interface HandProps {
  cards: CardType[];
  isPlayerHand?: boolean;
  onCardClick?: (card: CardType) => void;
  selectedCard?: CardType | null;
  canDiscard?: boolean;
  jokerCard?: CardType | null;
}

export function Hand({ 
  cards, 
  isPlayerHand = false, 
  onCardClick, 
  selectedCard,
  canDiscard = false,
  jokerCard = null
}: HandProps) {
  if (!isPlayerHand) {
    // AI hand - show card backs
    return (
      <div className="flex flex-wrap gap-1 justify-center">
        {cards.map((_, index) => (
          <CardComponent
            key={index}
            card={cards[0]} // Dummy card for back display
            isBack={true}
            className="transform -rotate-1 hover:rotate-0"
          />
        ))}
      </div>
    );
  }
  
  return (
    <div className="flex flex-wrap gap-2 justify-center p-4">
      {cards.map((card) => (
        <CardComponent
          key={card.id}
          card={card}
          onClick={() => onCardClick?.(card)}
          isSelected={selectedCard?.id === card.id}
          isDiscardable={canDiscard && selectedCard?.id === card.id}
          jokerCard={jokerCard}
        />
      ))}
    </div>
  );
}