import {CellValue, WinningLine} from '../utils/gameLogic';

interface MiniBoardProps {
  board: readonly CellValue[];
  winningLine?: WinningLine | null;
  size?: 'sm' | 'md' | 'lg';
}

export function MiniBoard({board, winningLine = null, size = 'md'}: MiniBoardProps) {
  const containerClass =
    size === 'sm' ? 'w-28 h-28 gap-1.5' : size === 'lg' ? 'w-64 h-64 gap-2.5' : 'w-48 h-48 gap-2';
  const glyphClass =
    size === 'sm' ? 'text-2xl' : size === 'lg' ? 'text-5xl' : 'text-4xl';

  return (
    <div className={`grid grid-cols-3 ${containerClass}`} aria-label="Board arrangement">
      {board.map((cell, idx) => {
        const isWin = winningLine?.includes(idx) ?? false;
        const style = isWin
          ? 'bg-[#064E3B] border-[#10B981] text-[#34D399]'
          : cell === 'X'
            ? 'bg-[#121A32] border-[#28355C] text-[#22D3EE]'
            : cell === 'O'
              ? 'bg-[#121A32] border-[#28355C] text-[#C084FC]'
              : 'bg-[#121A32] border-[#1E2947] text-transparent';

        return (
          <div
            key={idx}
            className={`flex items-center justify-center rounded-lg border-2 font-display font-bold leading-none ${style} ${glyphClass}`}
          >
            {cell || ''}
          </div>
        );
      })}
    </div>
  );
}
