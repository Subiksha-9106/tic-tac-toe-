import {MiniBoard} from './MiniBoard';

interface HomeScreenProps {
  hasActiveMatch: boolean;
  totalRoundsSaved: number;
  onPlayGame: () => void;
  onOpenModes: () => void;
  onOpenHistory: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export function HomeScreen({
  hasActiveMatch,
  totalRoundsSaved,
  onPlayGame,
  onOpenModes,
  onOpenHistory,
  onOpenStats,
  onOpenSettings,
}: HomeScreenProps) {
  return (
    <section className="flex flex-col items-center justify-center py-8 sm:py-14 text-center">
      <div className="mb-6">
        <MiniBoard
          board={['X', '', 'O', '', 'X', '', 'O', '', 'X']}
          winningLine={[0, 4, 8]}
          size="sm"
        />
      </div>

      <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-[#F8FAFC] leading-none">
        TIC TAC TOE
      </h1>
      <p className="mt-3 text-sm sm:text-base text-[#22D3EE]">
        Player vs Computer <span aria-hidden="true">·</span> Two-Player Mode{' '}
        <span aria-hidden="true">·</span> Match History
      </p>

      <div className="mt-9 w-full max-w-md space-y-3">
        <button
          type="button"
          onClick={onPlayGame}
          className="w-full py-3.5 px-6 text-base font-bold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] rounded-xl transition-colors active:scale-[0.99] whitespace-nowrap cursor-pointer"
        >
          {hasActiveMatch ? 'Resume Match' : 'Play Game'}
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onOpenModes}
            className="py-3 px-4 text-sm font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] rounded-xl transition-colors active:scale-[0.99] whitespace-nowrap cursor-pointer"
          >
            Game Modes
          </button>
          <button
            type="button"
            onClick={onOpenHistory}
            className="py-3 px-4 text-sm font-semibold text-[#F8FAFC] bg-[#141C35] hover:bg-[#1B2647] border border-[#28355C] rounded-xl transition-colors active:scale-[0.99] whitespace-nowrap cursor-pointer"
          >
            Game History
          </button>
          <button
            type="button"
            onClick={onOpenStats}
            className="py-3 px-4 text-sm font-semibold text-[#F8FAFC] bg-[#141C35] hover:bg-[#1B2647] border border-[#28355C] rounded-xl transition-colors active:scale-[0.99] whitespace-nowrap cursor-pointer"
          >
            Statistics
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="py-3 px-4 text-sm font-semibold text-[#F8FAFC] bg-[#141C35] hover:bg-[#1B2647] border border-[#28355C] rounded-xl transition-colors active:scale-[0.99] whitespace-nowrap cursor-pointer"
          >
            Settings
          </button>
        </div>
      </div>

      <p className="mt-8 text-xs text-[#64748B] tabular-nums">
        {totalRoundsSaved > 0
          ? `${totalRoundsSaved} completed ${totalRoundsSaved === 1 ? 'round' : 'rounds'} saved locally`
          : 'Choose Play Game to challenge the Computer or pick Game Modes'}
      </p>
    </section>
  );
}
