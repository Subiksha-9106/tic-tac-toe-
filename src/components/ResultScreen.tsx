import {ActiveMatch, MODE_LABELS, formatDuration} from '../utils/gameLogic';
import {MiniBoard} from './MiniBoard';

interface ResultScreenProps {
  match: ActiveMatch;
  onNextRound: () => void;
  onViewDetails: (roundId: number) => void;
  onOpenHistory: () => void;
  onHome: () => void;
}

export function ResultScreen({
  match,
  onNextRound,
  onViewDetails,
  onOpenHistory,
  onHome,
}: ResultScreenProps) {
  const isDraw = match.status === 'draw';
  const isLoss = match.resultLabel === 'Loss';

  const borderColor = isDraw
    ? 'border-[#3D5087]'
    : isLoss
      ? 'border-[#EF4444]'
      : 'border-[#10B981]';

  const headline = isDraw ? "It's a Draw!" : `${match.winnerName} Wins!`;
  const headlineColor = isDraw
    ? 'text-[#F8FAFC]'
    : isLoss
      ? 'text-[#C084FC]'
      : 'text-[#34D399]';

  return (
    <section className="flex items-center justify-center py-6 sm:py-10">
      <div className={`w-full max-w-2xl rounded-2xl bg-[#141C35] border-2 ${borderColor} p-7 sm:p-9`}>
        <div className="text-center mb-7">
          <h1 className={`font-display text-3xl sm:text-4xl font-extrabold ${headlineColor}`}>
            {headline}
          </h1>
          <p className="mt-2 text-sm text-[#94A3B8] tabular-nums">
            Round {match.roundNumber} <span aria-hidden="true">·</span> {match.movesCount} moves{' '}
            <span aria-hidden="true">·</span> {formatDuration(match.roundDuration)}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-8 mb-8">
          <MiniBoard board={match.board} winningLine={match.winningLine} size="md" />

          <dl className="w-full sm:w-auto space-y-2.5 text-sm min-w-[210px]">
            {[
              ['Round ID', match.lastSavedRoundId ? `#${match.lastSavedRoundId}` : 'Saved'],
              ['Game Mode', MODE_LABELS[match.gameMode]],
              ['Difficulty', match.difficulty ?? 'Not applicable'],
              ['Result', match.resultLabel],
              ['Match Score', `${match.scores.xWins} — ${match.scores.oWins}`],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-6 border-b border-[#28355C]/60 pb-2">
                <dt className="text-[#94A3B8]">{label}</dt>
                <dd className="font-semibold text-[#F8FAFC] tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onNextRound}
            className="px-5 py-2.5 text-sm font-bold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            Next Round
          </button>
          {match.lastSavedRoundId !== null && (
            <button
              type="button"
              onClick={() => onViewDetails(match.lastSavedRoundId!)}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              Round Details
            </button>
          )}
          <button
            type="button"
            onClick={onOpenHistory}
            className="px-5 py-2.5 text-sm font-semibold text-[#F8FAFC] bg-[#1B2647] hover:bg-[#25335E] border border-[#28355C] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            Game History
          </button>
          <button
            type="button"
            onClick={onHome}
            className="px-5 py-2.5 text-sm font-semibold text-[#CBD5E1] bg-[#1B2647] hover:bg-[#25335E] border border-[#28355C] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            Home
          </button>
        </div>
      </div>
    </section>
  );
}
