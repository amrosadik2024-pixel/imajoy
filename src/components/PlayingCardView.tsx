import { useState } from 'react';
import { Crown } from 'lucide-react';
import type { CardRank, CardSuit, PlayingCard } from '../types/game.ts';

const COURT_IMAGES: Partial<Record<CardRank, string>> = {
  K: '/src/assets/images/card_king_portrait_1795614651077.jpg',
  Q: '/src/assets/images/card_queen_portrait_1795614651990.jpg',
  J: '/src/assets/images/card_jack_portrait_1795614652861.jpg',
};

const CARD_BACK_IMAGE = '/src/assets/images/card_back_pattern_1795614654043.jpg';

const SUIT_SYMBOLS: Record<CardSuit, string> = {
  spades: '♠',
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
};

// Classic playing card pip coordinates in % (x, y, inverted)
const PIP_LAYOUTS: Record<string, Array<[number, number, boolean?]>> = {
  '2': [
    [50, 20],
    [50, 80, true],
  ],
  '3': [
    [50, 18],
    [50, 50],
    [50, 82, true],
  ],
  '4': [
    [30, 20],
    [70, 20],
    [30, 80, true],
    [70, 80, true],
  ],
  '5': [
    [30, 20],
    [70, 20],
    [50, 50],
    [30, 80, true],
    [70, 80, true],
  ],
  '6': [
    [30, 18],
    [70, 18],
    [30, 50],
    [70, 50],
    [30, 82, true],
    [70, 82, true],
  ],
  '7': [
    [30, 18],
    [70, 18],
    [50, 34],
    [30, 50],
    [70, 50],
    [30, 82, true],
    [70, 82, true],
  ],
  '8': [
    [30, 18],
    [70, 18],
    [50, 34],
    [30, 50],
    [70, 50],
    [50, 66, true],
    [30, 82, true],
    [70, 82, true],
  ],
  '9': [
    [30, 16],
    [70, 16],
    [30, 38],
    [70, 38],
    [50, 50],
    [30, 62, true],
    [70, 62, true],
    [30, 84, true],
    [70, 84, true],
  ],
  '10': [
    [30, 16],
    [70, 16],
    [50, 27],
    [30, 38],
    [70, 38],
    [30, 62, true],
    [70, 62, true],
    [50, 73, true],
    [30, 84, true],
    [70, 84, true],
  ],
};

function SuitIcon({
  suit,
  className = 'w-3 h-3',
}: {
  suit: CardSuit;
  className?: string;
}) {
  if (suit === 'spades') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2C9 6.5 4 10.2 4 14.3c0 2.6 2 4.5 4.4 4.5 1.3 0 2.4-.6 3.1-1.5-.2 1.8-.9 3.4-2.3 4.7h5.6c-1.4-1.3-2.1-2.9-2.3-4.7.7.9 1.8 1.5 3.1 1.5 2.4 0 4.4-1.9 4.4-4.5C20 10.2 15 6.5 12 2z" />
      </svg>
    );
  }
  if (suit === 'hearts') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
      </svg>
    );
  }
  if (suit === 'diamonds') {
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d="M12 2L4.5 12 12 22l7.5-10L12 2z" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.5a4.2 4.2 0 0 0-4.2 4.2c0 1.2.5 2.3 1.3 3a4.3 4.3 0 0 0-5.6 4.1c0 2.4 1.9 4.3 4.3 4.3 1.4 0 2.6-.7 3.4-1.7-.2 1.9-.9 3.6-2.2 5.1h6c-1.3-1.5-2-3.2-2.2-5.1.8 1 2 1.7 3.4 1.7 2.4 0 4.3-1.9 4.3-4.3a4.3 4.3 0 0 0-5.6-4.1c.8-.7 1.3-1.8 1.3-3A4.2 4.2 0 0 0 12 2.5z" />
    </svg>
  );
}

interface PlayingCardViewProps {
  card?: PlayingCard;
  faceDown?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  selected?: boolean;
  highlighted?: boolean;
  dimmed?: boolean;
  onClick?: () => void;
  className?: string;
}

