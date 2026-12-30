export type Player = 'X' | 'O';
export type CellValue = Player | '';
export type GameMode = 'PvC' | 'PvP';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type FirstPlayerPref = 'Human' | 'Computer' | 'Alternate' | 'X' | 'O';
export type WinningLine = readonly [number, number, number];

export interface AppSettings {
  soundEnabled: boolean;
  humanSymbol: Player;
  defaultDifficulty: Difficulty;
  firstPlayer: FirstPlayerPref;
  playerXName: string;
  playerOName: string;
}

export interface RoundRecord {
  roundId: number;
  matchId: number;
  roundNumber: number;
  gameMode: GameMode;
  playerXName: string;
  playerOName: string;
  humanSymbol: Player | null;
  difficulty: Difficulty | null;
  firstPlayer: Player;
  winner: 'X' | 'O' | 'Draw';
  winnerName: string;
  result: string; // 'Win' | 'Loss' | 'Draw' | 'X Win' | 'O Win'
  boardState: string; // 9 chars using X, O, -
  winningLine: WinningLine | null;
  movesCount: number;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
}

export interface MatchScores {
  xWins: number;
  oWins: number;
  computerWins: number;
  draws: number;
  roundsPlayed: number;
}

export interface ActiveMatch {
  matchId: number;
  gameMode: GameMode;
  difficulty: Difficulty | null;
  humanSymbol: Player | null;
  computerSymbol: Player | null;
  playerXName: string;
  playerOName: string;
  firstPlayerPref: FirstPlayerPref;
  roundNumber: number;
  roundStarter: Player;
  currentPlayer: Player;
  board: CellValue[];
  movesCount: number;
  status: 'ongoing' | 'win' | 'draw';
  winner: Player | null;
  winnerName: string;
  resultLabel: string;
  winningLine: WinningLine | null;
  roundStartedAt: string;
  roundStartMs: number;
  roundCompletedAt: string;
  roundDuration: number;
  lastSavedRoundId: number | null;
  scores: MatchScores;
}

export const DIFFICULTIES: readonly Difficulty[] = ['Easy', 'Medium', 'Hard'];

export const MODE_LABELS: Record<GameMode, string> = {
  PvC: 'Player vs Computer',
  PvP: 'Player vs Player',
};

export const WINNING_COMBINATIONS: readonly WinningLine[] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export const DEFAULT_SETTINGS: AppSettings = {
  soundEnabled: true,
  humanSymbol: 'X',
  defaultDifficulty: 'Medium',
  firstPlayer: 'Human',
  playerXName: 'Player X',
  playerOName: 'Player O',
};

const STORAGE_KEYS = {
  history: 'ttt_arcade_history_v1',
  settings: 'ttt_arcade_settings_v1',
  counters: 'ttt_arcade_counters_v1',
};

export function oppositeSymbol(symbol: Player): Player {
  return symbol === 'X' ? 'O' : 'X';
}

export function createEmptyBoard(): CellValue[] {
  return Array<CellValue>(9).fill('');
}

export function getAvailableMoves(board: readonly CellValue[]): number[] {
  const moves: number[] = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === '') moves.push(i);
  }
  return moves;
}

export function checkWinner(board: readonly CellValue[]): {
  winner: Player | null;
  line: WinningLine | null;
} {
  for (const line of WINNING_COMBINATIONS) {
    const [a, b, c] = line;
    if (board[a] !== '' && board[a] === board[b] && board[a] === board[c]) {
      return {winner: board[a], line};
    }
  }
  return {winner: null, line: null};
}

export function evaluateBoard(board: readonly CellValue[]): {
  status: 'win' | 'draw' | 'ongoing';
  winner: Player | null;
  line: WinningLine | null;
} {
  const {winner, line} = checkWinner(board);
  if (winner) return {status: 'win', winner, line};
  if (board.every((c) => c !== '')) return {status: 'draw', winner: null, line: null};
  return {status: 'ongoing', winner: null, line: null};
}

export function serializeBoard(board: readonly CellValue[]): string {
  return board.map((c) => (c === 'X' || c === 'O' ? c : '-')).join('');
}

export function deserializeBoard(serialized: string): CellValue[] {
  const chars = (serialized || '').padEnd(9, '-').slice(0, 9).split('');
  return chars.map((c) => (c === 'X' || c === 'O' ? c : ''));
}

export function formatTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, seconds);
  const totalSec = Math.round(safe);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins > 0) {
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return safe < 10 ? `${safe.toFixed(1)}s` : `${totalSec}s`;
}

// ---------------------------------------------------------------------------
// Computer AI (Easy, Medium, Hard Minimax + Alpha-Beta)
// ---------------------------------------------------------------------------
function findImmediateWin(board: CellValue[], symbol: Player): number | null {
  for (const idx of getAvailableMoves(board)) {
    board[idx] = symbol;
    const hit = checkWinner(board).winner === symbol;
    board[idx] = '';
    if (hit) return idx;
  }
  return null;
}

