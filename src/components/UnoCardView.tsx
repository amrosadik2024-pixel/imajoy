import type { UnoCard, UnoColor } from '../types/game.ts';

interface UnoCardViewProps {
  card?: UnoCard;
  faceDown?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  playable?: boolean;
  dimmed?: boolean;
  activeColor?: UnoColor;
  onClick?: () => void;
  disabled?: boolean;
  ariaLabel?: string;
}

const SIZE_CLASSES: Record<NonNullable<UnoCardViewProps['size']>, string> = {
  xs: 'w-9 h-[52px] rounded-lg',
  sm: 'w-12 h-[70px] rounded-xl',
  md: 'w-[58px] h-[86px] sm:w-[68px] sm:h-[100px] rounded-xl',
  lg: 'w-[76px] h-[112px] sm:w-[88px] sm:h-[128px] rounded-2xl',
};

const BG_COLORS: Record<UnoCard['color'], string> = {
  red: 'bg-[#DC2626]',
  yellow: 'bg-[#FACC15]',
  green: 'bg-[#16A34A]',
  blue: 'bg-[#2563EB]',
  wild: 'bg-[#0F172A]',
};

const TEXT_COLORS: Record<UnoCard['color'], string> = {
  red: 'text-[#DC2626]',
  yellow: 'text-[#CA8A04]',
  green: 'text-[#16A34A]',
  blue: 'text-[#2563EB]',
  wild: 'text-slate-900',
};

const ACTIVE_RING_HEX: Record<UnoColor, string> = {
  red: 'ring-red-400',
  yellow: 'ring-yellow-300',
  green: 'ring-emerald-400',
  blue: 'ring-sky-400',
};

function getCornerLabel(card: UnoCard): string {
  switch (card.value) {
    case 'skip':
      return '⊘';
    case 'reverse':
      return '⇄';
    case 'draw2':
      return '+2';
    case 'wild':
      return 'W';
    case 'wild4':
      return '+4';
    default:
      return card.value;
  }
}

function CenterSymbol({ card, size }: { card: UnoCard; size: NonNullable<UnoCardViewProps['size']> }) {
  const numTextSize =
    size === 'xs'
      ? 'text-base'
      : size === 'sm'
        ? 'text-xl'
        : size === 'md'
          ? 'text-2xl sm:text-3xl'
          : 'text-3xl sm:text-4xl';

  const iconSize =
    size === 'xs'
      ? 'w-4 h-4'
      : size === 'sm'
        ? 'w-5 h-5'
        : size === 'md'
          ? 'w-7 h-7 sm:w-8 sm:h-8'
          : 'w-9 h-9 sm:w-10 sm:h-10';

  if (card.value === 'wild') {
    return (
      <div className={`${iconSize} rounded-full overflow-hidden border-2 border-white shadow-sm grid grid-cols-2 grid-rows-2 -rotate-12`}>
        <span className="bg-[#DC2626]" />
        <span className="bg-[#2563EB]" />
        <span className="bg-[#FACC15]" />
        <span className="bg-[#16A34A]" />
      </div>
    );
  }

  if (card.value === 'wild4') {
    const miniCard =
      size === 'xs'
        ? 'w-2 h-3'
        : size === 'sm'
          ? 'w-2.5 h-3.5'
          : size === 'md'
            ? 'w-3 h-4 sm:w-3.5 sm:h-5'
            : 'w-4 h-6';
    return (
      <div className="relative flex items-center justify-center">
        <div className="grid grid-cols-2 gap-0.5 -rotate-12">
          <span className={`${miniCard} rounded-[2px] bg-[#DC2626] border border-white shadow-xs`} />
          <span className={`${miniCard} rounded-[2px] bg-[#2563EB] border border-white shadow-xs translate-y-0.5`} />
          <span className={`${miniCard} rounded-[2px] bg-[#FACC15] border border-white shadow-xs -translate-y-0.5`} />
          <span className={`${miniCard} rounded-[2px] bg-[#16A34A] border border-white shadow-xs`} />
        </div>
      </div>
    );
  }

  if (card.value === 'skip') {
    return (
      <svg viewBox="0 0 24 24" className={`${iconSize} ${TEXT_COLORS[card.color]} drop-shadow-xs`} fill="none" stroke="currentColor" strokeWidth="2.8">
        <circle cx="12" cy="12" r="8.5" />
        <line x1="6.5" y1="6.5" x2="17.5" y2="17.5" />
      </svg>
    );
  }

  if (card.value === 'reverse') {
    return (
      <svg viewBox="0 0 24 24" className={`${iconSize} ${TEXT_COLORS[card.color]} drop-shadow-xs`} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 4l3 3-3 3" />
        <path d="M4 7h16" />
        <path d="M7 20l-3-3 3-3" />
        <path d="M20 17H4" />
      </svg>
    );
  }

  if (card.value === 'draw2') {
    return (
      <div className="flex flex-col items-center justify-center leading-none">
        <span className={`font-display font-black tracking-tight ${numTextSize} ${TEXT_COLORS[card.color]}`}>
          +2
        </span>
      </div>
    );
  }

  const needsUnderline = card.value === '6' || card.value === '9';

  return (
    <span
      className={`font-display font-black leading-none select-none ${numTextSize} ${TEXT_COLORS[card.color]} ${
        needsUnderline ? 'underline decoration-2 underline-offset-2' : ''
      }`}
    >
      {card.value}
    </span>
  );
}

