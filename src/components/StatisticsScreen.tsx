import {useState} from 'react';
import {Trash2} from 'lucide-react';
import {DIFFICULTIES, StatsSummary} from '../utils/gameLogic';
import {ConfirmModal} from './ConfirmModal';

interface StatisticsScreenProps {
  stats: StatsSummary;
  onResetStats: () => void;
}

export function StatisticsScreen({stats, onResetStats}: StatisticsScreenProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const kpis = [
    {label: 'Total Games', value: String(stats.totalGames), color: '#22D3EE'},
    {label: 'Total Wins', value: String(stats.totalWins), color: '#34D399'},
    {label: 'Total Losses', value: String(stats.totalLosses), color: '#EF4444'},
    {label: 'Total Draws', value: String(stats.totalDraws), color: '#CBD5E1'},
    {label: 'Win Percentage', value: `${stats.winPercentage.toFixed(1)}%`, color: '#8B5CF6'},
    {
      label: 'Most Played Mode',
      value: stats.mostPlayedMode.replace('Player vs ', 'vs '),
      color: '#3B82F6',
      compact: true,
    },
  ];

  const perfCards = [
    {title: 'Player X Performance', data: stats.playerX, color: '#22D3EE'},
    {title: 'Player O Performance', data: stats.playerO, color: '#C084FC'},
    {title: 'Computer Performance', data: stats.computer, color: '#8B5CF6'},
  ];

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F8FAFC] tracking-tight">
            Statistics Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#94A3B8]">
            Calculated live from saved completed rounds.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#FCA5A5] bg-[#141C35] hover:bg-[#3B1522] border border-[#EF4444]/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Reset Statistics</span>
        </button>
      </div>

      {/* Top KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl bg-[#141C35] border border-[#28355C] px-4 py-4 text-center"
          >
            <div className="text-xs font-medium text-[#94A3B8]">{kpi.label}</div>
            <div
              className={`mt-2 font-display font-bold tabular-nums leading-tight ${
                kpi.compact ? 'text-base' : 'text-2xl'
              }`}
              style={{color: kpi.color}}
            >
              {kpi.value}
            </div>
          </div>
        ))}
      </div>

      {/* Performance Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {perfCards.map(({title, data, color}) => (
          <div key={title} className="rounded-2xl bg-[#141C35] border border-[#28355C] p-5">
            <h2 className="font-display text-base font-bold" style={{color}}>
              {title}
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8] tabular-nums">
              Games: {data.games} <span aria-hidden="true">·</span> Win Rate: {data.winRate.toFixed(1)}%
            </p>
            <div className="mt-3 h-2.5 w-full rounded-full bg-[#0E1529] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{width: `${Math.min(100, Math.max(0, data.winRate))}%`, backgroundColor: color}}
              />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              <div>
                <div className="font-display text-xl font-bold text-[#34D399] tabular-nums">
                  {data.wins}
                </div>
                <div className="text-[11px] text-[#64748B]">Wins</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold text-[#EF4444] tabular-nums">
                  {data.losses}
                </div>
                <div className="text-[11px] text-[#64748B]">Losses</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold text-[#CBD5E1] tabular-nums">
                  {data.draws}
                </div>
                <div className="text-[11px] text-[#64748B]">Draws</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Difficulty Breakdown Table */}
      <div className="rounded-2xl bg-[#141C35] border border-[#28355C] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#28355C]">
          <h2 className="font-display text-base font-bold text-[#F8FAFC]">
            AI Difficulty Statistics (Player vs Computer)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#1B2647] text-xs font-semibold text-[#22D3EE]">
              <tr>
                <th className="px-5 py-3">Difficulty</th>
                <th className="px-5 py-3 text-right">Games</th>
                <th className="px-5 py-3 text-right">Human Wins</th>
                <th className="px-5 py-3 text-right">Computer Wins</th>
                <th className="px-5 py-3 text-right">Draws</th>
                <th className="px-5 py-3 text-right">Human Win %</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#28355C]/60">
              {DIFFICULTIES.map((level) => {
                const d = stats.difficulties[level];
                return (
                  <tr key={level}>
                    <td className="px-5 py-3 font-semibold text-[#F8FAFC]">{level}</td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#CBD5E1]">
                      {d.games}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#34D399]">
                      {d.humanWins}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#C084FC]">
                      {d.computerWins}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#94A3B8]">
                      {d.draws}
                    </td>
                    <td className="px-5 py-3 text-right font-mono tabular-nums text-[#22D3EE]">
                      {d.winRate.toFixed(1)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Reset Statistics"
        message="Permanently delete all saved game history and reset all statistics to zero?"
        confirmLabel="Reset All"
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          onResetStats();
          setConfirmOpen(false);
        }}
      />
    </section>
  );
}
