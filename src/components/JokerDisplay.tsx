import React from 'react';
import { Card as CardComponent } from './Card';
import { Card as CardType } from '../types';
import { Sparkles } from 'lucide-react';

interface JokerDisplayProps {
  jokerCard: CardType;
}

export function JokerDisplay({ jokerCard }: JokerDisplayProps) {
  return (
    <div className="flex flex-col items-center space-y-2 bg-white rounded-xl shadow-lg p-4 border-2 border-yellow-300">
      <div className="flex items-center gap-2 text-yellow-600">
        <Sparkles className="w-5 h-5" />
        <span className="text-sm font-bold">Joker Card</span>
        <Sparkles className="w-5 h-5" />
      </div>
      
      <CardComponent
        card={jokerCard}
        className="ring-2 ring-yellow-400 ring-opacity-50"
      />
      
      <div className="text-center">
        <div className="text-xs font-semibold text-gray-700">
          All {jokerCard.rank}s are jokers
        </div>
        <div className="text-xs text-gray-500 mt-1">
          Cannot be used in pure sequences
        </div>
      </div>
    </div>
  );
}