import type {
  CardRank,
  CardScoreBreakdown,
  CardSuit,
  CardTableGroup,
  PlayingCard,
} from '../types/game.ts';

export const SUITS: CardSuit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
export const RANKS: CardRank[] = [
  'A',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
];

export function createShuffledDeck(): PlayingCard[] {
  const deck: PlayingCard[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${rank}-${suit}`,
        suit,
        rank,
      });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function cardNumericValue(rank: CardRank): number {
  if (rank === 'A') return 1;
  if (rank === 'J') return 11;
  if (rank === 'Q') return 12;
  if (rank === 'K') return 13;
  return Number(rank);
}

export function isFaceCard(rank: CardRank): boolean {
  return rank === 'J' || rank === 'Q' || rank === 'K';
}

function canPartitionIntoTargetSums(values: number[], target: number): boolean {
  if (values.length === 0) return true;
  const totalSum = values.reduce((acc, v) => acc + v, 0);
  if (totalSum % target !== 0) return false;
  if (values.some((v) => v > target || v <= 0)) return false;

  const sorted = [...values].sort((a, b) => b - a);
  const used = new Array<boolean>(sorted.length).fill(false);
  const groupCount = totalSum / target;

  function backtrack(groupIndex: number, currentSum: number, startIdx: number): boolean {
    if (groupIndex === groupCount) return true;
    if (currentSum === target) {
      return backtrack(groupIndex + 1, 0, 0);
    }

    let prevTried = -1;
    for (let i = startIdx; i < sorted.length; i++) {
      if (used[i]) continue;
      if (sorted[i] === prevTried) continue;
      if (currentSum + sorted[i] > target) continue;

      used[i] = true;
      if (backtrack(groupIndex, currentSum + sorted[i], i + 1)) {
        return true;
      }
      used[i] = false;
      prevTried = sorted[i];

      // Pruning: if starting a fresh group with the largest unused card fails, no arrangement works
      if (currentSum === 0) return false;
    }
    return false;
  }

  return backtrack(0, 0, 0);
}

/**
 * Official Cassino capture check:
 * - Build groups match only if their buildValue equals playedCard's numeric value.
 * - Loose cards matching playedCard.rank can be taken individually.
 * - For non-face cards (A..10), remaining loose non-face cards must partition into subsets summing to playedCard's value.
 * - Face cards (J, Q, K) can only capture matching rank loose cards.
 */
export function canCaptureGroups(
  playedCard: PlayingCard,
  selectedGroups: CardTableGroup[],
): boolean {
  if (selectedGroups.length === 0) return false;

  const target = cardNumericValue(playedCard.rank);
  const face = isFaceCard(playedCard.rank);
  const looseToSum: number[] = [];

  for (const grp of selectedGroups) {
    if (grp.buildValue !== null) {
      if (face || grp.buildValue !== target) return false;
    } else {
      const looseCard = grp.cards[0];
      if (!looseCard) return false;
      if (looseCard.rank === playedCard.rank) {
        continue;
      }
      if (face || isFaceCard(looseCard.rank)) {
        return false;
      }
      looseToSum.push(cardNumericValue(looseCard.rank));
    }
  }

  return canPartitionIntoTargetSums(looseToSum, target);
}

/**
 * Official Cassino build check:
 * - Cannot build using face cards (J, Q, K).
 * - Selected table items + playedCard must combine into a single build value B (2 <= B <= 10).
 * - You must hold another card in hand (excluding playedCard) whose numeric value equals B,
 *   and have more capturing cards of value B than your existing uncaptured builds of value B.
 */
export function computeBuildTarget(
  playedCard: PlayingCard,
  selectedGroups: CardTableGroup[],
  playerHand: PlayingCard[],
  tableGroups: CardTableGroup[],
  playerId: string,
): number | null {
  if (selectedGroups.length === 0) return null;
  if (isFaceCard(playedCard.rank)) return null;

  const playedVal = cardNumericValue(playedCard.rank);
  let totalBuildVal = playedVal;

  for (const grp of selectedGroups) {
    if (grp.buildValue !== null) {
      // Only allow extending a single build upward if combined sum stays <= 10
      totalBuildVal += grp.buildValue;
    } else {
      const c = grp.cards[0];
      if (!c || isFaceCard(c.rank)) return null;
      totalBuildVal += cardNumericValue(c.rank);
    }
  }

  if (totalBuildVal < 2 || totalBuildVal > 10) return null;

  // Check if player holds another card in hand with value === totalBuildVal
  const remainingMatchingCards = playerHand.filter(
    (c) => c.id !== playedCard.id && cardNumericValue(c.rank) === totalBuildVal,
  ).length;

  const existingOwnedBuildsOfTarget = tableGroups.filter(
    (g) =>
      g.buildValue === totalBuildVal &&
      g.ownerId === playerId &&
      !selectedGroups.some((sg) => sg.id === g.id),
  ).length;

  if (remainingMatchingCards <= existingOwnedBuildsOfTarget) {
    return null;
  }

  return totalBuildVal;
}

export function canPlayerTrail(
  playerId: string,
  tableGroups: CardTableGroup[],
): boolean {
  return !tableGroups.some((g) => g.buildValue !== null && g.ownerId === playerId);
}

export function getCardPointWorth(card: PlayingCard): number {
  let pts = 0.05; // tiny baseline for total-card count advantage
  if (card.suit === 'diamonds' && card.rank === '10') pts += 2.4;
  else if (card.suit === 'spades' && card.rank === '2') pts += 1.4;
  else if (card.rank === 'A') pts += 1.25;
  if (card.suit === 'spades') pts += 0.35;
  return pts;
}

export function findBestCaptureSuggestion(
  playedCard: PlayingCard,
  tableGroups: CardTableGroup[],
): string[] {
  const allMatches = findAllCaptureOptions(playedCard, tableGroups);
  if (allMatches.length === 0) return [];
  return allMatches[0].groupIds;
}

interface CaptureOption {
  groupIds: string[];
  score: number;
}

function findAllCaptureOptions(
  playedCard: PlayingCard,
  tableGroups: CardTableGroup[],
): CaptureOption[] {
  const target = cardNumericValue(playedCard.rank);
  const face = isFaceCard(playedCard.rank);

  // Direct matching groups (rank match or matching buildValue)
  const directGroups: CardTableGroup[] = [];
  const combinableLoose: CardTableGroup[] = [];

  for (const g of tableGroups) {
    if (g.buildValue !== null) {
      if (!face && g.buildValue === target) {
        directGroups.push(g);
      }
    } else {
      const c = g.cards[0];
      if (!c) continue;
      if (c.rank === playedCard.rank) {
        directGroups.push(g);
      } else if (!face && !isFaceCard(c.rank) && cardNumericValue(c.rank) < target) {
        combinableLoose.push(g);
      }
    }
  }

  // Find disjoint subsets of combinableLoose that sum to target
  const sumCombos: CardTableGroup[][] = [];
  if (!face && combinableLoose.length > 0) {
    const n = combinableLoose.length;
    const vals = combinableLoose.map((g) => cardNumericValue(g.cards[0].rank));

    // Find all subsets summing to target
    const validSubsets: number[] = [];
    for (let mask = 1; mask < 1 << n; mask++) {
      let s = 0;
      for (let i = 0; i < n; i++) {
        if (mask & (1 << i)) s += vals[i];
      }
      if (s === target) validSubsets.push(mask);
    }

    // Greedily / recursively combine non-overlapping validSubsets to maximize captured value
    let bestComboMask = 0;
    let bestComboScore = 0;
    const explore = (idx: number, usedMask: number) => {
      if (usedMask !== 0) {
        let sc = 0;
        for (let i = 0; i < n; i++) {
          if (usedMask & (1 << i)) {
            sc += getCardPointWorth(combinableLoose[i].cards[0]);
          }
        }
        if (sc > bestComboScore) {
          bestComboScore = sc;
          bestComboMask = usedMask;
        }
      }
      for (let j = idx; j < validSubsets.length; j++) {
        const sub = validSubsets[j];
        if ((usedMask & sub) === 0) {
          explore(j + 1, usedMask | sub);
        }
      }
    };
    explore(0, 0);

    if (bestComboMask !== 0) {
      const picked: CardTableGroup[] = [];
      for (let i = 0; i < n; i++) {
        if (bestComboMask & (1 << i)) picked.push(combinableLoose[i]);
      }
      sumCombos.push(picked);
    }
  }

  const combinedGroups: CardTableGroup[] = [
    ...directGroups,
    ...(sumCombos[0] || []),
  ];

  if (combinedGroups.length === 0) return [];

  let totalScore = getCardPointWorth(playedCard);
  for (const g of combinedGroups) {
    for (const c of g.cards) {
      totalScore += getCardPointWorth(c);
    }
  }
  if (combinedGroups.length === tableGroups.length) {
    totalScore += 1.1; // Sweep bonus
  }

  return [
    {
      groupIds: combinedGroups.map((g) => g.id),
      score: totalScore,
    },
  ];
}

export interface BotCardMove {
  action: 'capture' | 'build' | 'trail';
  cardId: string;
  targetGroupIds: string[];
}

export function chooseBotCardMove(
  botId: string,
  hand: PlayingCard[],
  tableGroups: CardTableGroup[],
): BotCardMove | null {
  if (hand.length === 0) return null;

  // 1. Evaluate all captures
  let bestCapture: { cardId: string; targetGroupIds: string[]; score: number } | null =
    null;

  for (const card of hand) {
    const opts = findAllCaptureOptions(card, tableGroups);
    for (const opt of opts) {
      if (!bestCapture || opt.score > bestCapture.score) {
        bestCapture = {
          cardId: card.id,
          targetGroupIds: opt.groupIds,
          score: opt.score,
        };
      }
    }
  }

  if (bestCapture) {
    return {
      action: 'capture',
      cardId: bestCapture.cardId,
      targetGroupIds: bestCapture.targetGroupIds,
    };
  }

  // 2. Evaluate safe builds (1 loose card + played card)
  for (const card of hand) {
    if (isFaceCard(card.rank)) continue;
    for (const grp of tableGroups) {
      if (grp.buildValue !== null) continue;
      const bVal = computeBuildTarget(card, [grp], hand, tableGroups, botId);
      if (bVal !== null) {
        return {
          action: 'build',
          cardId: card.id,
          targetGroupIds: [grp.id],
        };
      }
    }
  }

  // 3. Trail safest low-value card (avoid giving away 10D, 2S, Aces, Spades)
  const canTrailNow = canPlayerTrail(botId, tableGroups);
  if (canTrailNow) {
    const sortedForTrail = [...hand].sort(
      (a, b) => getCardPointWorth(a) - getCardPointWorth(b),
    );
    return {
      action: 'trail',
      cardId: sortedForTrail[0].id,
      targetGroupIds: [],
    };
  }

  // Fallback (should not happen due to build constraints)
  return {
    action: 'trail',
    cardId: hand[0].id,
    targetGroupIds: [],
  };
}

export interface CassinoScoreEntryInput {
  id: string;
  captured: PlayingCard[];
  sweeps: number;
}

export function calculateCassinoBreakdown(
  entries: CassinoScoreEntryInput[],
): Record<string, CardScoreBreakdown> {
  const countStats = (cards: PlayingCard[], sweeps: number) => {
    const totalCards = cards.length;
    const spadesCount = cards.filter((c) => c.suit === 'spades').length;
    const acesCount = cards.filter((c) => c.rank === 'A').length;
    const hasBigCassino = cards.some(
      (c) => c.suit === 'diamonds' && c.rank === '10',
    );
    const hasLittleCassino = cards.some(
      (c) => c.suit === 'spades' && c.rank === '2',
    );
    return {
      totalCards,
      spadesCount,
      acesCount,
      hasBigCassino,
      hasLittleCassino,
      sweeps,
    };
  };

  const computed = entries.map((e) => ({
    id: e.id,
    stats: countStats(e.captured, e.sweeps),
  }));

  const maxCards = Math.max(0, ...computed.map((x) => x.stats.totalCards));
  const maxCardsWinners = computed.filter((x) => x.stats.totalCards === maxCards).length;

  const maxSpades = Math.max(0, ...computed.map((x) => x.stats.spadesCount));
  const maxSpadesWinners = computed.filter((x) => x.stats.spadesCount === maxSpades).length;

  const result: Record<string, CardScoreBreakdown> = {};
  for (const item of computed) {
    const s = item.stats;
    const mostCardsPts = maxCards > 0 && maxCardsWinners === 1 && s.totalCards === maxCards ? 3 : 0;
    const mostSpadesPts = maxSpades > 0 && maxSpadesWinners === 1 && s.spadesCount === maxSpades ? 1 : 0;
    const bigCassinoPts = s.hasBigCassino ? 2 : 0;
    const littleCassinoPts = s.hasLittleCassino ? 1 : 0;
    const acesPts = s.acesCount;
    const sweepsPts = s.sweeps;
    result[item.id] = {
      ...s,
      mostCardsPts,
      mostSpadesPts,
      bigCassinoPts,
      littleCassinoPts,
      acesPts,
      sweepsPts,
      totalPoints:
        mostCardsPts +
        mostSpadesPts +
        bigCassinoPts +
        littleCassinoPts +
        acesPts +
        sweepsPts,
    };
  }

  return result;
}