export function UnoCardView({
  card,
  faceDown = false,
  size = 'md',
  playable = false,
  dimmed = false,
  activeColor,
  onClick,
  disabled = false,
  ariaLabel,
}: UnoCardViewProps) {
  const sizeCls = SIZE_CLASSES[size];

  if (faceDown || !card) {
    const inner = (
      <div
        className={`${sizeCls} bg-white p-[2.5px] shadow-md border border-slate-300 select-none flex`}
      >
        <div className="w-full h-full rounded-[inherit] bg-[#0F172A] flex items-center justify-center overflow-hidden relative">
          <div className="w-[82%] h-[62%] rounded-full bg-[#DC2626] -rotate-24 flex items-center justify-center shadow-inner border border-red-400/30">
            <span
              className={`font-display font-black italic tracking-tight text-amber-300 drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] ${
                size === 'xs'
                  ? 'text-[8px]'
                  : size === 'sm'
                    ? 'text-[10px]'
                    : size === 'md'
                      ? 'text-xs sm:text-sm'
                      : 'text-base sm:text-lg'
              }`}
            >
              UNO
            </span>
          </div>
        </div>
      </div>
    );

    if (onClick) {
      return (
        <button
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={ariaLabel}
          className={`transition-transform ${
            disabled
              ? 'opacity-70 cursor-default'
              : 'cursor-pointer hover:-translate-y-1 active:scale-95'
          }`}
        >
          {inner}
        </button>
      );
    }
    return inner;
  }

  const corner = getCornerLabel(card);
  const cornerText =
    size === 'xs'
      ? 'text-[8px]'
      : size === 'sm'
        ? 'text-[10px]'
        : size === 'md'
          ? 'text-[11px] sm:text-xs'
          : 'text-xs sm:text-sm';
  const cornerColor = card.color === 'yellow' ? 'text-slate-900' : 'text-white';
  const needsUnderline = card.value === '6' || card.value === '9';

  const cardSurface = (
    <div
      className={`${sizeCls} bg-white p-[3px] shadow-md border border-slate-300 select-none flex relative transition-all ${
        playable
          ? 'ring-2 ring-amber-300 shadow-lg'
          : activeColor
            ? `ring-3 ${ACTIVE_RING_HEX[activeColor]}`
            : ''
      } ${dimmed ? 'opacity-50 saturate-75' : ''}`}
    >
      <div
        className={`w-full h-full rounded-[inherit] ${BG_COLORS[card.color]} relative overflow-hidden flex items-center justify-center`}
      >
        {/* Top-left corner index */}
        <span
          className={`absolute top-1 start-1.5 font-display font-black leading-none ${cornerText} ${cornerColor} ${
            needsUnderline ? 'underline decoration-1 underline-offset-1' : ''
          }`}
        >
          {corner}
        </span>

        {/* Center UNO tilted white oval */}
        <div className="w-[74%] h-[62%] rounded-[999px] bg-white/95 -rotate-14 flex items-center justify-center shadow-inner">
          <div className="rotate-14 flex items-center justify-center">
            <CenterSymbol card={card} size={size} />
          </div>
        </div>

        {/* Bottom-right corner index */}
        <span
          className={`absolute bottom-1 end-1.5 font-display font-black leading-none rotate-180 ${cornerText} ${cornerColor} ${
            needsUnderline ? 'underline decoration-1 underline-offset-1' : ''
          }`}
        >
          {corner}
        </span>
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={ariaLabel || `${card.color} ${card.value}`}
        className={`transition-transform ${
          playable && !disabled
            ? 'cursor-pointer -translate-y-1.5 hover:-translate-y-2.5 active:scale-95'
            : disabled
              ? 'cursor-default'
              : 'cursor-pointer active:scale-95'
        }`}
      >
        {cardSurface}
      </button>
    );
  }

  return cardSurface;
}