function minimax(
  board: CellValue[],
  depth: number,
  isMaximizing: boolean,
  aiSymbol: Player,
  humanSymbol: Player,
  alpha: number,
  beta: number,
): number {
  const {winner} = checkWinner(board);
  if (winner === aiSymbol) return 10 - depth;
  if (winner === humanSymbol) return depth - 10;

  const avail = getAvailableMoves(board);
  if (avail.length === 0) return 0;

  if (isMaximizing) {
    let best = -999;
    for (const idx of avail) {
      board[idx] = aiSymbol;
      const score = minimax(board, depth + 1, false, aiSymbol, humanSymbol, alpha, beta);
      board[idx] = '';
      if (score > best) best = score;
      if (score > alpha) alpha = score;
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = 999;
  for (const idx of avail) {
    board[idx] = humanSymbol;
    const score = minimax(board, depth + 1, true, aiSymbol, humanSymbol, alpha, beta);
    board[idx] = '';
    if (score < best) best = score;
    if (score < beta) beta = score;
    if (beta <= alpha) break;
  }
  return best;
}

export function chooseComputerMove(
  board: readonly CellValue[],
  aiSymbol: Player,
  difficulty: Difficulty,
): number {
  const work = [...board];
  const avail = getAvailableMoves(work);
  if (avail.length === 0) return -1;

  if (difficulty === 'Easy') {
    return avail[Math.floor(Math.random() * avail.length)];
  }

  if (difficulty === 'Medium') {
    const winNow = findImmediateWin(work, aiSymbol);
    if (winNow !== null) return winNow;
    const blockNow = findImmediateWin(work, oppositeSymbol(aiSymbol));
    if (blockNow !== null) return blockNow;
    if (avail.includes(4)) return 4;
    const corners = [0, 2, 6, 8].filter((i) => avail.includes(i));
    if (corners.length > 0) {
      return corners[Math.floor(Math.random() * corners.length)];
    }
    return avail[Math.floor(Math.random() * avail.length)];
  }

  // Hard: Optimal Minimax with Alpha-Beta pruning
  if (avail.length === 9) {
    const openings = [0, 2, 4, 6, 8];
    return openings[Math.floor(Math.random() * openings.length)];
  }
  const immediateWin = findImmediateWin(work, aiSymbol);
  if (immediateWin !== null) return immediateWin;

  const humanSymbol = oppositeSymbol(aiSymbol);
  let bestScore = -999;
  let bestMoves: number[] = [];

  for (const idx of avail) {
    work[idx] = aiSymbol;
    const score = minimax(work, 0, false, aiSymbol, humanSymbol, -999, 999);
    work[idx] = '';
    if (score > bestScore) {
      bestScore = score;
      bestMoves = [idx];
    } else if (score === bestScore) {
      bestMoves.push(idx);
    }
  }

  const priority = [4, 0, 2, 6, 8, 1, 3, 5, 7];
  bestMoves.sort((a, b) => priority.indexOf(a) - priority.indexOf(b));
  return bestMoves[0] ?? avail[0];
}

// ---------------------------------------------------------------------------
// Persistent Storage (Settings, History, IDs)
// ---------------------------------------------------------------------------
export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    if (!raw) return {...DEFAULT_SETTINGS};
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : DEFAULT_SETTINGS.soundEnabled,
      humanSymbol: parsed.humanSymbol === 'O' ? 'O' : 'X',
      defaultDifficulty: DIFFICULTIES.includes(parsed.defaultDifficulty as Difficulty)
        ? (parsed.defaultDifficulty as Difficulty)
        : 'Medium',
      firstPlayer: (['Human', 'Computer', 'Alternate', 'X', 'O'] as const).includes(
        parsed.firstPlayer as FirstPlayerPref,
      )
        ? (parsed.firstPlayer as FirstPlayerPref)
        : 'Human',
      playerXName: (parsed.playerXName || DEFAULT_SETTINGS.playerXName).slice(0, 24),
      playerOName: (parsed.playerOName || DEFAULT_SETTINGS.playerOName).slice(0, 24),
    };
  } catch {
    return {...DEFAULT_SETTINGS};
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadHistory(): RoundRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.history);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RoundRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(records: RoundRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(records));
  } catch {
    // Ignore quota errors
  }
}

export function nextIds(kind: 'match' | 'round'): number {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.counters);
    const counters = raw ? (JSON.parse(raw) as {match: number; round: number}) : {match: 0, round: 0};
    if (kind === 'match') {
      counters.match += 1;
      localStorage.setItem(STORAGE_KEYS.counters, JSON.stringify(counters));
      return counters.match;
    }
    counters.round += 1;
    localStorage.setItem(STORAGE_KEYS.counters, JSON.stringify(counters));
    return counters.round;
  } catch {
    return Date.now();
  }
}

export function resolveStarter(
  mode: GameMode,
  roundNumber: number,
  pref: FirstPlayerPref,
  humanSymbol: Player | null,
  computerSymbol: Player | null,
): Player {
  if (pref === 'Alternate') return roundNumber % 2 === 1 ? 'X' : 'O';
  if (pref === 'X' || pref === 'O') return pref;
  if (mode === 'PvC') {
    if (pref === 'Computer' && computerSymbol) return computerSymbol;
    if (humanSymbol) return humanSymbol;
  }
  return 'X';
}

