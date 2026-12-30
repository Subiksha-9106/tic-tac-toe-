import {useState} from 'react';
import {
  AppSettings,
  DEFAULT_SETTINGS,
  DIFFICULTIES,
  Difficulty,
  FirstPlayerPref,
  Player,
} from '../utils/gameLogic';
import {ConfirmModal} from './ConfirmModal';

interface SettingsScreenProps {
  settings: AppSettings;
  onSave: (next: AppSettings) => void;
  onResetStats: () => void;
}

export function SettingsScreen({settings, onSave, onResetStats}: SettingsScreenProps) {
  const [draft, setDraft] = useState<AppSettings>({...settings});
  const [feedback, setFeedback] = useState('');
  const [confirmResetStats, setConfirmResetStats] = useState(false);
  const [confirmRestoreDefaults, setConfirmRestoreDefaults] = useState(false);

  const handleSave = () => {
    const cleaned: AppSettings = {
      ...draft,
      playerXName: draft.playerXName.trim() || 'Player X',
      playerOName: draft.playerOName.trim() || 'Player O',
    };
    setDraft(cleaned);
    onSave(cleaned);
    setFeedback('Settings saved.');
    window.setTimeout(() => setFeedback(''), 2500);
  };

  return (
    <section className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[#F8FAFC] tracking-tight">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#94A3B8]">
          Preferences are saved locally and persist after refreshing.
        </p>
      </div>

      <div className="rounded-2xl bg-[#141C35] border border-[#28355C] p-6 space-y-5">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#28355C]/60">
          <div>
            <div className="text-sm font-semibold text-[#F8FAFC]">Sound Effects</div>
            <div className="text-xs text-[#94A3B8]">Play subtle chimes for moves, wins, and draws.</div>
          </div>
          <button
            type="button"
            onClick={() => setDraft((prev) => ({...prev, soundEnabled: !prev.soundEnabled}))}
            className={`px-4 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              draft.soundEnabled
                ? 'bg-[#22D3EE]/15 border-[#22D3EE] text-[#22D3EE]'
                : 'bg-[#0E1529] border-[#28355C] text-[#94A3B8]'
            }`}
          >
            {draft.soundEnabled ? 'Sound ON' : 'Sound OFF'}
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-sm font-semibold text-[#F8FAFC]">
            Human Symbol (vs Computer)
          </label>
          <div className="grid grid-cols-2 gap-2.5 w-48">
            {(['X', 'O'] as Player[]).map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => setDraft((prev) => ({...prev, humanSymbol: sym}))}
                className={`py-2 text-sm font-bold rounded-lg border-2 transition-colors cursor-pointer ${
                  draft.humanSymbol === sym
                    ? sym === 'X'
                      ? 'bg-[#0E1529] border-[#22D3EE] text-[#22D3EE]'
                      : 'bg-[#0E1529] border-[#C084FC] text-[#C084FC]'
                    : 'bg-[#0E1529] border-[#28355C] text-[#94A3B8]'
                }`}
              >
                {sym}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-sm font-semibold text-[#F8FAFC]">Default AI Difficulty</label>
          <select
            value={draft.defaultDifficulty}
            onChange={(e) =>
              setDraft((prev) => ({...prev, defaultDifficulty: e.target.value as Difficulty}))
            }
            className="w-full sm:w-48 px-3 py-2 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
          >
            {DIFFICULTIES.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-sm font-semibold text-[#F8FAFC]">First Player Preference</label>
          <select
            value={draft.firstPlayer}
            onChange={(e) =>
              setDraft((prev) => ({...prev, firstPlayer: e.target.value as FirstPlayerPref}))
            }
            className="w-full sm:w-48 px-3 py-2 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
          >
            <option value="Human">Human First</option>
            <option value="Computer">Computer First</option>
            <option value="Alternate">Alternate Each Round</option>
            <option value="X">X Always First</option>
            <option value="O">O Always First</option>
          </select>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-sm font-semibold text-[#F8FAFC]">Default Player X Name</label>
          <input
            type="text"
            maxLength={24}
            value={draft.playerXName}
            onChange={(e) => setDraft((prev) => ({...prev, playerXName: e.target.value}))}
            className="w-full sm:w-48 px-3 py-2 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#22D3EE]"
          />
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-sm font-semibold text-[#F8FAFC]">Default Player O Name</label>
          <input
            type="text"
            maxLength={24}
            value={draft.playerOName}
            onChange={(e) => setDraft((prev) => ({...prev, playerOName: e.target.value}))}
            className="w-full sm:w-48 px-3 py-2 text-sm text-[#F8FAFC] bg-[#0E1529] border border-[#28355C] rounded-lg focus:outline-none focus:border-[#C084FC]"
          />
        </div>
      </div>

      {feedback && (
        <p className="text-sm font-semibold text-[#34D399]" role="status">
          {feedback}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2.5 text-sm font-bold text-white bg-[#8B5CF6] hover:bg-[#7C3AED] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            Save Settings
          </button>
          <button
            type="button"
            onClick={() => setConfirmRestoreDefaults(true)}
            className="px-4 py-2.5 text-sm font-semibold text-[#CBD5E1] bg-[#141C35] hover:bg-[#1B2647] border border-[#28355C] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
          >
            Restore Defaults
          </button>
        </div>

        <button
          type="button"
          onClick={() => setConfirmResetStats(true)}
          className="px-4 py-2.5 text-sm font-semibold text-[#FCA5A5] bg-[#141C35] hover:bg-[#3B1522] border border-[#EF4444]/60 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
        >
          Reset Statistics
        </button>
      </div>

      <ConfirmModal
        open={confirmRestoreDefaults}
        title="Restore Default Settings"
        message="Reset all settings back to their default values?"
        confirmLabel="Restore"
        onCancel={() => setConfirmRestoreDefaults(false)}
        onConfirm={() => {
          setDraft({...DEFAULT_SETTINGS});
          onSave({...DEFAULT_SETTINGS});
          setConfirmRestoreDefaults(false);
          setFeedback('Defaults restored.');
          window.setTimeout(() => setFeedback(''), 2500);
        }}
      />

      <ConfirmModal
        open={confirmResetStats}
        title="Reset Statistics"
        message="Permanently delete all saved game history and reset all statistics?"
        confirmLabel="Reset All"
        danger
        onCancel={() => setConfirmResetStats(false)}
        onConfirm={() => {
          onResetStats();
          setConfirmResetStats(false);
          setFeedback('Statistics and history reset.');
          window.setTimeout(() => setFeedback(''), 2500);
        }}
      />
    </section>
  );
}
