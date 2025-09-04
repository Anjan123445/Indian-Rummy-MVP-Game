import React from 'react';
import { Card as CardType } from '../types';
import { isCardJoker } from '../utils/cardUtils';

interface CardProps {
  card: CardType;
  isBack?: boolean;
  onClick?: () => void;
  isSelected?: boolean;
  isDiscardable?: boolean;
  className?: string;
  jokerCard?: CardType | null;
}

export function Card({ 
  card, 
  isBack = false, 
  onClick, 
  isSelected = false, 
  isDiscardable = false,
  className = "",
  jokerCard = null
}: CardProps) {
  const suitColors = {
    hearts: 'text-red-500',
    diamonds: 'text-red-500',
    clubs: 'text-gray-800',
    spades: 'text-gray-800'
  };
  
  const suitSymbols = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠'
  };
  
  const isJokerCard = isCardJoker(card, jokerCard);
  
  if (isBack) {
    return (
      <div 
        className={`
          w-16 h-24 bg-gradient-to-br from-blue-800 to-blue-900 
          rounded-lg border-2 border-blue-700 flex items-center justify-center
          cursor-pointer hover:from-blue-700 hover:to-blue-800 transition-all
          shadow-md hover:shadow-lg transform hover:-translate-y-1
          ${className}
        `}
        onClick={onClick}
      >
        <div className="text-blue-300 text-xs font-bold">🂠</div>
      </div>
    );
  }
  
  return (
    <div 
      className={`
        w-16 h-24 bg-white rounded-lg border-2 flex flex-col items-center justify-between p-1
        cursor-pointer transition-all duration-200 shadow-md relative
        ${isSelected ? 'border-emerald-500 shadow-emerald-200 -translate-y-2' : 'border-gray-300'}
        ${isDiscardable ? 'hover:border-red-400 hover:shadow-red-200' : 'hover:border-gray-400'}
        hover:shadow-lg transform hover:-translate-y-1
        ${isJokerCard ? 'bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-400' : ''}
        ${className}
      `}
      onClick={onClick}
    >
      {/* Joker indicator */}
      {isJokerCard && (
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-yellow-500 rounded-full flex items-center justify-center">
          <span className="text-xs text-white font-bold">J</span>
        </div>
      )}
      
      {card.isJoker ? (
        <div className="h-full w-full flex items-center justify-center">
          <span className="text-2xl">🃏</span>
        </div>
      ) : (
        <>
          <div className={`text-xs font-bold ${suitColors[card.suit]}`}>
            {card.rank}
          </div>
          <div className={`text-2xl ${suitColors[card.suit]}`}>
            {suitSymbols[card.suit]}
          </div>
          <div className={`text-xs font-bold ${suitColors[card.suit]} rotate-180`}>
            {card.rank}
          </div>
        </>
      )}
    </div>
  );
}