export interface StatsSummary {
  totalGames: number;
  totalWins: number;
  totalLosses: number;
  totalDraws: number;
  winPercentage: number;
  mostPlayedMode: string;
  playerX: {games: number; wins: number; losses: number; draws: number; winRate: number};
  playerO: {games: number; wins: number; losses: number; draws: number; winRate: number};
  computer: {games: number; wins: number; losses: number; draws: number; winRate: number};
  difficulties: Record<
    Difficulty,
    {games: number; humanWins: number; computerWins: number; draws: number; winRate: number}
  >;
}

const pct = (part: number, whole: number) =>
  whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;

export function calculateStatistics(records: readonly RoundRecord[]): StatsSummary {
  const totalGames = records.length;
  let totalWins = 0;
  let totalLosses = 0;
  let totalDraws = 0;
  let xWins = 0;
  let xLosses = 0;
  let xDraws = 0;
  let oWins = 0;
  let oLosses = 0;
  let oDraws = 0;
  let compGames = 0;
  let compWins = 0;
  let compLosses = 0;
  let compDraws = 0;
  let pvcGames = 0;
  let pvpGames = 0;
  let pvcHumanWins = 0;

  const difficulties: StatsSummary['difficulties'] = {
    Easy: {games: 0, humanWins: 0, computerWins: 0, draws: 0, winRate: 0},
    Medium: {games: 0, humanWins: 0, computerWins: 0, draws: 0, winRate: 0},
    Hard: {games: 0, humanWins: 0, computerWins: 0, draws: 0, winRate: 0},
  };

  for (const r of records) {
    if (r.winner === 'X') {
      xWins += 1;
      oLosses += 1;
    } else if (r.winner === 'O') {
      oWins += 1;
      xLosses += 1;
    } else {
      xDraws += 1;
      oDraws += 1;
      totalDraws += 1;
    }

    if (r.gameMode === 'PvC') {
      pvcGames += 1;
      compGames += 1;
      const compSym = oppositeSymbol(r.humanSymbol ?? 'X');
      if (r.winner === 'Draw') {
        compDraws += 1;
      } else if (r.winner === compSym || r.result === 'Loss') {
        compWins += 1;
        totalLosses += 1;
      } else {
        compLosses += 1;
        totalWins += 1;
        pvcHumanWins += 1;
      }

      if (r.difficulty && difficulties[r.difficulty]) {
        const d = difficulties[r.difficulty];
        d.games += 1;
        if (r.winner === 'Draw') d.draws += 1;
        else if (r.winner === compSym || r.result === 'Loss') d.computerWins += 1;
        else d.humanWins += 1;
      }
    } else {
      pvpGames += 1;
      if (r.winner !== 'Draw') totalWins += 1;
    }
  }

  for (const level of DIFFICULTIES) {
    const d = difficulties[level];
    d.winRate = pct(d.humanWins, d.games);
  }

  let mostPlayedMode = 'No games yet';
  if (totalGames > 0) {
    mostPlayedMode =
      pvcGames > pvpGames
        ? 'Player vs Computer'
        : pvpGames > pvcGames
          ? 'Player vs Player'
          : 'Equal (PvC & PvP)';
  }

  const winPercentage =
    pvcGames > 0 && pvpGames === 0 ? pct(pvcHumanWins, pvcGames) : pct(totalWins, totalGames);

  return {
    totalGames,
    totalWins,
    totalLosses,
    totalDraws,
    winPercentage,
    mostPlayedMode,
    playerX: {games: totalGames, wins: xWins, losses: xLosses, draws: xDraws, winRate: pct(xWins, totalGames)},
    playerO: {games: totalGames, wins: oWins, losses: oLosses, draws: oDraws, winRate: pct(oWins, totalGames)},
    computer: {games: compGames, wins: compWins, losses: compLosses, draws: compDraws, winRate: pct(compWins, compGames)},
    difficulties,
  };
}

// ---------------------------------------------------------------------------
// Synthesized Web Audio FX
// ---------------------------------------------------------------------------
let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function playTone(freq: number, duration: number, type: OscillatorType, gainPeak: number, delay = 0) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playMoveSound(player: Player) {
  playTone(player === 'X' ? 540 : 410, 0.085, 'triangle', 0.055);
}

export function playBlockedSound() {
  playTone(170, 0.08, 'sine', 0.045);
}

export function playWinSound() {
  playTone(523.25, 0.14, 'triangle', 0.06, 0);
  playTone(659.25, 0.14, 'triangle', 0.06, 0.08);
  playTone(783.99, 0.26, 'triangle', 0.07, 0.16);
}

export function playLossSound() {
  playTone(330, 0.15, 'triangle', 0.055, 0);
  playTone(261.63, 0.24, 'triangle', 0.055, 0.11);
}

export function playDrawSound() {
  playTone(349.23, 0.13, 'sine', 0.05, 0);
  playTone(311.13, 0.2, 'sine', 0.05, 0.11);
}
