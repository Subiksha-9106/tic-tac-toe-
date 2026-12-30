import {useMemo, useState} from 'react';
import {Trash2, Eye} from 'lucide-react';
import {RoundRecord, formatDuration} from '../utils/gameLogic';
import {ConfirmModal} from './ConfirmModal';

interface HistoryScreenProps {
  records: RoundRecord[];
  onViewDetails: (roundId: number) => void;
  onDeleteRound: (roundId: number) => void;
  onClearAll: () => void;
}

export function HistoryScreen({
  records,
  onViewDetails,
  onDeleteRound,
  onClearAll,
}: HistoryScreenProps) {
  const [modeFilter, setModeFilter] = useState<'All' | 'PvC' | 'PvP'>('All');
  const [resultFilter, setResultFilter] = useState<'All' | 'Wins' | 'Losses' | 'Draws' | 'X Wins' | 'O Wins'>('All');
  const [sortOrder, setSortOrder] = useState<'Newest' | 'Oldest'>('Newest');
  const [search, setSearch] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = records.filter((r) => {
      if (modeFilter !== 'All' && r.gameMode !== modeFilter) return false;
      if (resultFilter === 'Wins' && !['Win', 'X Win', 'O Win'].includes(r.result)) return false;
      if (resultFilter === 'Losses' && r.result !== 'Loss') return false;
      if (resultFilter === 'Draws' && r.winner !== 'Draw') return false;
      if (resultFilter === 'X Wins' && r.winner !== 'X') return false;
      if (resultFilter === 'O Wins' && r.winner !== 'O') return false;
      if (q) {
        const hay = `${r.roundId} ${r.playerXName} ${r.playerOName} ${r.winnerName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) =>
      sortOrder === 'Oldest' ? a.roundId - b.roundId : b.roundId - a.roundId,
    );
  }, [records, modeFilter, resultFilter, search, sortOrder]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Game History
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8] tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'record' : 'records'} shown
          </p>
        </div>

        <button
          type="button"
          disabled={records.length === 0}
          onClick={() => setConfirmClearOpen(true)}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
            records.length === 0
              ? 'bg-[#141C35] border-[#28355C] text-[#64748B] cursor-not-allowed'
              : 'bg-[#141C35] border-[#EF4444]/60 text-[#FCA5A5] hover:bg-[#3B1522] cursor-pointer'
          }`}
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear All History</span>
        </button>
      </div>

      {/* Filters */}
      <div className="rounded-xl bg-[#141C35] border border-[#28355C] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <select
          aria-label="Filter by game mode"
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value as 'All' | 'PvC' | 'PvP')}
          className="px-3 py-2 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
        >
          <option value="All">All Modes</option>
          <option value="PvC">Player vs Computer</option>
          <option value="PvP">Player vs Player</option>
        </select>

        <select
          aria-label="Filter by result"
          value={resultFilter}
          onChange={(e) =>
            setResultFilter(e.target.value as 'All' | 'Wins' | 'Losses' | 'Draws' | 'X Wins' | 'O Wins')
          }
          className="px-3 py-2 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
        >
          <option value="All">All Results</option>
          <option value="Wins">Wins</option>
          <option value="Losses">Losses</option>
          <option value="Draws">Draws</option>
          <option value="X Wins">X Wins</option>
          <option value="O Wins">O Wins</option>
        </select>

        <select
          aria-label="Sort by date"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'Newest' | 'Oldest')}
          className="px-3 py-2 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
        >
          <option value="Newest">Newest First</option>
          <option value="Oldest">Oldest First</option>
        </select>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search player name..."
          className="px-3 py-2 text-sm text-[#F8FAFC] placeholder-[#64748B] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
        />
      </div>

      {/* Table */}
      <div className="rounded-xl bg-[#141C35] border border-[#28355C] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#1B2647] text-xs font-semibold text-[#22D3EE]">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Round ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Date</th>
                <th className="px-4 py-3 whitespace-nowrap">Game Mode</th>
                <th className="px-4 py-3 whitespace-nowrap">Players</th>
                <th className="px-4 py-3 whitespace-nowrap">Winner</th>
                <th className="px-4 py-3 whitespace-nowrap">Result</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Moves</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Duration</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#28355C]/60">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-[#94A3B8]">
                    No saved rounds match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr
                    key={r.roundId}
                    onClick={() => onViewDetails(r.roundId)}
                    className="hover:bg-[#1B2647]/60 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 font-mono text-xs text-[#CBD5E1] tabular-nums whitespace-nowrap">
                      #{r.roundId}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {r.completedAt}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[#E2E8F0]">
                      {r.gameMode === 'PvC' && r.difficulty ? `PvC (${r.difficulty})` : r.gameMode}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-[#CBD5E1]">
                      {r.playerXName} vs {r.playerOName}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-medium text-[#F8FAFC]">
                      {r.winner === 'Draw' ? 'Draw' : `${r.winnerName} (${r.winner})`}
                    </td>
                    <td
                      className={`px-4 py-3 whitespace-nowrap font-semibold ${
                        r.result === 'Loss'
                          ? 'text-[#FCA5A5]'
                          : r.winner === 'Draw'
                            ? 'text-[#CBD5E1]'
                            : 'text-[#34D399]'
                      }`}
                    >
                      {r.result}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#CBD5E1] tabular-nums">
                      {r.movesCount}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs text-[#94A3B8] tabular-nums whitespace-nowrap">
                      {formatDuration(r.durationSeconds)}
                    </td>
                    <td
                      className="px-4 py-3 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onViewDetails(r.roundId)}
                          aria-label={`View details for round ${r.roundId}`}
                          className="p-1.5 text-[#94A3B8] hover:text-[#22D3EE] transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDeleteId(r.roundId)}
                          aria-label={`Delete round ${r.roundId}`}
                          className="p-1.5 text-[#94A3B8] hover:text-[#EF4444] transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={pendingDeleteId !== null}
        title="Delete Round Record"
        message={`Permanently delete Round #${pendingDeleteId} from game history?`}
        confirmLabel="Delete"
        danger
        onCancel={() => setPendingDeleteId(null)}
        onConfirm={() => {
          if (pendingDeleteId !== null) onDeleteRound(pendingDeleteId);
          setPendingDeleteId(null);
        }}
      />

      <ConfirmModal
        open={confirmClearOpen}
        title="Clear All History"
        message={`Permanently delete all ${records.length} saved rounds and reset all statistics?`}
        confirmLabel="Clear All"
        danger
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          onClearAll();
          setConfirmClearOpen(false);
        }}
      />
    </section>
  );
}