export function PlayingCardView({
  card,
  faceDown = false,
  size = 'md',
  selected = false,
  highlighted = false,
  dimmed = false,
  onClick,
  className = '',
}: PlayingCardViewProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const sizeStyles = {
    xs: 'w-9 h-[52px] rounded-lg',
    sm: 'w-12 h-[68px] rounded-lg',
    md: 'w-[68px] h-[96px] sm:w-[78px] sm:h-[110px] rounded-xl',
    lg: 'w-[74px] h-[106px] sm:w-[86px] sm:h-[122px] rounded-xl',
  }[size];

  const stateRing = selected
    ? 'ring-2 ring-sky-400 border-sky-500 -translate-y-2 shadow-lg z-10'
    : highlighted
      ? 'ring-2 ring-emerald-400 border-emerald-500 shadow-md'
      : 'border-slate-300 shadow-sm';

  if (faceDown || !card) {
    return (
      <div
        className={`relative overflow-hidden bg-white border border-slate-200 shadow-sm select-none shrink-0 ${sizeStyles} ${className}`}
      >
        {!imgFailed ? (
          <img
            src={CARD_BACK_IMAGE}
            alt="Playing card back"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full p-1 bg-white">
            <div className="w-full h-full rounded-md bg-gradient-to-br from-emerald-700 via-sky-800 to-emerald-900 border border-amber-300/70 flex items-center justify-center">
              <div className="w-4 h-4 rotate-45 border border-amber-300/80" />
            </div>
          </div>
        )}
      </div>
    );
  }

  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const colorClass = isRed ? 'text-red-600' : 'text-slate-900';
  const courtImage = COURT_IMAGES[card.rank];
  const pips = PIP_LAYOUTS[card.rank];

  const cornerTextSize =
    size === 'sm' ? 'text-[10px]' : size === 'md' ? 'text-xs sm:text-sm' : 'text-sm sm:text-base';
  const cornerIconSize =
    size === 'sm' ? 'w-2 h-2' : size === 'md' ? 'w-2.5 h-2.5 sm:w-3 sm:h-3' : 'w-3 h-3 sm:w-3.5 sm:h-3.5';

  const content = (
    <div
      dir="ltr"
      className={`relative bg-[#FFFDF9] border select-none overflow-hidden transition-transform duration-150 ${sizeStyles} ${stateRing} ${
        dimmed ? 'opacity-65' : ''
      } ${onClick ? 'cursor-pointer hover:-translate-y-1' : ''} ${className}`}
    >
      {/* Top-left index */}
      <div
        className={`absolute top-1 left-1 flex flex-col items-center leading-none font-display font-extrabold z-10 ${colorClass}`}
      >
        <span className={cornerTextSize}>{card.rank}</span>
        <SuitIcon suit={card.suit} className={cornerIconSize} />
      </div>

      {/* Bottom-right inverted index */}
      <div
        className={`absolute bottom-1 right-1 flex flex-col items-center leading-none font-display font-extrabold rotate-180 z-10 ${colorClass}`}
      >
        <span className={cornerTextSize}>{card.rank}</span>
        <SuitIcon suit={card.suit} className={cornerIconSize} />
      </div>

      {/* Center Artwork: Court Portrait / Ace Emblem / Classic Pips */}
      <div className="absolute inset-x-[17%] inset-y-[13%] flex items-center justify-center">
        {courtImage ? (
          <div className="relative w-full h-full rounded-md border border-amber-400/70 bg-[#FAF4E8] overflow-hidden flex items-center justify-center">
            {!imgFailed ? (
              <img
                src={courtImage}
                alt={`${card.rank} ${SUIT_SYMBOLS[card.suit]}`}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className={`flex flex-col items-center justify-center gap-0.5 ${colorClass}`}>
                <Crown className="w-5 h-5 text-amber-500" />
                <span className="font-display font-black text-base">{card.rank}</span>
              </div>
            )}
            <span
              className={`absolute top-0.5 right-0.5 leading-none bg-white/85 rounded px-0.5 ${colorClass}`}
            >
              <SuitIcon suit={card.suit} className="w-2.5 h-2.5" />
            </span>
          </div>
        ) : card.rank === 'A' ? (
          <div className={`flex items-center justify-center ${colorClass}`}>
            <SuitIcon
              suit={card.suit}
              className={size === 'sm' ? 'w-6 h-6' : size === 'md' ? 'w-8 h-8 sm:w-9 sm:h-9' : 'w-9 h-9 sm:w-11 sm:h-11'}
            />
          </div>
        ) : pips ? (
          <div className={`relative w-full h-full ${colorClass}`}>
            {pips.map(([x, y, inv], idx) => (
              <span
                key={idx}
                style={{ left: `${x}%`, top: `${y}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 ${inv ? 'rotate-180' : ''}`}
              >
                <SuitIcon
                  suit={card.suit}
                  className={size === 'sm' ? 'w-2 h-2' : size === 'md' ? 'w-2.5 h-2.5 sm:w-3 sm:h-3' : 'w-3 h-3 sm:w-3.5 sm:h-3.5'}
                />
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`${card.rank} ${card.suit}`}
        className="focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-xl shrink-0"
      >
        {content}
      </button>
    );
  }

  return content;
}
