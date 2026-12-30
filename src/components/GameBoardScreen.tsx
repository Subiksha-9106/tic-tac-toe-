import {useState} from 'react';
import {RotateCcw, RefreshCw, PlusCircle, Volume2, VolumeX} from 'lucide-react';
import {ActiveMatch, MODE_LABELS} from '../utils/gameLogic';

interface GameBoardScreenProps {
  match: ActiveMatch;
  isComputerThinking: boolean;
  warningMessage: string;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onCellClick: (index: number) => void;
  onNextRound: () => void;
  onRestartRound: () => void;
  onNewMatch: () => void;
  onViewResult: () => void;
  onOpenModes: () => void;
}

export function GameBoardScreen({
  match,
  isComputerThinking,
  warningMessage,
  soundEnabled,
  onToggleSound,
  onCellClick,
  onNextRound,
  onRestartRound,
  onNewMatch,
  onViewResult,
  onOpenModes,
}: GameBoardScreenProps) {
  const [hoveredCell, setHoveredCell] = useState<number | null>(null);

  const isRoundDone = match.status === 'win' || match.status === 'draw';
  const modeSummary =
    match.gameMode === 'PvC' && match.difficulty
      ? `${MODE_LABELS.PvC} · ${match.difficulty}`
      : MODE_LABELS[match.gameMode];

  const activeName = match.currentPlayer === 'X' ? match.playerXName : match.playerOName;

  let statusText = `${activeName} (${match.currentPlayer}) — Your Turn`;
  let statusClass =
    match.currentPlayer === 'X'
      ? 'border-[#22D3EE] text-[#22D3EE] bg-[#141C35]'
      : 'border-[#C084FC] text-[#C084FC] bg-[#141C35]';

  if (warningMessage && !isRoundDone) {
    statusText = warningMessage;
    statusClass = 'border-[#F59E0B] text-[#FCD34D] bg-[#141C35]';
  } else if (match.status === 'win' && match.winner) {
    statusText = `${match.winnerName} (${match.winner}) wins Round ${match.roundNumber}!`;
    statusClass =
      match.resultLabel === 'Loss'
        ? 'border-[#EF4444] text-[#FCA5A5] bg-[#3B1522]/60'
        : 'border-[#10B981] text-[#34D399] bg-[#064E3B]/55';
  } else if (match.status === 'draw') {
    statusText = `Round ${match.roundNumber} ended in a Draw!`;
    statusClass = 'border-[#3D5087] text-[#F8FAFC] bg-[#141C35]';
  } else if (isComputerThinking) {
    statusText = `${activeName} is thinking...`;
  }

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
      {/* Left: Interactive Game Board */}
      <div className="lg:col-span-7 flex flex-col items-center">
        <div className="w-full max-w-[468px]">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h1 className="font-display text-3xl font-bold text-[#F8FAFC] leading-none">
                Round {match.roundNumber}
              </h1>
              <p className="mt-1.5 text-sm font-medium text-[#22D3EE]">{modeSummary}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenModes}
                className="px-3 py-2 text-xs font-medium text-[#CBD5E1] bg-[#141C35] hover:bg-[#1B2647] border border-[#28355C] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Switch Mode
              </button>
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={soundEnabled ? 'Mute sound' : 'Unmute sound'}
                className="inline-flex items-center justify-center p-2 text-[#CBD5E1] bg-[#141C35] hover:bg-[#1B2647] border border-[#28355C] rounded-lg transition-colors cursor-pointer"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Turn / Result Status Banner */}
          <div
            role="status"
            aria-live="polite"
            className={`w-full px-4 py-3 mb-5 rounded-xl border text-sm font-semibold text-center transition-colors ${statusClass}`}
          >
            {statusText}
          </div>

          {/* 3x3 Board */}
          <div className="grid grid-cols-3 gap-3 w-full aspect-square mb-5" role="grid">
            {match.board.map((cell, index) => {
              const isWin = match.winningLine?.includes(index) ?? false;
              const isEmpty = cell === '';
              const canHover = isEmpty && !isRoundDone && !isComputerThinking;
              const isHovered = canHover && hoveredCell === index;

              let tileClass = 'bg-[#121A32] border-[#28355C] cursor-pointer';
              let glyphClass = 'text-[#F8FAFC]';

              if (isWin) {
                tileClass = 'bg-[#064E3B] border-[#10B981] cursor-default animate-win-settle';
                glyphClass = 'text-[#34D399]';
              } else if (isRoundDone) {
                tileClass = 'bg-[#0E1426] border-[#1E2947] cursor-default';
                glyphClass = match.winningLine
                  ? 'text-[#64748B]'
                  : cell === 'X'
                    ? 'text-[#22D3EE]/80'
                    : 'text-[#C084FC]/80';
              } else if (cell === 'X') {
                tileClass = 'bg-[#121A32] border-[#28355C] cursor-default';
                glyphClass = 'text-[#22D3EE]';
              } else if (cell === 'O') {
                tileClass = 'bg-[#121A32] border-[#28355C] cursor-default';
                glyphClass = 'text-[#C084FC]';
              } else if (isHovered) {
                tileClass =
                  match.currentPlayer === 'X'
                    ? 'bg-[#182747] border-[#22D3EE] cursor-pointer'
                    : 'bg-[#231B3E] border-[#C084FC] cursor-pointer';
                glyphClass =
                  match.currentPlayer === 'X' ? 'text-[#22D3EE]/30' : 'text-[#C084FC]/30';
              } else if (isComputerThinking) {
                tileClass = 'bg-[#121A32] border-[#28355C] cursor-wait';
              }

              return (
                <button
                  key={index}
                  type="button"
                  onClick={() => onCellClick(index)}
                  onMouseEnter={() => setHoveredCell(index)}
                  onMouseLeave={() => setHoveredCell((prev) => (prev === index ? null : prev))}
                  aria-label={`Square ${index + 1}: ${cell || 'empty'}`}
                  className={`flex items-center justify-center rounded-2xl border-2 transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] select-none ${tileClass}`}
                >
                  {cell !== '' ? (
                    <span className={`font-display text-6xl sm:text-7xl font-bold leading-none animate-mark-pop ${glyphClass}`}>
                      {cell}
                    </span>
                  ) : isHovered ? (
                    <span aria-hidden="true" className={`font-display text-6xl sm:text-7xl font-bold leading-none ${glyphClass}`}>
                      {match.currentPlayer}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Round Controls */}
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              disabled={!isRoundDone}
              onClick={onNextRound}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
                isRoundDone
                  ? 'bg-[#8B5CF6] hover:bg-[#7C3AED] text-white cursor-pointer'
                  : 'bg-[#1E253D] text-[#64748B] cursor-not-allowed'
              }`}
            >
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Next Round</span>
            </button>
            <button
              type="button"
              onClick={onRestartRound}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-[#F8FAFC] bg-[#141C35] hover:bg-[#1B2647] border border-[#28355C] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>Restart</span>
            </button>
            <button
              type="button"
              onClick={onNewMatch}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm font-semibold text-white bg-[#3B82F6] hover:bg-[#2563EB] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>New Match</span>
            </button>
          </div>

          {isRoundDone && (
            <button
              type="button"
              onClick={onViewResult}
              className="mt-3 w-full py-2.5 text-sm font-semibold text-[#34D399] bg-[#141C35] hover:bg-[#1B2647] border border-[#10B981] rounded-xl transition-colors cursor-pointer"
            >
              View Result Screen
            </button>
          )}

          <p className="mt-3 text-center text-xs text-[#64748B]">
            Click an empty square or press keys 1–9 to play.
          </p>
        </div>
      </div>

      {/* Right: Live Scoreboard */}
      <aside className="lg:col-span-5 space-y-4 lg:pt-12">
        <div className="rounded-2xl bg-[#141C35] border border-[#28355C] p-6 text-center">
          <div className="text-xs font-semibold text-[#94A3B8]">Current Match Score</div>
          <div className="mt-2 font-display text-4xl font-extrabold text-[#F8FAFC] tabular-nums">
            <span className="text-[#22D3EE]">{match.scores.xWins}</span>
            <span className="mx-3 text-[#64748B]">—</span>
            <span className="text-[#C084FC]">{match.scores.oWins}</span>
          </div>
          <div className="mt-2 text-xs text-[#94A3B8] truncate">
            {match.playerXName} (X) vs {match.playerOName} (O)
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <MetricCard
            label="Player X Wins"
            value={match.scores.xWins}
            color="#22D3EE"
            borderClass={
              match.status === 'win' && match.winner === 'X'
                ? 'border-[#10B981]'
                : match.status === 'ongoing' && match.currentPlayer === 'X'
                  ? 'border-[#22D3EE]'
                  : 'border-[#28355C]'
            }
            subtext={
              match.status === 'win' && match.winner === 'X'
                ? 'Winner!'
                : match.status === 'ongoing' && match.currentPlayer === 'X'
                  ? 'Active turn'
                  : 'Waiting'
            }
          />
          <MetricCard
            label="Player O Wins"
            value={match.scores.oWins}
            color="#C084FC"
            borderClass={
              match.status === 'win' && match.winner === 'O'
                ? 'border-[#10B981]'
                : match.status === 'ongoing' && match.currentPlayer === 'O'
                  ? 'border-[#C084FC]'
                  : 'border-[#28355C]'
            }
            subtext={
              match.status === 'win' && match.winner === 'O'
                ? 'Winner!'
                : match.status === 'ongoing' && match.currentPlayer === 'O'
                  ? 'Active turn'
                  : 'Waiting'
            }
          />
          <MetricCard
            label="Computer Wins"
            value={match.scores.computerWins}
            color="#8B5CF6"
            borderClass="border-[#28355C]"
            subtext={match.gameMode === 'PvC' ? 'This match' : 'PvC mode only'}
          />
          <MetricCard
            label="Draws"
            value={match.scores.draws}
            color="#CBD5E1"
            borderClass="border-[#28355C]"
            subtext="Tie rounds"
          />
          <MetricCard
            label="Rounds Played"
            value={match.scores.roundsPlayed}
            color="#3B82F6"
            borderClass="border-[#28355C]"
            subtext="Completed"
          />
          <MetricCard
            label="Moves"
            value={match.movesCount}
            color="#34D399"
            borderClass="border-[#28355C]"
            subtext="of 9 squares"
          />
        </div>
      </aside>
    </section>
  );
}

function MetricCard({
  label,
  value,
  color,
  borderClass,
  subtext,
}: {
  label: string;
  value: number;
  color: string;
  borderClass: string;
  subtext: string;
}) {
  return (
    <div className={`rounded-xl bg-[#141C35] border-2 px-4 py-3.5 text-center transition-colors ${borderClass}`}>
      <div className="text-xs font-semibold" style={{color}}>
        {label}
      </div>
      <div className="mt-1 font-display text-2xl font-bold text-[#F8FAFC] tabular-nums">
        {value}
      </div>
      <div className="mt-0.5 text-[11px] text-[#64748B]">{subtext}</div>
    </div>
  );
}
