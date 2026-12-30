/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ActiveMatch,
  AppSettings,
  Difficulty,
  FirstPlayerPref,
  GameMode,
  Player,
  RoundRecord,
  calculateStatistics,
  chooseComputerMove,
  createEmptyBoard,
  evaluateBoard,
  formatTimestamp,
  loadHistory,
  loadSettings,
  nextIds,
  oppositeSymbol,
  playBlockedSound,
  playDrawSound,
  playLossSound,
  playMoveSound,
  playWinSound,
  resolveStarter,
  saveHistory,
  saveSettings,
  serializeBoard,
} from './utils/gameLogic';
import {HomeScreen} from './components/HomeScreen';
import {ModeSelectScreen} from './components/ModeSelectScreen';
import {GameBoardScreen} from './components/GameBoardScreen';
import {ResultScreen} from './components/ResultScreen';
import {HistoryScreen} from './components/HistoryScreen';
import {RoundDetailsScreen} from './components/RoundDetailsScreen';
import {StatisticsScreen} from './components/StatisticsScreen';
import {SettingsScreen} from './components/SettingsScreen';
import {ConfirmModal} from './components/ConfirmModal';

type Screen = 'home' | 'modes' | 'board' | 'result' | 'history' | 'details' | 'stats' | 'settings';

