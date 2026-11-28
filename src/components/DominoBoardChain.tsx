import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { DominoPlacedTile, DominoTile } from '../types/game.ts';
import { Domino3DTile } from './Domino3DTile.tsx';

interface DominoBoardChainProps {
  boardChain: DominoPlacedTile[];
  leftEnd: number | null;
  rightEnd: number | null;
  selectedTile: DominoTile | null;
  isMyTurn: boolean;
  onChooseSide: (side: 'left' | 'right') => void;
  onEmptyTableClick?: () => void;
}

interface ChainRowItem {
  placedTile: DominoPlacedTile;
  chainIndex: number;
  isDouble: boolean;
  isReversed: boolean;
}

interface ChainRow {
  rowIndex: number;
  isReversed: boolean;
  items: ChainRowItem[];
}

export const DominoBoardChain: React.FC<DominoBoardChainProps> = ({
  boardChain,
  leftEnd,
  rightEnd,
  selectedTile,
  isMyTurn,
  onChooseSide,
  onEmptyTableClick,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(700);

  useEffect(() => {
    if (!containerRef.current) return;
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.clientWidth);
      }
    };
    updateWidth();

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  // Determine tiles per row based on measured table width:
  // Tile sm width is 64px (horizontal) or 32px (double/vertical), with connector margins
  const tilesPerRow = useMemo(() => {
    if (containerWidth < 380) return 4;
    if (containerWidth < 520) return 5;
    if (containerWidth < 720) return 7;
    if (containerWidth < 960) return 9;
    return 11;
  }, [containerWidth]);

  // Split boardChain into snake rows
  const rows: ChainRow[] = useMemo(() => {
    if (boardChain.length === 0) return [];
    const list: ChainRow[] = [];
    for (let i = 0; i < boardChain.length; i += tilesPerRow) {
      const rowIndex = Math.floor(i / tilesPerRow);
      const isReversed = rowIndex % 2 === 1; // odd rows snake right-to-left
      const slice = boardChain.slice(i, i + tilesPerRow);
      const items: ChainRowItem[] = slice.map((pt, idx) => ({
        placedTile: pt,
        chainIndex: i + idx,
        isDouble: pt.tile.left === pt.tile.right,
        isReversed,
      }));
      list.push({ rowIndex, isReversed, items });
    }
    return list;
  }, [boardChain, tilesPerRow]);

  const canShowDropTargets = Boolean(selectedTile && isMyTurn);

  if (boardChain.length === 0) {
    return (
      <div
        ref={containerRef}
        onClick={onEmptyTableClick}
        className="w-full h-full flex-1 flex flex-col items-center justify-center p-4 cursor-default"
      >
        {/* Clean Center Felt Marker for First Domino */}
        <div className="flex flex-col items-center justify-center gap-3">
          <div className="w-20 h-10 sm:w-24 sm:h-12 rounded-xl border-2 border-dashed border-emerald-400/35 bg-emerald-950/20 flex items-center justify-center text-emerald-400/50 shadow-inner">
            <span className="text-sm font-semibold tracking-wide">🎲</span>
          </div>
        </div>
      </div>
    );
  }

  const lastRow = rows[rows.length - 1];
  const lastRowIsReversed = lastRow?.isReversed ?? false;

  return (
    <div
      ref={containerRef}
      onClick={onEmptyTableClick}
      className="w-full flex-1 flex flex-col items-center justify-center py-3 px-1 sm:px-4 overflow-x-auto select-none"
    >
      <div className="flex flex-col items-center justify-center gap-4 sm:gap-6 min-w-max">
        {rows.map((row, rIdx) => {
          const isFirstRow = rIdx === 0;
          const isLastRow = rIdx === rows.length - 1;
          const hasNextRow = rIdx < rows.length - 1;

          return (
            <div
              key={`chain-row-${row.rowIndex}`}
              className="relative flex items-center justify-center"
            >
              {/* Row Tiles Container */}
              <div
                className={`flex items-center gap-0.5 sm:gap-1 ${
                  row.isReversed
                    ? 'flex-row-reverse justify-end'
                    : 'flex-row justify-start'
                }`}
              >
                {/* Left End Drop Target Slot (at the start of row 0) */}
                {isFirstRow && canShowDropTargets && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChooseSide('left');
                    }}
                    className="h-8 px-2.5 rounded-xl border-2 border-dashed border-amber-300 bg-amber-400/25 hover:bg-amber-400/40 text-amber-100 text-[11px] sm:text-xs font-black shadow-[0_0_12px_rgba(245,158,11,0.45)] transition-all animate-pulse cursor-pointer flex items-center gap-1 shrink-0 me-1"
                    title={`Taruh di Kiri (${leftEnd})`}
                  >
                    <span>← {leftEnd}</span>
                  </button>
                )}

                {/* Dominoes in this Row */}
                {row.items.map((item) => (
                  <div
                    key={`${item.placedTile.tile.id}-${item.chainIndex}`}
                    className="shrink-0 transition-transform hover:scale-105 duration-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Domino3DTile
                      tile={item.placedTile.tile}
                      leftVal={item.placedTile.leftVal}
                      rightVal={item.placedTile.rightVal}
                      isDoublePerpendicular={item.isDouble}
                      isReversed={item.isReversed}
                      size="sm"
                    />
                  </div>
                ))}

                {/* Right End Drop Target Slot (at the open end of last row) */}
                {isLastRow && canShowDropTargets && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChooseSide('right');
                    }}
                    className={`h-8 px-2.5 rounded-xl border-2 border-dashed border-amber-300 bg-amber-400/25 hover:bg-amber-400/40 text-amber-100 text-[11px] sm:text-xs font-black shadow-[0_0_12px_rgba(245,158,11,0.45)] transition-all animate-pulse cursor-pointer flex items-center gap-1 shrink-0 ${
                      lastRowIsReversed ? 'me-1' : 'ms-1'
                    }`}
                    title={`Taruh di Kanan (${rightEnd})`}
                  >
                    <span>
                      {lastRowIsReversed ? `← ${rightEnd}` : `${rightEnd} →`}
                    </span>
                  </button>
                )}
              </div>

              {/* Connected Brass Rail Connector to Next Row */}
              {hasNextRow && (
                <div
                  className={`absolute pointer-events-none ${
                    row.isReversed
                      ? '-left-6 sm:-left-8 top-1/2 -bottom-1/2 w-6 sm:w-8'
                      : '-right-6 sm:-right-8 top-1/2 -bottom-1/2 w-6 sm:w-8'
                  }`}
                  style={{ height: 'calc(100% + 1rem)' }}
                >
                  <svg
                    className="w-full h-full overflow-visible"
                    viewBox={row.isReversed ? '0 0 24 48' : '0 0 24 48'}
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient
                        id={`brassRail-${row.rowIndex}`}
                        x1="0%"
                        y1="0%"
                        x2="100%"
                        y2="100%"
                      >
                        <stop offset="0%" stopColor="#F59E0B" />
                        <stop offset="40%" stopColor="#FDE68A" />
                        <stop offset="70%" stopColor="#D97706" />
                        <stop offset="100%" stopColor="#92400E" />
                      </linearGradient>
                      <filter
                        id={`glow-${row.rowIndex}`}
                        x="-20%"
                        y="-20%"
                        width="140%"
                        height="140%"
                      >
                        <feDropShadow
                          dx="0"
                          dy="1"
                          stdDeviation="1"
                          floodColor="rgba(0,0,0,0.5)"
                        />
                      </filter>
                    </defs>

                    {/* Outer Shadowed Track */}
                    <path
                      d={
                        row.isReversed
                          ? 'M 24,6 C 4,6 4,42 24,42'
                          : 'M 0,6 C 20,6 20,42 0,42'
                      }
                      fill="none"
                      stroke="#062817"
                      strokeWidth="6"
                      strokeLinecap="round"
                    />

                    {/* Rich Metallic Brass / Gold Track */}
                    <path
                      d={
                        row.isReversed
                          ? 'M 24,6 C 4,6 4,42 24,42'
                          : 'M 0,6 C 20,6 20,42 0,42'
                      }
                      fill="none"
                      stroke={`url(#brassRail-${row.rowIndex})`}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      filter={`url(#glow-${row.rowIndex})`}
                    />

                    {/* Shiny Center Highlight Pin */}
                    <circle
                      cx={row.isReversed ? 6 : 18}
                      cy="24"
                      r="2"
                      fill="#FEF3C7"
                      stroke="#92400E"
                      strokeWidth="0.75"
                    />
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
