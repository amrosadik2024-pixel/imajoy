import type { UnoCard, UnoColor, UnoScoreBreakdown, UnoValue } from '../types/game.ts';

export const UNO_COLORS: UnoColor[] = ['red', 'yellow', 'green', 'blue'];

export function createShuffledUnoDeck(): UnoCard[] {
  const deck: UnoCard[] = [];
  let seq = 0;

  for (const color of UNO_COLORS) {
    deck.push({ id: `u-${seq++}`, color, value: '0' });
    const doubledValues: UnoValue[] = [
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      'skip',
      'reverse',
      'draw2',
    ];
    for (const value of doubledValues) {
      deck.push({ id: `u-${seq++}`, color, value });
      deck.push({ id: `u-${seq++}`, color, value });
    }
  }

  for (let i = 0; i < 4; i++) {
    deck.push({ id: `u-${seq++}`, color: 'wild', value: 'wild' });
    deck.push({ id: `u-${seq++}`, color: 'wild', value: 'wild4' });
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }

  return deck;
}

export function isUnoCardPlayable(
  card: UnoCard,
  discardTop: UnoCard,
  activeColor: UnoColor,
): boolean {
  if (card.color === 'wild') return true;
  if (card.color === activeColor) return true;
  if (card.value === discardTop.value) return true;
  return false;
}

export function hasMatchingUnoColor(
  hand: UnoCard[],
  activeColor: UnoColor,
  excludeCardId?: string,
): boolean {
  return hand.some(
    (c) => c.id !== excludeCardId && c.color === activeColor,
  );
}

export function getUnoCardPoints(card: UnoCard): number {
  if (card.value === 'wild' || card.value === 'wild4') return 50;
  if (card.value === 'skip' || card.value === 'reverse' || card.value === 'draw2') {
    return 20;
  }
  return Number(card.value) || 0;
}

export function calculateUnoScoreBreakdown(
  winnerId: string,
  winnerName: string,
  loserHand: UnoCard[],
): UnoScoreBreakdown {
  let numberPoints = 0;
  let actionPoints = 0;
  let wildPoints = 0;

  for (const c of loserHand) {
    if (c.value === 'wild' || c.value === 'wild4') {
      wildPoints += 50;
    } else if (c.value === 'skip' || c.value === 'reverse' || c.value === 'draw2') {
      actionPoints += 20;
    } else {
      numberPoints += Number(c.value) || 0;
    }
  }

  return {
    winnerId,
    winnerName,
    loserRemainingCount: loserHand.length,
    numberPoints,
    actionPoints,
    wildPoints,
    totalPoints: numberPoints + actionPoints + wildPoints,
    loserCards: loserHand,
  };
}

export function chooseBestUnoColor(hand: UnoCard[]): UnoColor {
  const counts: Record<UnoColor, number> = {
    red: 0,
    yellow: 0,
    green: 0,
    blue: 0,
  };
  for (const c of hand) {
    if (c.color !== 'wild') {
      counts[c.color] += 1;
    }
  }
  let best: UnoColor = 'red';
  let bestCount = -1;
  for (const color of UNO_COLORS) {
    if (counts[color] > bestCount) {
      bestCount = counts[color];
      best = color;
    }
  }
  return best;
}

export function chooseBotUnoCard(
  hand: UnoCard[],
  discardTop: UnoCard,
  activeColor: UnoColor,
): { card: UnoCard; chosenColor?: UnoColor } | null {
  const playable = hand.filter((c) => isUnoCardPlayable(c, discardTop, activeColor));
  if (playable.length === 0) return null;

  const hasColorMatch = hasMatchingUnoColor(hand, activeColor);
  // Prefer legal plays first (keep WD4 legal unless desperate or rare bluff)
  const nonWd4 = playable.filter((c) => c.value !== 'wild4');
  const pool =
    nonWd4.length > 0
      ? nonWd4
      : playable;

  // Prefer action cards that give another turn in 2-player (skip / reverse / draw2), then highest point cards
  const scored = pool.map((c) => {
    let priority = getUnoCardPoints(c);
    if (c.value === 'skip' || c.value === 'reverse' || c.value === 'draw2') {
      priority += 35;
    } else if (c.value === 'wild') {
      priority -= 15; // save wild when color/number match exists
    } else if (c.value === 'wild4' && hasColorMatch) {
      priority -= 40;
    }
    return { card: c, priority };
  });

  scored.sort((a, b) => b.priority - a.priority);
  const chosen = scored[0].card;
  const remaining = hand.filter((c) => c.id !== chosen.id);
  return {
    card: chosen,
    chosenColor: chosen.color === 'wild' ? chooseBestUnoColor(remaining) : undefined,
  };
}
