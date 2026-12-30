import {useState} from 'react';
import {ArrowLeft, Trash2} from 'lucide-react';
import {
  MODE_LABELS,
  RoundRecord,
  deserializeBoard,
  formatDuration,
} from '../utils/gameLogic';
import {MiniBoard} from './MiniBoard';
import {ConfirmModal} from './ConfirmModal';

interface RoundDetailsScreenProps {
  record: RoundRecord;
  onBack: () => void;
  onDelete: (roundId: number) => void;
}

export function RoundDetailsScreen({record, onBack, onDelete}: RoundDetailsScreenProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const fields = [
    ['Round ID', `#${record.roundId}`],
    ['Match ID', `#${record.matchId}`],
    ['Round Number', `Round ${record.roundNumber}`],
    ['Game Mode', MODE_LABELS[record.gameMode]],
    ['Difficulty Level', record.difficulty ?? 'Not applicable (PvP)'],
    ['Player X Name', record.playerXName],
    ['Player O / Computer', record.playerOName],
    ['Who Played First', record.firstPlayer],
    ['Winner', record.winner === 'Draw' ? 'Draw' : `${record.winnerName} (${record.winner})`],
    ['Result', record.result],
    ['Total Moves Played', String(record.movesCount)],
    ['Started At', record.startedAt],
    ['Completed At', record.completedAt],
    ['Game Duration', `${formatDuration(record.durationSeconds)} (${record.durationSeconds.toFixed(2)}s)`],
  ];

  return (
    <section className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold text-[#F8FAFC] tracking-tight tabular-nums">
          Round Details · #{record.roundId}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 rounded-2xl bg-[#141C35] border border-[#28355C] p-6">
          <dl className="divide-y divide-[#28355C]/60">
            {fields.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between gap-6 py-2.5 text-sm">
                <dt className="text-[#94A3B8]">{label}</dt>
                <dd
                  className={`font-semibold text-right tabular-nums ${
                    label === 'Winner' && record.winner !== 'Draw'
                      ? 'text-[#34D399]'
                      : 'text-[#F8FAFC]'
                  }`}
                >
                  {value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:col-span-5 rounded-2xl bg-[#141C35] border border-[#28355C] p-6 flex flex-col items-center">
          <h2 className="font-display text-lg font-bold text-[#22D3EE] mb-5">
            Final Board Arrangement
          </h2>
          <MiniBoard
            board={deserializeBoard(record.boardState)}
            winningLine={record.winningLine}
            size="lg"
          />
          <p className="mt-4 text-xs text-[#94A3B8]">
            {record.winningLine ? 'Winning combination highlighted in green.' : 'Draw — no winning line.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to History</span>
        </button>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FCA5A5] bg-[#141C35] hover:bg-[#3B1522] border border-[#EF4444]/60 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete Record</span>
        </button>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Delete Record"
        message={`Permanently delete Round #${record.roundId} from game history?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onDelete(record.roundId);
        }}
      />
    </section>
  );
}
