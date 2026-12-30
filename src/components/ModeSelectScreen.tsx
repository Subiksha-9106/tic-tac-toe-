import {useState} from 'react';
import {Cpu, Users} from 'lucide-react';
import {
  AppSettings,
  DIFFICULTIES,
  Difficulty,
  FirstPlayerPref,
  GameMode,
  Player,
} from '../utils/gameLogic';

interface ModeSelectScreenProps {
  settings: AppSettings;
  onStartMatch: (config: {
    mode: GameMode;
    playerXName: string;
    playerOName: string;
    humanSymbol: Player;
    difficulty: Difficulty;
    firstPlayer: FirstPlayerPref;
  }) => void;
  onBack: () => void;
}

const DIFFICULTY_INFO: Record<Difficulty, string> = {
  Easy: 'Computer picks random valid empty squares.',
  Medium: 'Computer takes winning moves, blocks threats, and favors center/corners.',
  Hard: 'Optimal Minimax algorithm with Alpha-Beta pruning — extremely tough to beat.',
};

export function ModeSelectScreen({settings, onStartMatch, onBack}: ModeSelectScreenProps) {
  const [mode, setMode] = useState<GameMode>('PvC');
  const [difficulty, setDifficulty] = useState<Difficulty>(settings.defaultDifficulty);
  const [humanSymbol, setHumanSymbol] = useState<Player>(settings.humanSymbol);
  const [firstPlayer, setFirstPlayer] = useState<FirstPlayerPref>(settings.firstPlayer);
  const [humanName, setHumanName] = useState(settings.playerXName);
  const [playerXName, setPlayerXName] = useState(settings.playerXName);
  const [playerOName, setPlayerOName] = useState(settings.playerOName);

  const handleModeSwitch = (nextMode: GameMode) => {
    setMode(nextMode);
    if (nextMode === 'PvP' && (firstPlayer === 'Human' || firstPlayer === 'Computer')) {
      setFirstPlayer('X');
    }
  };

  const handleStart = () => {
    onStartMatch({
      mode,
      playerXName: mode === 'PvC' ? humanName.trim() || 'Player' : playerXName.trim() || 'Player X',
      playerOName: mode === 'PvP' ? playerOName.trim() || 'Player O' : 'Computer',
      humanSymbol,
      difficulty,
      firstPlayer,
    });
  };

  return (
    <section className="max-w-3xl mx-auto">
      <div className="mb-7">
        <h1 className="font-display text-3xl font-bold text-[#F8FAFC] tracking-tight">
          Choose Game Mode
        </h1>
        <p className="mt-1.5 text-sm text-[#94A3B8]">
          Select Player vs Computer or Player vs Player, choose difficulty, and set who plays first.
        </p>
      </div>

      {/* Mode Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <button
          type="button"
          onClick={() => handleModeSwitch('PvC')}
          className={`text-left rounded-2xl p-5 border-2 transition-colors cursor-pointer ${
            mode === 'PvC'
              ? 'bg-[#141C35] border-[#8B5CF6]'
              : 'bg-[#141C35]/70 border-[#28355C] hover:border-[#3D5087]'
          }`}
        >
          <div className="flex items-center gap-3 mb-2">
            <Cpu className="w-5 h-5 text-[#22D3EE]" />
            <h2 className="font-display text-lg font-bold text-[#22D3EE]">
              Player vs Computer
            </h2>
          </div>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Play solo against Easy, Medium, or Hard (Minimax) AI opponents.
          </p>
        </button>

        <button
          type="button"
          onClick={() => handleModeSwitch('PvP')}
          className={`text-left rounded-2xl p-5 border-2 transition-colors cursor-pointer ${
            mode === 'PvP'
              ? 'bg-[#141C35] border-[#8B5CF6]'
              : 'bg-[#141C35]/70 border-[#28355C] hover:border-[#3D5087]'
          }`}
        >
          <div className="flex items-center gap-3 mb-2">
            <Users className="w-5 h-5 text-[#C084FC]" />
            <h2 className="font-display text-lg font-bold text-[#C084FC]">
              Player vs Player
            </h2>
          </div>
          <p className="text-sm text-[#94A3B8] leading-relaxed">
            Two players share this device and take alternate turns as X and O.
          </p>
        </button>
      </div>

      {/* Mode Options */}
      <div className="rounded-2xl bg-[#141C35] border border-[#28355C] p-6 mb-6 space-y-6">
        {mode === 'PvC' ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  maxLength={24}
                  value={humanName}
                  onChange={(e) => setHumanName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-2">
                  Who Plays First
                </label>
                <select
                  value={firstPlayer}
                  onChange={(e) => setFirstPlayer(e.target.value as FirstPlayerPref)}
                  className="w-full px-3.5 py-2.5 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
                >
                  <option value="Human">Human First</option>
                  <option value="Computer">Computer First</option>
                  <option value="Alternate">Alternate Each Round</option>
                  <option value="X">X Always First</option>
                  <option value="O">O Always First</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94A3B8] mb-2">
                Your Symbol
              </label>
              <div className="grid grid-cols-2 gap-3 max-w-xs">
                {(['X', 'O'] as const).map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setHumanSymbol(sym)}
                    className={`py-2.5 px-4 text-sm font-bold rounded-lg border-2 transition-colors cursor-pointer ${
                      humanSymbol === sym
                        ? sym === 'X'
                          ? 'bg-[#0E1529] border-[#22D3EE] text-[#22D3EE]'
                          : 'bg-[#0E1529] border-[#C084FC] text-[#C084FC]'
                        : 'bg-[#0E1529] border-[#28355C] text-[#94A3B8] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Play as {sym}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94A3B8] mb-2">
                Computer Difficulty
              </label>
              <div className="grid grid-cols-3 gap-3">
                {DIFFICULTIES.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setDifficulty(level)}
                    className={`py-2.5 px-4 text-sm font-semibold rounded-lg border-2 transition-colors cursor-pointer ${
                      difficulty === level
                        ? 'bg-[#8B5CF6]/20 border-[#8B5CF6] text-[#F8FAFC]'
                        : 'bg-[#0E1529] border-[#28355C] text-[#94A3B8] hover:border-[#3D5087]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-xs text-[#94A3B8]">{DIFFICULTY_INFO[difficulty]}</p>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-[#22D3EE] mb-2">
                Player X Name
              </label>
              <input
                type="text"
                maxLength={24}
                value={playerXName}
                onChange={(e) => setPlayerXName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#C084FC] mb-2">
                Player O Name
              </label>
              <input
                type="text"
                maxLength={24}
                value={playerOName}
                onChange={(e) => setPlayerOName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#C084FC]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94A3B8] mb-2">
                Who Plays First
              </label>
              <select
                value={firstPlayer === 'Human' || firstPlayer === 'Computer' ? 'X' : firstPlayer}
                onChange={(e) => setFirstPlayer(e.target.value as FirstPlayerPref)}
                className="w-full px-3.5 py-2.5 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
              >
                <option value="X">Player X First</option>
                <option value="O">Player O First</option>
                <option value="Alternate">Alternate Each Round</option>
              </select>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleStart}
          className="px-6 py-3 text-sm font-bold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          Start Match
        </button>
        <button
          type="button"
          onClick={onBack}
          className="px-5 py-3 text-sm font-semibold text-[#CBD5E1] bg-[#141C35] hover:bg-[#1B2647] border border-[#28355C] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          Back to Home
        </button>
      </div>
    </section>
  );
}