const NAV_ITEMS: ReadonlyArray<{id: Screen; label: string}> = [
  {id: 'home', label: 'Home'},
  {id: 'modes', label: 'Game Modes'},
  {id: 'history', label: 'History'},
  {id: 'stats', label: 'Statistics'},
  {id: 'settings', label: 'Settings'},
];

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [history, setHistory] = useState<RoundRecord[]>(() => loadHistory());
  const [match, setMatch] = useState<ActiveMatch | null>(null);
  const [selectedRoundId, setSelectedRoundId] = useState<number | null>(null);
  const [warningMessage, setWarningMessage] = useState('');
  const [confirmState, setConfirmState] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    action: () => void;
  } | null>(null);

  const savedRoundKeysRef = useRef<Set<string>>(new Set());
  const resultTimerRef = useRef<number | null>(null);
  const aiTimerRef = useRef<number | null>(null);

  const stats = useMemo(() => calculateStatistics(history), [history]);

  const clearTimers = useCallback(() => {
    if (aiTimerRef.current !== null) {
      window.clearTimeout(aiTimerRef.current);
      aiTimerRef.current = null;
    }
    if (resultTimerRef.current !== null) {
      window.clearTimeout(resultTimerRef.current);
      resultTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  const navigate = useCallback(
    (next: Screen) => {
      clearTimers();
      setWarningMessage('');
      setScreen(next);
    },
    [clearTimers],
  );

  const createNewMatch = useCallback(
    (config: {
      mode: GameMode;
      playerXName: string;
      playerOName: string;
      humanSymbol: Player;
      difficulty: Difficulty;
      firstPlayer: FirstPlayerPref;
    }): ActiveMatch => {
      const matchId = nextIds('match');
      const humanSymbol = config.mode === 'PvC' ? config.humanSymbol : null;
      const computerSymbol = config.mode === 'PvC' ? oppositeSymbol(config.humanSymbol) : null;
      const difficulty = config.mode === 'PvC' ? config.difficulty : null;
      const cleanHuman = config.playerXName.trim().slice(0, 24) || 'Player';
      const playerXName =
        config.mode === 'PvC'
          ? config.humanSymbol === 'X'
            ? cleanHuman
            : `Computer (${config.difficulty})`
          : config.playerXName.trim().slice(0, 24) || 'Player X';
      const playerOName =
        config.mode === 'PvC'
          ? config.humanSymbol === 'O'
            ? cleanHuman
            : `Computer (${config.difficulty})`
          : config.playerOName.trim().slice(0, 24) || 'Player O';

      const starter = resolveStarter(config.mode, 1, config.firstPlayer, humanSymbol, computerSymbol);

      return {
        matchId,
        gameMode: config.mode,
        difficulty,
        humanSymbol,
        computerSymbol,
        playerXName,
        playerOName,
        firstPlayerPref: config.firstPlayer,
        roundNumber: 1,
        roundStarter: starter,
        currentPlayer: starter,
        board: createEmptyBoard(),
        movesCount: 0,
        status: 'ongoing',
        winner: null,
        winnerName: '',
        resultLabel: '',
        winningLine: null,
        roundStartedAt: formatTimestamp(),
        roundStartMs: performance.now(),
        roundCompletedAt: '',
        roundDuration: 0,
        lastSavedRoundId: null,
        scores: {xWins: 0, oWins: 0, computerWins: 0, draws: 0, roundsPlayed: 0},
      };
    },
    [],
  );

  const startFreshMatch = useCallback(
    (config: {
      mode: GameMode;
      playerXName: string;
      playerOName: string;
      humanSymbol: Player;
      difficulty: Difficulty;
      firstPlayer: FirstPlayerPref;
    }) => {
      clearTimers();
      setWarningMessage('');
      setMatch(createNewMatch(config));
      setScreen('board');
    },
    [clearTimers, createNewMatch],
  );

  const handleStartFromModes = useCallback(
    (config: {
      mode: GameMode;
      playerXName: string;
      playerOName: string;
      humanSymbol: Player;
      difficulty: Difficulty;
      firstPlayer: FirstPlayerPref;
    }) => {
      const hasProgress =
        match !== null && (match.scores.roundsPlayed > 0 || (match.status === 'ongoing' && match.movesCount > 0));
      if (hasProgress) {
        setConfirmState({
          title: 'Start New Match',
          message: 'Starting a new match will reset the current match scoreboard. Continue?',
          confirmLabel: 'Start Match',
          action: () => {
            setConfirmState(null);
            startFreshMatch(config);
          },
        });
        return;
      }
      startFreshMatch(config);
    },
    [match, startFreshMatch],
  );

  const handlePlayFromHome = useCallback(() => {
    if (match) {
      navigate('board');
      return;
    }
    startFreshMatch({
      mode: 'PvC',
      playerXName: settings.playerXName,
      playerOName: settings.playerOName,
      humanSymbol: settings.humanSymbol,
      difficulty: settings.defaultDifficulty,
      firstPlayer: settings.firstPlayer,
    });
  }, [match, navigate, settings, startFreshMatch]);

  const applyMove = useCallback(
    (index: number) => {
      setMatch((prev) => {
        if (!prev || prev.status !== 'ongoing') return prev;
        if (prev.board[index] !== '') return prev;

        const nextBoard = [...prev.board];
        const symbol = prev.currentPlayer;
        nextBoard[index] = symbol;
        const movesCount = prev.movesCount + 1;
        const evaluated = evaluateBoard(nextBoard);

        if (evaluated.status === 'ongoing') {
          if (settings.soundEnabled) playMoveSound(symbol);
          return {
            ...prev,
            board: nextBoard,
            movesCount,
            currentPlayer: oppositeSymbol(symbol),
          };
        }

        const completedAt = formatTimestamp();
        const durationSeconds = Math.round(Math.max(0, (performance.now() - prev.roundStartMs) / 1000) * 100) / 100;
        const isDraw = evaluated.status === 'draw';
        const winner = evaluated.winner;
        const winnerName = isDraw
          ? 'Draw'
          : winner === 'X'
            ? prev.playerXName
            : prev.playerOName;

        let resultLabel = 'Draw';
        const nextScores = {...prev.scores, roundsPlayed: prev.scores.roundsPlayed + 1};

        if (isDraw) {
          nextScores.draws += 1;
          if (settings.soundEnabled) playDrawSound();
        } else if (winner) {
          if (winner === 'X') nextScores.xWins += 1;
          else nextScores.oWins += 1;

          if (prev.gameMode === 'PvC') {
            if (winner === prev.computerSymbol) {
              nextScores.computerWins += 1;
              resultLabel = 'Loss';
              if (settings.soundEnabled) playLossSound();
            } else {
              resultLabel = 'Win';
              if (settings.soundEnabled) playWinSound();
            }
          } else {
            resultLabel = `${winner} Win`;
            if (settings.soundEnabled) playWinSound();
          }
        }

        // Prevent duplicate round saves inside React StrictMode / rapid double updates
        const uniqueKey = `${prev.matchId}:${prev.roundNumber}`;
        let savedRoundId = prev.lastSavedRoundId;
        if (!savedRoundKeysRef.current.has(uniqueKey)) {
          savedRoundKeysRef.current.add(uniqueKey);
          const roundId = nextIds('round');
          savedRoundId = roundId;
          const record: RoundRecord = {
            roundId,
            matchId: prev.matchId,
            roundNumber: prev.roundNumber,
            gameMode: prev.gameMode,
            playerXName: prev.playerXName,
            playerOName: prev.playerOName,
            humanSymbol: prev.humanSymbol,
            difficulty: prev.difficulty,
            firstPlayer: prev.roundStarter,
            winner: isDraw ? 'Draw' : winner!,
            winnerName,
            result: resultLabel,
            boardState: serializeBoard(nextBoard),
            winningLine: evaluated.line,
            movesCount,
            startedAt: prev.roundStartedAt,
            completedAt,
            durationSeconds,
          };
          setHistory((prevHist) => {
            const updated = [record, ...prevHist];
            saveHistory(updated);
            return updated;
          });
        }

        return {
          ...prev,
          board: nextBoard,
          movesCount,
          status: evaluated.status,
          winner,
          winnerName,
          resultLabel,
          winningLine: evaluated.line,
          roundCompletedAt: completedAt,
          roundDuration: durationSeconds,
          lastSavedRoundId: savedRoundId,
          scores: nextScores,
        };
      });
    },
    [settings.soundEnabled],
  );

  const isComputerThinking =
    screen === 'board' &&
    match !== null &&
    match.status === 'ongoing' &&
    match.gameMode === 'PvC' &&
    match.currentPlayer === match.computerSymbol;

  // Automatic Computer AI turn
  useEffect(() => {
    if (!isComputerThinking || !match || !match.computerSymbol) return;
    aiTimerRef.current = window.setTimeout(() => {
      aiTimerRef.current = null;
      const move = chooseComputerMove(
        match.board,
        match.computerSymbol!,
        match.difficulty ?? 'Medium',
      );
      if (move >= 0) {
        applyMove(move);
      }
    }, 420);

    return () => {
      if (aiTimerRef.current !== null) {
        window.clearTimeout(aiTimerRef.current);
        aiTimerRef.current = null;
      }
    };
  }, [isComputerThinking, match, applyMove]);

  // Smooth transition to Result screen after winning highlight settles
  useEffect(() => {
    if (screen !== 'board' || !match || match.status === 'ongoing') return;
    resultTimerRef.current = window.setTimeout(() => {
      resultTimerRef.current = null;
      setScreen('result');
    }, 950);
    return () => {
      if (resultTimerRef.current !== null) {
        window.clearTimeout(resultTimerRef.current);
        resultTimerRef.current = null;
      }
    };
  }, [screen, match?.status, match?.roundNumber]);

  const handleCellClick = useCallback(
    (index: number) => {
      if (!match || match.status !== 'ongoing' || isComputerThinking) return;
      if (match.board[index] !== '') {
        if (settings.soundEnabled) playBlockedSound();
        setWarningMessage('That square is already occupied — choose an empty one!');
        return;
      }
      setWarningMessage('');
      applyMove(index);
    },
    [applyMove, isComputerThinking, match, settings.soundEnabled],
  );

  // Keyboard shortcuts 1–9 during active play
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (screen !== 'board' || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement) {
        return;
      }
      if (event.key >= '1' && event.key <= '9') {
        handleCellClick(Number(event.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCellClick, screen]);

  const beginNextRound = useCallback(() => {
    clearTimers();
    setWarningMessage('');
    setMatch((prev) => {
      if (!prev) return null;
      const advance = prev.status === 'win' || prev.status === 'draw';
      const nextRoundNumber = advance ? prev.roundNumber + 1 : prev.roundNumber;
      const starter = resolveStarter(
        prev.gameMode,
        nextRoundNumber,
        prev.firstPlayerPref,
        prev.humanSymbol,
        prev.computerSymbol,
      );
      return {
        ...prev,
        roundNumber: nextRoundNumber,
        roundStarter: starter,
        currentPlayer: starter,
        board: createEmptyBoard(),
        movesCount: 0,
        status: 'ongoing',
        winner: null,
        winnerName: '',
        resultLabel: '',
        winningLine: null,
        roundStartedAt: formatTimestamp(),
        roundStartMs: performance.now(),
        roundCompletedAt: '',
        roundDuration: 0,
        lastSavedRoundId: null,
      };
    });
    setScreen('board');
  }, [clearTimers]);

  const handleRestartRound = useCallback(() => {
    if (!match) return;
    if (match.status === 'ongoing' && match.movesCount > 0) {
      setConfirmState({
        title: 'Restart Round',
        message: 'Restart the current round? Unfinished moves will not be saved.',
        confirmLabel: 'Restart',
        action: () => {
          setConfirmState(null);
          beginNextRound();
        },
      });
      return;
    }
    beginNextRound();
  }, [beginNextRound, match]);

  const handleNewMatch = useCallback(() => {
    if (!match) return;
    const config = {
      mode: match.gameMode,
      playerXName:
        match.gameMode === 'PvP' || match.humanSymbol === 'X'
          ? match.playerXName
          : match.playerOName,
      playerOName: match.playerOName,
      humanSymbol: match.humanSymbol ?? 'X',
      difficulty: match.difficulty ?? 'Medium',
      firstPlayer: match.firstPlayerPref,
    };
    const hasProgress = match.scores.roundsPlayed > 0 || (match.status === 'ongoing' && match.movesCount > 0);
    if (hasProgress) {
      setConfirmState({
        title: 'New Match',
        message: 'Reset the current match score and start a brand new match?',
        confirmLabel: 'New Match',
        action: () => {
          setConfirmState(null);
          startFreshMatch(config);
        },
      });
      return;
    }
    startFreshMatch(config);
  }, [match, startFreshMatch]);

  const handleSaveSettings = useCallback((next: AppSettings) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    setSettings((prev) => {
      const next = {...prev, soundEnabled: !prev.soundEnabled};
      saveSettings(next);
      return next;
    });
  }, []);

  const handleDeleteRound = useCallback((roundId: number) => {
    setHistory((prev) => {
      const updated = prev.filter((r) => r.roundId !== roundId);
      saveHistory(updated);
      return updated;
    });
  }, []);

  const handleClearAll = useCallback(() => {
    savedRoundKeysRef.current.clear();
    setHistory([]);
    saveHistory([]);
  }, []);

  const handleViewDetails = useCallback((roundId: number) => {
    setSelectedRoundId(roundId);
    navigate('details');
  }, [navigate]);

  const selectedRecord = useMemo(
    () => (selectedRoundId !== null ? history.find((r) => r.roundId === selectedRoundId) ?? null : null),
    [history, selectedRoundId],
  );

  return (
    <div className="min-h-screen bg-[#090D1B] text-[#F8FAFC] flex flex-col">
      {screen !== 'home' && (
        <header className="sticky top-0 z-20 bg-[#0F152A]/95 backdrop-blur border-b border-[#28355C]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between gap-8">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="font-display text-base font-extrabold tracking-tight text-[#22D3EE] whitespace-nowrap shrink-0 cursor-pointer"
            >
              TIC TAC TOE
            </button>

            <nav aria-label="Primary navigation" className="hidden sm:flex items-center gap-6">
              {NAV_ITEMS.map((item) => {
                const active =
                  screen === item.id ||
                  (item.id === 'history' && screen === 'details') ||
                  (item.id === 'modes' && (screen === 'board' || screen === 'result'));
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigate(item.id)}
                    className={`py-1 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'border-[#22D3EE] text-[#F8FAFC]'
                        : 'border-transparent text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              onClick={handlePlayFromHome}
              className="px-4 py-1.5 text-xs font-bold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {match ? 'Active Match' : 'Play Now'}
            </button>
          </div>

          <nav aria-label="Mobile navigation" className="sm:hidden flex items-center gap-1 overflow-x-auto px-4 pb-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
                  screen === item.id
                    ? 'bg-[#1B2647] text-[#22D3EE]'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </header>
      )}

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {screen === 'home' && (
          <HomeScreen
            hasActiveMatch={match !== null}
            totalRoundsSaved={history.length}
            onPlayGame={handlePlayFromHome}
            onOpenModes={() => navigate('modes')}
            onOpenHistory={() => navigate('history')}
            onOpenStats={() => navigate('stats')}
            onOpenSettings={() => navigate('settings')}
          />
        )}

        {screen === 'modes' && (
          <ModeSelectScreen
            settings={settings}
            onStartMatch={handleStartFromModes}
            onBack={() => navigate('home')}
          />
        )}

        {screen === 'board' && match && (
          <GameBoardScreen
            match={match}
            isComputerThinking={isComputerThinking}
            warningMessage={warningMessage}
            soundEnabled={settings.soundEnabled}
            onToggleSound={handleToggleSound}
            onCellClick={handleCellClick}
            onNextRound={beginNextRound}
            onRestartRound={handleRestartRound}
            onNewMatch={handleNewMatch}
            onViewResult={() => navigate('result')}
            onOpenModes={() => navigate('modes')}
          />
        )}

        {screen === 'result' && match && (
          <ResultScreen
            match={match}
            onNextRound={beginNextRound}
            onViewDetails={handleViewDetails}
            onOpenHistory={() => navigate('history')}
            onHome={() => navigate('home')}
          />
        )}

        {screen === 'history' && (
          <HistoryScreen
            records={history}
            onViewDetails={handleViewDetails}
            onDeleteRound={handleDeleteRound}
            onClearAll={handleClearAll}
          />
        )}

        {screen === 'details' && selectedRecord && (
          <RoundDetailsScreen
            record={selectedRecord}
            onBack={() => navigate('history')}
            onDelete={(id) => {
              handleDeleteRound(id);
              navigate('history');
            }}
          />
        )}

        {screen === 'stats' && (
          <StatisticsScreen stats={stats} onResetStats={handleClearAll} />
        )}

        {screen === 'settings' && (
          <SettingsScreen
            settings={settings}
            onSave={handleSaveSettings}
            onResetStats={handleClearAll}
          />
        )}
      </main>

      <ConfirmModal
        open={confirmState !== null}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel ?? 'Confirm'}
        onCancel={() => setConfirmState(null)}
        onConfirm={() => confirmState?.action()}
      />
    </div>
  );
}
