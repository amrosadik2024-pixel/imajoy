import React from 'react';
import type { DominoTile } from '../types/game.ts';

interface Domino3DTileProps {
  tile: DominoTile;
  leftVal?: number;
  rightVal?: number;
  isDoublePerpendicular?: boolean;
  orientation?: 'vertical' | 'horizontal' | 'auto';
  isReversed?: boolean;
  isPlayable?: boolean;
  isSelected?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export const Domino3DTile: React.FC<Domino3DTileProps> = ({
  tile,
  leftVal = tile.left,
  rightVal = tile.right,
  isDoublePerpendicular = false,
  orientation = 'auto',
  isReversed = false,
  isPlayable = false,
  isSelected = false,
  onClick,
  disabled = false,
  size = 'md',
}) => {
  const isDouble = tile.left === tile.right;
  const isVertical =
    orientation === 'vertical'
      ? true
      : orientation === 'horizontal'
      ? false
      : isDoublePerpendicular && isDouble;

  const firstVal = isReversed ? rightVal : leftVal;
  const secondVal = isReversed ? leftVal : rightVal;

  // Dot coordinates in 3x3 grid for pips 0-6
  const renderHalfPips = (val: number, halfKey: string) => {
    const dotClasses: Record<number, string[]> = {
      0: [],
      1: ['col-start-2 row-start-2'],
      2: ['col-start-1 row-start-1', 'col-start-3 row-start-3'],
      3: ['col-start-1 row-start-1', 'col-start-2 row-start-2', 'col-start-3 row-start-3'],
      4: [
        'col-start-1 row-start-1',
        'col-start-3 row-start-1',
        'col-start-1 row-start-3',
        'col-start-3 row-start-3',
      ],
      5: [
        'col-start-1 row-start-1',
        'col-start-3 row-start-1',
        'col-start-2 row-start-2',
        'col-start-1 row-start-3',
        'col-start-3 row-start-3',
      ],
      6: [
        'col-start-1 row-start-1',
        'col-start-3 row-start-1',
        'col-start-1 row-start-2',
        'col-start-3 row-start-2',
        'col-start-1 row-start-3',
        'col-start-3 row-start-3',
      ],
    };

    const activePositions = dotClasses[val] || [];

    const dotSize =
      size === 'sm'
        ? 'w-1.5 h-1.5'
        : size === 'lg'
        ? 'w-2.5 h-2.5 sm:w-3 sm:h-3'
        : isVertical
        ? 'w-2 h-2 sm:w-2.5 sm:h-2.5'
        : 'w-2 h-2';

    return (
      <div className="grid grid-cols-3 grid-rows-3 p-1 w-full h-full items-center justify-items-center">
        {activePositions.map((pos, idx) => (
          <span
            key={`${halfKey}-dot-${idx}`}
            className={`${pos} ${dotSize} rounded-full bg-slate-950 shadow-[inset_0_1px_1.5px_rgba(0,0,0,0.8),0_0.5px_0_rgba(255,255,255,0.7)]`}
          />
        ))}
      </div>
    );
  };

  const containerSizes = {
    sm: isVertical ? 'w-8 h-16' : 'w-16 h-8',
    md: isVertical
      ? 'w-12 h-24 sm:w-14 sm:h-28'
      : 'w-20 h-10 sm:w-22 sm:h-11',
    lg: isVertical ? 'w-16 h-32' : 'w-32 h-16',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`relative select-none rounded-xl transition-all duration-150 flex ${
        isVertical ? 'flex-col' : 'flex-row'
      } items-center justify-between p-1 border border-[#D9D0C1] bg-gradient-to-br from-[#FFFDF8] via-[#F8F3EA] to-[#E9E1D0] ${
        containerSizes[size]
      } ${
        isSelected
          ? 'ring-3 ring-amber-400 scale-105 -translate-y-2 shadow-[0_12px_24px_rgba(0,0,0,0.4),0_0_16px_rgba(245,158,11,0.5)] z-20'
          : isPlayable
          ? 'cursor-pointer hover:-translate-y-1.5 hover:shadow-[0_10px_22px_rgba(0,0,0,0.35),0_0_12px_rgba(16,185,129,0.5)] ring-2 ring-emerald-400 shadow-[0_4px_12px_rgba(0,0,0,0.25)] z-10'
          : disabled
          ? 'opacity-60 cursor-not-allowed shadow-[0_2px_6px_rgba(0,0,0,0.15)]'
          : 'shadow-[0_4px_10px_rgba(0,0,0,0.25),0_1px_2px_rgba(0,0,0,0.15)] hover:-translate-y-0.5'
      }`}
      style={{
        boxShadow: isSelected
          ? '0 10px 22px rgba(0, 0, 0, 0.35), 0 0 16px rgba(245, 158, 11, 0.4), inset 0 1px 1px #ffffff, inset 0 -2px 3px rgba(0,0,0,0.08)'
          : isPlayable
          ? '0 6px 16px rgba(0, 0, 0, 0.3), 0 0 10px rgba(16, 185, 129, 0.35), inset 0 1px 1px #ffffff, inset 0 -2px 3px rgba(0,0,0,0.08)'
          : '0 4px 10px rgba(0, 0, 0, 0.25), inset 0 1px 1px #ffffff, inset 0 -2px 3px rgba(0,0,0,0.07)',
      }}
    >
      {/* First Half (Top / Left) */}
      <div className="flex-1 w-full h-full flex items-center justify-center">
        {renderHalfPips(firstVal, 'first')}
      </div>

      {/* Divider with Center Metallic Brass Pivot Pin */}
      <div
        className={`relative bg-amber-600/40 shadow-inner flex items-center justify-center shrink-0 ${
          isVertical ? 'w-full h-[1.5px] my-0.5' : 'h-full w-[1.5px] mx-0.5'
        }`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-tr from-amber-600 via-amber-300 to-amber-100 shadow-[0_0.5px_1px_rgba(0,0,0,0.45)]" />
      </div>

      {/* Second Half (Bottom / Right) */}
      <div className="flex-1 w-full h-full flex items-center justify-center">
        {renderHalfPips(secondVal, 'second')}
      </div>
    </button>
  );
};
