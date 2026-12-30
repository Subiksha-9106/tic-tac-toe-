from __future__ import annotations

import datetime as dt
import random
import sqlite3
import sys
import time
import tkinter as tk
from pathlib import Path
from tkinter import messagebox, ttk
from typing import Any, Callable, Optional

THEME = {
    "bg_root": "#090D1B",
    "bg_nav": "#0F152A",
    "bg_card": "#141C35",
    "bg_alt": "#1B2647",
    "bg_cell": "#121A32",
    "bg_hover": "#1D2A4F",
    "bg_dim": "#0E1426",
    "bg_win": "#064E3B",
    "bg_input": "#0E1529",
    "border": "#28355C",
    "border_hi": "#3D5087",
    "text": "#F8FAFC",
    "muted": "#94A3B8",
    "dim": "#64748B",
    "purple": "#8B5CF6",
    "purple_h": "#7C3AED",
    "blue": "#3B82F6",
    "blue_h": "#2563EB",
    "cyan": "#22D3EE",
    "o_col": "#C084FC",
    "x_dim": "#195B6E",
    "o_dim": "#583A7A",
    "win": "#10B981",
    "win_txt": "#34D399",
    "danger": "#EF4444",
    "danger_bg": "#3B1522",
    "amber": "#F59E0B",
}

FONT = "Segoe UI" if sys.platform == "win32" else "Helvetica"
DB_PATH = Path(__file__).resolve().parent / "tic_tac_toe.db"
DIFFICULTIES = ("Easy", "Medium", "Hard")
MODE_LABELS = {"PvC": "Player vs Computer", "PvP": "Player vs Player"}


def now_str() -> str:
    return dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def fmt_dur(sec: float) -> str:
    s = max(0.0, float(sec))
    m, r = divmod(int(round(s)), 60)
    if m > 0:
        return f"{m:02d}:{r:02d}"
    return f"{s:.1f}s" if s < 10 else f"{r}s"


def play_sound(root: Optional[tk.Tk], enabled: bool, kind: str) -> None:
    if not enabled:
        return
    try:
        if sys.platform == "win32":
            import winsound
            freq, dur = {"x": (620, 40), "o": (480, 40), "win": (880, 110), "loss": (260, 150),
                         "draw": (390, 90), "err": (190, 70)}.get(kind, (520, 25))
            winsound.Beep(freq, dur)
        elif root is not None and kind in ("win", "loss", "draw", "err"):
            root.bell()
    except Exception:
        pass


class GameLogic:
    LINES: tuple[tuple[int, int, int], ...] = (
        (0, 1, 2), (3, 4, 5), (6, 7, 8),
        (0, 3, 6), (1, 4, 7), (2, 5, 8),
        (0, 4, 8), (2, 4, 6),
    )

    @staticmethod
    def empty_board() -> list[str]:
        return [""] * 9

    @staticmethod
    def is_valid(board: list[str], idx: int) -> bool:
        return 0 <= idx < 9 and board[idx] == ""

    @staticmethod
    def available(board: list[str]) -> list[int]:
        return [i for i, v in enumerate(board) if v == ""]

    @staticmethod
    def opp(sym: str) -> str:
        return "O" if sym == "X" else "X"

    @classmethod
    def check_winner(cls, board: list[str]) -> tuple[Optional[str], Optional[tuple[int, int, int]]]:
        for a, b, c in cls.LINES:
            if board[a] and board[a] == board[b] == board[c]:
                return board[a], (a, b, c)
        return None, None

    @classmethod
    def is_draw(cls, board: list[str]) -> bool:
        return cls.check_winner(board)[0] is None and all(c != "" for c in board)

    @classmethod
    def evaluate(cls, board: list[str]) -> tuple[str, Optional[str], Optional[tuple[int, int, int]]]:
        w, line = cls.check_winner(board)
        if w:
            return "win", w, line
        if all(c != "" for c in board):
            return "draw", None, None
        return "ongoing", None, None

    @staticmethod
    def ser_board(board: list[str]) -> str:
        return "".join(c if c in ("X", "O") else "-" for c in board)

    @staticmethod
    def deser_board(s: str) -> list[str]:
        return [c if c in ("X", "O") else "" for c in (s or "")[:9].ljust(9, "-")]

    @staticmethod
    def ser_line(line: Optional[tuple[int, int, int]]) -> str:
        return ",".join(map(str, line)) if line else ""

    @staticmethod
    def deser_line(s: str) -> Optional[tuple[int, int, int]]:
        try:
            pts = tuple(int(x) for x in s.split(",") if x.strip())
            if len(pts) == 3 and all(0 <= p < 9 for p in pts):
                return (pts[0], pts[1], pts[2])
        except (ValueError, AttributeError):
            pass
        return None


class ComputerAI:
    def choose_move(self, board: list[str], ai_sym: str, difficulty: str) -> int:
        avail = GameLogic.available(board)
        if not avail:
            raise ValueError("No valid moves left.")
        level = (difficulty or "Medium").capitalize()
        if level == "Easy":
            move = random.choice(avail)
        elif level == "Hard":
            move = self._hard(board, ai_sym, avail)
        else:
            move = self._medium(board, ai_sym, avail)
        return move if GameLogic.is_valid(board, move) else avail[0]

    def _win_move(self, board: list[str], sym: str) -> Optional[int]:
        for i in GameLogic.available(board):
            board[i] = sym
            hit = GameLogic.check_winner(board)[0] == sym
            board[i] = ""
            if hit:
                return i
        return None

    def _medium(self, board: list[str], ai_sym: str, avail: list[int]) -> int:
        for sym in (ai_sym, GameLogic.opp(ai_sym)):
            m = self._win_move(board, sym)
            if m is not None:
                return m
        if 4 in avail:
            return 4
        corners = [i for i in (0, 2, 6, 8) if i in avail]
        return random.choice(corners) if corners else random.choice(avail)

    def _hard(self, board: list[str], ai_sym: str, avail: list[int]) -> int:
        if len(avail) == 9:
            return random.choice((0, 2, 4, 6, 8))
        imm = self._win_move(board, ai_sym)
        if imm is not None:
            return imm
        hu_sym = GameLogic.opp(ai_sym)
        wb = list(board)
        best, best_moves = -999, []
        for i in avail:
            wb[i] = ai_sym
            score = self._minimax(wb, 0, False, ai_sym, hu_sym, -999, 999)
            wb[i] = ""
            if score > best:
                best, best_moves = score, [i]
            elif score == best:
                best_moves.append(i)
        order = {4: 0, 0: 1, 2: 1, 6: 1, 8: 1, 1: 2, 3: 2, 5: 2, 7: 2}
        best_moves.sort(key=lambda x: order[x])
        return best_moves[0]

    def _minimax(self, board: list[str], depth: int, is_max: bool,
                 ai_sym: str, hu_sym: str, alpha: int, beta: int) -> int:
        w = GameLogic.check_winner(board)[0]
        if w == ai_sym:
            return 10 - depth
        if w == hu_sym:
            return depth - 10
        avail = GameLogic.available(board)
        if not avail:
            return 0
        if is_max:
            val = -999
            for i in avail:
                board[i] = ai_sym
                val = max(val, self._minimax(board, depth + 1, False, ai_sym, hu_sym, alpha, beta))
                board[i] = ""
                alpha = max(alpha, val)
                if beta <= alpha:
                    break
            return val
        val = 999
        for i in avail:
            board[i] = hu_sym
            val = min(val, self._minimax(board, depth + 1, True, ai_sym, hu_sym, alpha, beta))
            board[i] = ""
            beta = min(beta, val)
            if beta <= alpha:
                break
        return val


class DatabaseManager:
    def __init__(self, db_path: Path | str = DB_PATH) -> None:
        self.conn = sqlite3.connect(str(db_path))
        self.conn.row_factory = sqlite3.Row
        self.conn.execute("PRAGMA foreign_keys = ON;")
        self._init_schema()

    def _init_schema(self) -> None:
        with self.conn:
            self.conn.execute("""
                CREATE TABLE IF NOT EXISTS matches (
                    match_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    game_mode TEXT NOT NULL CHECK (game_mode IN ('PvC', 'PvP')),
                    player_x_name TEXT NOT NULL,
                    player_o_name TEXT NOT NULL,
                    human_symbol TEXT CHECK (human_symbol IN ('X', 'O') OR human_symbol IS NULL),
                    difficulty TEXT CHECK (difficulty IN ('Easy', 'Medium', 'Hard') OR difficulty IS NULL),
                    started_at TEXT NOT NULL
                )""")
            self.conn.execute("""
                CREATE TABLE IF NOT EXISTS rounds (
                    round_id INTEGER PRIMARY KEY AUTOINCREMENT,
                    match_id INTEGER NOT NULL,
                    round_number INTEGER NOT NULL CHECK (round_number >= 1),
                    game_mode TEXT NOT NULL CHECK (game_mode IN ('PvC', 'PvP')),
                    player_x_name TEXT NOT NULL,
                    player_o_name TEXT NOT NULL,
                    human_symbol TEXT CHECK (human_symbol IN ('X', 'O') OR human_symbol IS NULL),
                    difficulty TEXT CHECK (difficulty IN ('Easy', 'Medium', 'Hard') OR difficulty IS NULL),
                    first_player TEXT NOT NULL CHECK (first_player IN ('X', 'O')),
                    winner TEXT NOT NULL CHECK (winner IN ('X', 'O', 'Draw')),
                    winner_name TEXT NOT NULL,
                    result TEXT NOT NULL,
                    board_state TEXT NOT NULL,
                    winning_line TEXT NOT NULL DEFAULT '',
                    moves_count INTEGER NOT NULL CHECK (moves_count BETWEEN 1 AND 9),
                    started_at TEXT NOT NULL,
                    completed_at TEXT NOT NULL,
                    duration_seconds REAL NOT NULL CHECK (duration_seconds >= 0),
                    UNIQUE (match_id, round_number),
                    FOREIGN KEY (match_id) REFERENCES matches(match_id) ON DELETE CASCADE
                )""")
            self.conn.execute("""
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                )""")
            self.conn.execute("CREATE INDEX IF NOT EXISTS idx_rounds_dt ON rounds(completed_at DESC)")

    def create_match(self, mode: str, px: str, po: str, hsym: Optional[str],
                     diff: Optional[str], started_at: str) -> int:
        cur = self.execute(
            "INSERT INTO matches (game_mode, player_x_name, player_o_name, human_symbol, difficulty, started_at) "
            "VALUES (?, ?, ?, ?, ?, ?)", (mode, px, po, hsym, diff, started_at)
        )
        return int(cur.lastrowid)

    def execute(self, sql: str, params: tuple[Any, ...] = ()) -> sqlite3.Cursor:
        with self.conn:
            return self.conn.execute(sql, params)

    def fetch_one(self, sql: str, params: tuple[Any, ...] = ()) -> Optional[sqlite3.Row]:
        return self.conn.execute(sql, params).fetchone()

    def fetch_all(self, sql: str, params: tuple[Any, ...] = ()) -> list[sqlite3.Row]:
        return self.conn.execute(sql, params).fetchall()

    def close(self) -> None:
        try:
            self.conn.close()
        except sqlite3.Error:
            pass


class SettingsManager:
    DEFAULTS = {
        "sound_enabled": "1",
        "human_symbol": "X",
        "default_difficulty": "Medium",
        "first_player": "Human",
        "player_x_name": "Player X",
        "player_o_name": "Player O",
    }

    def __init__(self, db: DatabaseManager) -> None:
        self.db = db
        for k, v in self.DEFAULTS.items():
            self.db.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v))

    def get(self, key: str) -> str:
        row = self.db.fetch_one("SELECT value FROM settings WHERE key = ?", (key,))
        return str(row["value"]) if row else self.DEFAULTS.get(key, "")

    def get_bool(self, key: str) -> bool:
        return self.get(key) in ("1", "true", "True", "yes")

    def set(self, key: str, value: Any) -> None:
        if key == "sound_enabled":
            v = "1" if bool(value) else "0"
        elif key == "human_symbol":
            v = value if value in ("X", "O") else "X"
        elif key == "default_difficulty":
            v = value if value in DIFFICULTIES else "Medium"
        elif key == "first_player":
            v = value if value in ("Human", "Computer", "Alternate", "X", "O") else "Human"
        elif key in ("player_x_name", "player_o_name"):
            v = str(value).strip()[:24] or self.DEFAULTS[key]
        else:
            v = str(value)
        self.db.execute(
            "INSERT INTO settings (key, value) VALUES (?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value = excluded.value", (key, v)
        )

    def get_all(self) -> dict[str, Any]:
        return {
            "sound_enabled": self.get_bool("sound_enabled"),
            "human_symbol": self.get("human_symbol"),
            "default_difficulty": self.get("default_difficulty"),
            "first_player": self.get("first_player"),
            "player_x_name": self.get("player_x_name"),
            "player_o_name": self.get("player_o_name"),
        }

    def update_many(self, values: dict[str, Any]) -> None:
        for k, v in values.items():
            self.set(k, v)

    def reset_defaults(self) -> None:
        self.update_many(self.DEFAULTS)


class HistoryManager:
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    def record_round(self, match_id: int, round_number: int, game_mode: str,
                     px: str, po: str, hsym: Optional[str], diff: Optional[str],
                     first: str, winner: str, winner_name: str, result: str,
                     board_state: str, win_line: str, moves: int,
                     started: str, completed: str, duration: float) -> int:
        cur = self.db.execute(
            """INSERT INTO rounds (
                match_id, round_number, game_mode, player_x_name, player_o_name,
                human_symbol, difficulty, first_player, winner, winner_name, result,
                board_state, winning_line, moves_count, started_at, completed_at, duration_seconds
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
            (match_id, round_number, game_mode, px, po, hsym, diff, first,
             winner, winner_name, result, board_state, win_line, moves,
             started, completed, round(max(0.0, duration), 2))
        )
        return int(cur.lastrowid)

    def get_rounds(self, mode: str = "All", result: str = "All",
                   search: str = "", sort: str = "Newest") -> list[dict[str, Any]]:
        clauses, params = [], []
        if mode in ("PvC", "PvP"):
            clauses.append("game_mode = ?")
            params.append(mode)
        if result == "Wins":
            clauses.append("result IN ('Win', 'X Win', 'O Win')")
        elif result == "Losses":
            clauses.append("result = 'Loss'")
        elif result == "Draws":
            clauses.append("winner = 'Draw'")
        elif result in ("X Wins", "O Wins"):
            clauses.append("winner = ?")
            params.append(result[0])
        if q := search.strip():
            like = f"%{q}%"
            clauses.append("(player_x_name LIKE ? OR player_o_name LIKE ? OR winner_name LIKE ? OR CAST(round_id AS TEXT) LIKE ?)")
            params.extend([like, like, like, like])
        where = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        order = "ASC" if sort == "Oldest" else "DESC"
        rows = self.db.fetch_all(f"SELECT * FROM rounds {where} ORDER BY completed_at {order}, round_id {order}", tuple(params))
        return [dict(r) for r in rows]

    def get_round(self, round_id: int) -> Optional[dict[str, Any]]:
        row = self.db.fetch_one("SELECT * FROM rounds WHERE round_id = ?", (round_id,))
        return dict(row) if row else None

    def delete_round(self, round_id: int) -> bool:
        row = self.db.fetch_one("SELECT match_id FROM rounds WHERE round_id = ?", (round_id,))
        if not row:
            return False
        mid = int(row["match_id"])
        self.db.execute("DELETE FROM rounds WHERE round_id = ?", (round_id,))
        cnt = self.db.fetch_one("SELECT COUNT(*) AS c FROM rounds WHERE match_id = ?", (mid,))
        if cnt and int(cnt["c"]) == 0:
            self.db.execute("DELETE FROM matches WHERE match_id = ?", (mid,))
        return True

    def clear_all(self) -> int:
        row = self.db.fetch_one("SELECT COUNT(*) AS c FROM rounds")
        n = int(row["c"]) if row else 0
        self.db.execute("DELETE FROM rounds")
        self.db.execute("DELETE FROM matches")
        return n


class StatisticsManager:
    def __init__(self, db: DatabaseManager) -> None:
        self.db = db

    @staticmethod
    def _pct(a: int, b: int) -> float:
        return round(a * 100.0 / b, 1) if b > 0 else 0.0

    def get_summary(self) -> dict[str, Any]:
        rows = self.db.fetch_all("SELECT * FROM rounds")
        total = len(rows)
        wins = losses = draws = 0
        xw = xl = xd = ow = ol = od = 0
        cg = cw = cl = cd = pvc = pvp = pvc_hw = 0
        diffs = {d: {"games": 0, "human_wins": 0, "computer_wins": 0, "draws": 0, "win_rate": 0.0} for d in DIFFICULTIES}

        for r in rows:
            w, m, d, hs = r["winner"], r["game_mode"], r["difficulty"], r["human_symbol"]
            if w == "X":
                xw += 1; ol += 1
            elif w == "O":
                ow += 1; xl += 1
            else:
                xd += 1; od += 1; draws += 1

            if m == "PvC":
                pvc += 1; cg += 1
                csym = GameLogic.opp(hs or "X")
                if w == "Draw":
                    cd += 1
                elif w == csym or r["result"] == "Loss":
                    cw += 1; losses += 1
                else:
                    cl += 1; wins += 1; pvc_hw += 1
                if d in diffs:
                    ds = diffs[d]; ds["games"] += 1
                    if w == "Draw":
                        ds["draws"] += 1
                    elif w == csym or r["result"] == "Loss":
                        ds["computer_wins"] += 1
                    else:
                        ds["human_wins"] += 1
            else:
                pvp += 1
                if w != "Draw":
                    wins += 1

        for ds in diffs.values():
            ds["win_rate"] = self._pct(ds["human_wins"], ds["games"])

        if total == 0:
            top_mode = "No games yet"
        elif pvc > pvp:
            top_mode = "Player vs Computer"
        elif pvp > pvc:
            top_mode = "Player vs Player"
        else:
            top_mode = "Equal (PvC & PvP)"

        win_pct = self._pct(pvc_hw, pvc) if (pvc > 0 and pvp == 0) else self._pct(wins, total)
        return {
            "total": total, "wins": wins, "losses": losses, "draws": draws,
            "win_pct": win_pct, "most_played": top_mode,
            "pvc_games": pvc, "pvp_games": pvp,
            "player_x": {"games": total, "wins": xw, "losses": xl, "draws": xd, "rate": self._pct(xw, total)},
            "player_o": {"games": total, "wins": ow, "losses": ol, "draws": od, "rate": self._pct(ow, total)},
            "computer": {"games": cg, "wins": cw, "losses": cl, "draws": cd, "rate": self._pct(cw, cg)},
            "difficulties": diffs,
        }

    def reset_statistics(self) -> int:
        row = self.db.fetch_one("SELECT COUNT(*) AS c FROM rounds")
        n = int(row["c"]) if row else 0
        self.db.execute("DELETE FROM rounds")
        self.db.execute("DELETE FROM matches")
        return n


class GameManager:
    def __init__(self, db: DatabaseManager, history: HistoryManager, ai: ComputerAI) -> None:
        self.db = db
        self.history = history
        self.ai = ai
        self.match_id: Optional[int] = None
        self.mode = "PvC"
        self.difficulty: Optional[str] = "Medium"
        self.human_sym: Optional[str] = "X"
        self.comp_sym: Optional[str] = "O"
        self.px_name = "Player X"
        self.po_name = "Computer"
        self.first_pref = "Human"
        self.round_no = 0
        self.starter = "X"
        self.turn = "X"
        self.board = GameLogic.empty_board()
        self.moves = 0
        self.status = "idle"
        self.winner: Optional[str] = None
        self.winner_name = ""
        self.result_label = ""
        self.win_line: Optional[tuple[int, int, int]] = None
        self.started_at = ""
        self.completed_at = ""
        self._perf = 0.0
        self.duration = 0.0
        self.last_round_id: Optional[int] = None
        self._saved = False
        self.scores = {"x_wins": 0, "o_wins": 0, "computer_wins": 0, "draws": 0, "rounds_played": 0}

    def start_new_match(self, mode: str, px: str = "Player X", po: str = "Player O",
                        human_sym: str = "X", difficulty: str = "Medium", first: str = "Human") -> None:
        self.mode = mode if mode in ("PvC", "PvP") else "PvC"
        self.first_pref = first
        if self.mode == "PvC":
            self.human_sym = human_sym if human_sym in ("X", "O") else "X"
            self.comp_sym = GameLogic.opp(self.human_sym)
            self.difficulty = difficulty if difficulty in DIFFICULTIES else "Medium"
            name = px.strip()[:24] or "Player"
            self.px_name, self.po_name = (
                (name, f"Computer ({self.difficulty})") if self.human_sym == "X"
                else (f"Computer ({self.difficulty})", name)
            )
        else:
            self.human_sym = self.comp_sym = self.difficulty = None
            self.px_name = px.strip()[:24] or "Player X"
            self.po_name = po.strip()[:24] or "Player O"
        self.scores = {"x_wins": 0, "o_wins": 0, "computer_wins": 0, "draws": 0, "rounds_played": 0}
        self.round_no = 0
        self.match_id = self.db.create_match(
            self.mode, self.px_name, self.po_name, self.human_sym, self.difficulty, now_str()
        )
        self._begin_round(advance=True)

    def _resolve_starter(self, n: int) -> str:
        p = self.first_pref
        if p == "Alternate":
            return "X" if n % 2 == 1 else "O"
        if p in ("X", "O"):
            return p
        if self.mode == "PvC":
            return self.comp_sym if (p == "Computer" and self.comp_sym) else (self.human_sym or "X")
        return "X"

    def _begin_round(self, advance: bool) -> None:
        if advance or self.round_no == 0:
            self.round_no += 1
        self.starter = self._resolve_starter(self.round_no)
        self.turn = self.starter
        self.board = GameLogic.empty_board()
        self.moves = 0
        self.status = "ongoing"
        self.winner = self.win_line = self.last_round_id = None
        self.winner_name = self.result_label = self.completed_at = ""
        self.started_at = now_str()
        self._perf = time.monotonic()
        self.duration = 0.0
        self._saved = False

    def next_round(self) -> None:
        if self.match_id is not None:
            self._begin_round(advance=self.status in ("win", "draw"))

    def restart_round(self) -> None:
        if self.match_id is not None:
            self._begin_round(advance=self.status in ("win", "draw"))

    def has_match(self) -> bool:
        return self.match_id is not None and self.status != "idle"

    def has_progress(self) -> bool:
        return self.match_id is not None and (self.scores["rounds_played"] > 0 or (self.status == "ongoing" and self.moves > 0))

    def has_unfinished_moves(self) -> bool:
        return self.status == "ongoing" and self.moves > 0

    def is_ai_turn(self) -> bool:
        return self.status == "ongoing" and self.mode == "PvC" and self.turn == self.comp_sym

    def name_of(self, sym: str) -> str:
        return self.px_name if sym == "X" else self.po_name

    def make_move(self, idx: int) -> dict[str, Any]:
        if self.status != "ongoing":
            return {"ok": False, "reason": "ended"}
        if not GameLogic.is_valid(self.board, idx):
            return {"ok": False, "reason": "occupied"}
        sym = self.turn
        self.board[idx] = sym
        self.moves += 1
        state, w, line = GameLogic.evaluate(self.board)
        if state == "win" and w:
            self._finalize("win", w, line)
            return {"ok": True, "sym": sym, "status": "win", "result": self.result_label}
        if state == "draw":
            self._finalize("draw", None, None)
            return {"ok": True, "sym": sym, "status": "draw", "result": "Draw"}
        self.turn = GameLogic.opp(sym)
        return {"ok": True, "sym": sym, "status": "ongoing"}

    def make_ai_move(self) -> Optional[dict[str, Any]]:
        if not self.is_ai_turn() or not self.comp_sym:
            return None
        return self.make_move(self.ai.choose_move(self.board, self.comp_sym, self.difficulty or "Medium"))

    def _finalize(self, state: str, winner: Optional[str], line: Optional[tuple[int, int, int]]) -> None:
        self.status, self.winner, self.win_line = state, winner, line
        self.completed_at = now_str()
        self.duration = round(max(0.0, time.monotonic() - self._perf), 2)
        if state == "draw":
            db_w, self.winner_name, self.result_label = "Draw", "Draw", "Draw"
            self.scores["draws"] += 1
        else:
            db_w = winner or "X"
            self.winner_name = self.name_of(db_w)
            self.scores["x_wins" if db_w == "X" else "o_wins"] += 1
            if self.mode == "PvC":
                if db_w == self.comp_sym:
                    self.scores["computer_wins"] += 1
                    self.result_label = "Loss"
                else:
                    self.result_label = "Win"
            else:
                self.result_label = f"{db_w} Win"
        self.scores["rounds_played"] += 1
        if not self._saved and self.match_id is not None:
            self._saved = True
            self.last_round_id = self.history.record_round(
                self.match_id, self.round_no, self.mode, self.px_name, self.po_name,
                self.human_sym, self.difficulty, self.starter, db_w, self.winner_name,
                self.result_label, GameLogic.ser_board(self.board), GameLogic.ser_line(line),
                self.moves, self.started_at, self.completed_at, self.duration,
            )


def rounded_rect(cv: tk.Canvas, x1: float, y1: float, x2: float, y2: float, r: float, **kw: Any) -> int:
    r = min(r, (x2 - x1) / 2, (y2 - y1) / 2)
    pts = [x1+r, y1, x2-r, y1, x2, y1, x2, y1+r, x2, y2-r, x2, y2,
           x2-r, y2, x1+r, y2, x1, y2, x1, y2-r, x1, y1+r, x1, y1]
    return cv.create_polygon(*pts, smooth=True, **kw)


class RoundedButton(tk.Canvas):
    def __init__(self, parent: tk.Widget, text: str, command: Callable[[], None],
                 w: int = 160, h: int = 42, r: int = 10, bg: str = THEME["purple"],
                 hover: str = THEME["purple_h"], fg: str = THEME["text"],
                 border: str = "", font: tuple[Any, ...] = (FONT, 10, "bold"),
                 pbg: Optional[str] = None) -> None:
        super().__init__(parent, width=w, height=h, bg=pbg or parent.cget("bg"),
                         highlightthickness=0, bd=0, cursor="hand2")
        self._cmd, self._bg, self._hover, self._fg, self._w, self._h = command, bg, hover, fg, w, h
        self._enabled = self._hov = False
        self._enabled = True
        self._rect = rounded_rect(self, 2, 2, w - 2, h - 2, r, fill=bg, outline=border or bg, width=1)
        self._txt = self.create_text(w / 2, h / 2, text=text, fill=fg, font=font)
        self.bind("<Enter>", lambda _e: self._set_hov(True))
        self.bind("<Leave>", lambda _e: self._set_hov(False))
        self.bind("<ButtonRelease-1>", self._release)

    def _set_hov(self, flag: bool) -> None:
        self._hov = flag
        if self._enabled:
            self.itemconfig(self._rect, fill=self._hover if flag else self._bg)

    def _release(self, e: tk.Event) -> None:
        if self._enabled and 0 <= e.x <= self._w and 0 <= e.y <= self._h:
            self._cmd()

    def set_enabled(self, flag: bool) -> None:
        self._enabled = flag
        self.config(cursor="hand2" if flag else "arrow")
        self.itemconfig(self._rect, fill=(self._hover if self._hov else self._bg) if flag else "#1E253D")
        self.itemconfig(self._txt, fill=self._fg if flag else THEME["dim"])


class BoardTile(tk.Canvas):
    def __init__(self, parent: tk.Widget, idx: int, size: int,
                 on_click: Callable[[int], None], on_hover: Callable[[int, bool], None]) -> None:
        super().__init__(parent, width=size, height=size, bg=THEME["bg_root"],
                         highlightthickness=0, bd=0, cursor="hand2")
        self._rect = rounded_rect(self, 3, 3, size - 3, size - 3, 15,
                                  fill=THEME["bg_cell"], outline=THEME["border"], width=2)
        self._sym = self.create_text(size / 2, size / 2, text="", fill=THEME["text"],
                                     font=(FONT, int(size * 0.42), "bold"))
        self.bind("<Button-1>", lambda _e: on_click(idx))
        self.bind("<Enter>", lambda _e: on_hover(idx, True))
        self.bind("<Leave>", lambda _e: on_hover(idx, False))

    def set_state(self, txt: str, fg: str, bg: str, bd: str, cur: str = "hand2", bw: int = 2) -> None:
        self.config(cursor=cur)
        self.itemconfig(self._rect, fill=bg, outline=bd, width=bw)
        self.itemconfig(self._sym, text=txt, fill=fg)


def mini_board(parent: tk.Widget, board: list[str],
               win_line: Optional[tuple[int, int, int]] = None,
               size: int = 198, bg: str = THEME["bg_card"]) -> tk.Canvas:
    cv = tk.Canvas(parent, width=size, height=size, bg=bg, highlightthickness=0, bd=0)
    gap = 6
    cell = (size - gap * 4) / 3
    for i in range(9):
        r, c = divmod(i, 3)
        x1, y1 = gap + c * (cell + gap), gap + r * (cell + gap)
        mark = board[i]
        is_w = win_line is not None and i in win_line
        fill, out = (THEME["bg_win"], THEME["win"]) if is_w else (THEME["bg_cell"], THEME["border"])
        col = THEME["win_txt"] if is_w else (THEME["cyan"] if mark == "X" else THEME["o_col"])
        rounded_rect(cv, x1, y1, x1 + cell, y1 + cell, 9, fill=fill, outline=out, width=2)
        if mark:
            cv.create_text(x1 + cell / 2, y1 + cell / 2, text=mark, fill=col,
                           font=(FONT, max(12, int(cell * 0.48)), "bold"))
    return cv


class MainApplication:
    def __init__(self, root: tk.Tk, db_path: Path | str = DB_PATH) -> None:
        self.root = root
        self.root.title("Tic Tac Toe")
        self.root.configure(bg=THEME["bg_root"])
        self.root.minsize(960, 670)

        self.db = DatabaseManager(db_path)
        self.settings = SettingsManager(self.db)
        self.history = HistoryManager(self.db)
        self.stats = StatisticsManager(self.db)
        self.ai = ComputerAI()
        self.gm = GameManager(self.db, self.history, self.ai)

        self.screen = "home"
        self.detail_id: Optional[int] = None
        self._ai_job: Optional[str] = None
        self._res_job: Optional[str] = None
        self._tiles: list[BoardTile] = []

        self._style_ttk()
        self.navbar = tk.Frame(self.root, bg=THEME["bg_nav"], height=56)
        self.navbar.pack_propagate(False)
        self._build_nav()
        self.body = tk.Frame(self.root, bg=THEME["bg_root"])
        self.body.pack(fill="both", expand=True)

        self.root.protocol("WM_DELETE_WINDOW", self._on_close)
        for d in range(1, 10):
            self.root.bind(str(d), lambda _e, i=d - 1: self._on_key(i))

        w, h = 1100, 740
        x = max((self.root.winfo_screenwidth() - w) // 2, 0)
        y = max((self.root.winfo_screenheight() - h) // 3, 0)
        self.root.geometry(f"{w}x{h}+{x}+{y}")
        self.show("home")

    def _style_ttk(self) -> None:
        st = ttk.Style()
        try:
            st.theme_use("clam")
        except tk.TclError:
            pass
        st.configure("T.Treeview", background=THEME["bg_card"], foreground=THEME["text"],
                     fieldbackground=THEME["bg_card"], borderwidth=0, rowheight=33, font=(FONT, 10))
        st.map("T.Treeview", background=[("selected", THEME["purple"])], foreground=[("selected", THEME["text"])])
        st.configure("T.Treeview.Heading", background=THEME["bg_alt"], foreground=THEME["cyan"],
                     borderwidth=0, relief="flat", padding=(6, 8), font=(FONT, 10, "bold"))
        st.configure("T.Vertical.TScrollbar", background=THEME["bg_alt"], troughcolor=THEME["bg_card"],
                     bordercolor=THEME["bg_card"], arrowcolor=THEME["muted"])
        self.root.option_add("*TCombobox*Listbox.background", THEME["bg_card"])
        self.root.option_add("*TCombobox*Listbox.foreground", THEME["text"])
        self.root.option_add("*TCombobox*Listbox.selectBackground", THEME["purple"])
        st.configure("T.TCombobox", fieldbackground=THEME["bg_input"], background=THEME["bg_alt"],
                     foreground=THEME["text"], arrowcolor=THEME["cyan"], bordercolor=THEME["border"], padding=4)
        st.map("T.TCombobox", fieldbackground=[("readonly", THEME["bg_input"])],
               foreground=[("readonly", THEME["text"])])

    def _build_nav(self) -> None:
        row = tk.Frame(self.navbar, bg=THEME["bg_nav"], padx=26)
        row.pack(fill="both", expand=True)
        brand = tk.Label(row, text="TIC TAC TOE", font=(FONT, 15, "bold"),
                         fg=THEME["cyan"], bg=THEME["bg_nav"], cursor="hand2")
        brand.pack(side="left")
        brand.bind("<Button-1>", lambda _e: self.show("home"))
        right = tk.Frame(row, bg=THEME["bg_nav"])
        right.pack(side="right")
        self._nav_lbls: dict[str, tk.Label] = {}
        for key, label in (("home", "Home"), ("modes", "Game Modes"),
                           ("history", "History"), ("stats", "Statistics"), ("settings", "Settings")):
            lb = tk.Label(right, text=label, font=(FONT, 10, "bold"),
                          fg=THEME["muted"], bg=THEME["bg_nav"], padx=11, cursor="hand2")
            lb.pack(side="left")
            lb.bind("<Button-1>", lambda _e, k=key: self.show(k))
            self._nav_lbls[key] = lb
        tk.Frame(self.navbar, bg=THEME["border"], height=1).pack(side="bottom", fill="x")

    def _cancel_timers(self) -> None:
        for attr in ("_ai_job", "_res_job"):
            job = getattr(self, attr)
            if job:
                try:
                    self.root.after_cancel(job)
                except tk.TclError:
                    pass
                setattr(self, attr, None)

    def _on_key(self, idx: int) -> None:
        if self.screen == "board" and not self.gm.is_ai_turn():
            self._click_cell(idx)

    def _on_close(self) -> None:
        if self.gm.has_unfinished_moves():
            if not messagebox.askyesno("Exit", "A round is in progress. Exit without saving it?", parent=self.root):
                return
        self._cancel_timers()
        self.db.close()
        self.root.destroy()

    def _snd(self, kind: str) -> None:
        play_sound(self.root, self.settings.get_bool("sound_enabled"), kind)

    def show(self, screen: str) -> None:
        self._cancel_timers()
        self.screen = screen
        for w in self.body.winfo_children():
            w.destroy()
        if screen == "home":
            self.navbar.pack_forget()
            self._home()
            return
        self.navbar.pack(side="top", fill="x", before=self.body)
        for k, lb in self._nav_lbls.items():
            lb.config(fg=THEME["cyan"] if k == screen else THEME["muted"])
        {"modes": self._modes, "board": self._board, "result": self._result,
         "history": self._history, "details": self._details, "stats": self._stats,
         "settings": self._settings}.get(screen, self._home)()

    def _quick_play(self) -> None:
        if not self.gm.has_match():
            p = self.settings.get_all()
            self.gm.start_new_match("PvC", p["player_x_name"], p["player_o_name"],
                                    p["human_symbol"], p["default_difficulty"], p["first_player"])
        self.show("board")

    def _home(self) -> None:
        box = tk.Frame(self.body, bg=THEME["bg_root"])
        box.place(relx=0.5, rely=0.5, anchor="center")
        mini_board(box, ["X", "", "O", "", "X", "", "O", "", "X"], (0, 4, 8), 104, THEME["bg_root"]).pack(pady=(0, 12))
        tk.Label(box, text="TIC TAC TOE", font=(FONT, 40, "bold"), fg=THEME["text"], bg=THEME["bg_root"]).pack()
        tk.Label(box, text="Classic Strategy  ·  Smart AI  ·  Match History", font=(FONT, 11),
                 fg=THEME["cyan"], bg=THEME["bg_root"]).pack(pady=(4, 24))
        g = tk.Frame(box, bg=THEME["bg_root"])
        g.pack()
        RoundedButton(g, "Resume Match" if self.gm.has_match() else "Play Game", self._quick_play,
                      w=250, h=46, bg=THEME["purple"], hover=THEME["purple_h"], font=(FONT, 12, "bold"),
                      pbg=THEME["bg_root"]).grid(row=0, column=0, columnspan=2, pady=(0, 10))
        items = [("Game Modes", lambda: self.show("modes"), THEME["blue"], THEME["blue_h"]),
                 ("Game History", lambda: self.show("history"), THEME["bg_card"], THEME["bg_alt"]),
                 ("Statistics", lambda: self.show("stats"), THEME["bg_card"], THEME["bg_alt"]),
                 ("Settings", lambda: self.show("settings"), THEME["bg_card"], THEME["bg_alt"])]
        for i, (lbl, cmd, bg, hov) in enumerate(items):
            r, c = divmod(i, 2)
            RoundedButton(g, lbl, cmd, w=182, h=42, bg=bg, hover=hov,
                          border=THEME["border"] if bg == THEME["bg_card"] else bg,
                          pbg=THEME["bg_root"]).grid(row=r + 1, column=c, padx=6, pady=6)
        RoundedButton(g, "Exit", self._on_close, w=150, h=38, bg=THEME["bg_card"], hover=THEME["danger_bg"],
                      fg=THEME["muted"], border=THEME["border"], pbg=THEME["bg_root"]
                      ).grid(row=3, column=0, columnspan=2, pady=(12, 0))
        n = self.stats.get_summary()["total"]
        tk.Label(box, text=f"{n} completed rounds saved in SQLite" if n else "Ready for Round 1",
                 font=(FONT, 9), fg=THEME["dim"], bg=THEME["bg_root"]).pack(pady=(16, 0))

    def _modes(self) -> None:
        p = self.settings.get_all()
        out = tk.Frame(self.body, bg=THEME["bg_root"], padx=40, pady=26)
        out.pack(fill="both", expand=True)
        tk.Label(out, text="Game Modes", font=(FONT, 24, "bold"), fg=THEME["text"], bg=THEME["bg_root"]).pack(anchor="w")
        tk.Label(out, text="Choose Player vs Computer or Player vs Player.", font=(FONT, 11),
                 fg=THEME["muted"], bg=THEME["bg_root"]).pack(anchor="w", pady=(2, 18))

        mode_v = tk.StringVar(value="PvC")
        hsym_v = tk.StringVar(value=p["human_symbol"])
        diff_v = tk.StringVar(value=p["default_difficulty"])
        first_v = tk.StringVar(value=p["first_player"])
        name_v = tk.StringVar(value=p["player_x_name"])
        px_v = tk.StringVar(value=p["player_x_name"])
        po_v = tk.StringVar(value=p["player_o_name"])

        cards = tk.Frame(out, bg=THEME["bg_root"])
        cards.pack(fill="x", pady=(0, 18))
        cards.grid_columnconfigure((0, 1), weight=1, uniform="m")
        c_pvc = tk.Frame(cards, bg=THEME["bg_card"], highlightthickness=2, highlightbackground=THEME["purple"], padx=20, pady=18, cursor="hand2")
        c_pvp = tk.Frame(cards, bg=THEME["bg_card"], highlightthickness=2, highlightbackground=THEME["border"], padx=20, pady=18, cursor="hand2")
        c_pvc.grid(row=0, column=0, sticky="nsew", padx=(0, 10))
        c_pvp.grid(row=0, column=1, sticky="nsew", padx=(10, 0))
        tk.Label(c_pvc, text="Player vs Computer", font=(FONT, 15, "bold"), fg=THEME["cyan"], bg=THEME["bg_card"]).pack(anchor="w")
        tk.Label(c_pvc, text="Easy (random), Medium (tactical), or Hard (Minimax).", font=(FONT, 10), fg=THEME["muted"], bg=THEME["bg_card"]).pack(anchor="w", pady=(3, 0))
        tk.Label(c_pvp, text="Player vs Player", font=(FONT, 15, "bold"), fg=THEME["o_col"], bg=THEME["bg_card"]).pack(anchor="w")
        tk.Label(c_pvp, text="Two human players alternate turns on this device.", font=(FONT, 10), fg=THEME["muted"], bg=THEME["bg_card"]).pack(anchor="w", pady=(3, 0))

        opts = tk.Frame(out, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=24, pady=20)
        opts.pack(fill="x", pady=(0, 20))

        def pick(m: str) -> None:
            mode_v.set(m)
            c_pvc.config(highlightbackground=THEME["purple"] if m == "PvC" else THEME["border"])
            c_pvp.config(highlightbackground=THEME["purple"] if m == "PvP" else THEME["border"])
            for w in opts.winfo_children():
                w.destroy()
            g = tk.Frame(opts, bg=THEME["bg_card"])
            g.pack(fill="x")
            g.grid_columnconfigure((0, 1), weight=1, uniform="o")
            if m == "PvC":
                tk.Label(g, text="Your Name", font=(FONT, 10, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).grid(row=0, column=0, sticky="w")
                tk.Entry(g, textvariable=name_v, bg=THEME["bg_input"], fg=THEME["text"], insertbackground=THEME["cyan"], relief="flat",
                         font=(FONT, 11), highlightthickness=1, highlightbackground=THEME["border"]).grid(row=1, column=0, sticky="ew", padx=(0, 20), pady=(5, 14), ipady=5)
                tk.Label(g, text="Difficulty", font=(FONT, 10, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).grid(row=0, column=1, sticky="w")
                ttk.Combobox(g, textvariable=diff_v, values=DIFFICULTIES, state="readonly", style="T.TCombobox").grid(row=1, column=1, sticky="ew", pady=(5, 14))
                tk.Label(g, text="Your Symbol", font=(FONT, 10, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).grid(row=2, column=0, sticky="w")
                sf = tk.Frame(g, bg=THEME["bg_card"]); sf.grid(row=3, column=0, sticky="w", pady=(5, 0))
                for s, col in (("X", THEME["cyan"]), ("O", THEME["o_col"])):
                    tk.Radiobutton(sf, text=f"Play as {s}", variable=hsym_v, value=s, bg=THEME["bg_card"], fg=col,
                                   selectcolor=THEME["bg_input"], activebackground=THEME["bg_card"], font=(FONT, 11, "bold")).pack(side="left", padx=(0, 16))
                tk.Label(g, text="Who Plays First", font=(FONT, 10, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).grid(row=2, column=1, sticky="w")
                if first_v.get() not in ("Human", "Computer", "Alternate", "X", "O"):
                    first_v.set("Human")
                ttk.Combobox(g, textvariable=first_v, values=("Human", "Computer", "Alternate", "X", "O"), state="readonly", style="T.TCombobox").grid(row=3, column=1, sticky="ew", pady=(5, 0))
            else:
                tk.Label(g, text="Player X Name", font=(FONT, 10, "bold"), fg=THEME["cyan"], bg=THEME["bg_card"]).grid(row=0, column=0, sticky="w")
                tk.Entry(g, textvariable=px_v, bg=THEME["bg_input"], fg=THEME["text"], insertbackground=THEME["cyan"], relief="flat",
                         font=(FONT, 11), highlightthickness=1, highlightbackground=THEME["border"]).grid(row=1, column=0, sticky="ew", padx=(0, 20), pady=(5, 14), ipady=5)
                tk.Label(g, text="Player O Name", font=(FONT, 10, "bold"), fg=THEME["o_col"], bg=THEME["bg_card"]).grid(row=0, column=1, sticky="w")
                tk.Entry(g, textvariable=po_v, bg=THEME["bg_input"], fg=THEME["text"], insertbackground=THEME["o_col"], relief="flat",
                         font=(FONT, 11), highlightthickness=1, highlightbackground=THEME["border"]).grid(row=1, column=1, sticky="ew", pady=(5, 14), ipady=5)
                tk.Label(g, text="Who Plays First", font=(FONT, 10, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).grid(row=2, column=0, sticky="w")
                if first_v.get() not in ("X", "O", "Alternate"):
                    first_v.set("X")
                ttk.Combobox(g, textvariable=first_v, values=("X", "O", "Alternate"), state="readonly", style="T.TCombobox").grid(row=3, column=0, sticky="ew", padx=(0, 20), pady=(5, 0))

        for w in (c_pvc, *c_pvc.winfo_children()):
            w.bind("<Button-1>", lambda _e: pick("PvC"))
        for w in (c_pvp, *c_pvp.winfo_children()):
            w.bind("<Button-1>", lambda _e: pick("PvP"))
        pick("PvC")

        def start() -> None:
            if self.gm.has_progress() and not messagebox.askyesno("New Match", "Reset the ongoing match score and start a new match?", parent=self.root):
                return
            if mode_v.get() == "PvC":
                self.gm.start_new_match("PvC", name_v.get(), "Computer", hsym_v.get(), diff_v.get(), first_v.get())
            else:
                self.gm.start_new_match("PvP", px_v.get(), po_v.get(), first=first_v.get())
            self.show("board")

        row = tk.Frame(out, bg=THEME["bg_root"])
        row.pack(fill="x")
        RoundedButton(row, "Start Match", start, w=190, h=44, bg=THEME["purple"], hover=THEME["purple_h"],
                      font=(FONT, 11, "bold"), pbg=THEME["bg_root"]).pack(side="left")
        RoundedButton(row, "Back", lambda: self.show("home"), w=120, h=44, bg=THEME["bg_card"],
                      hover=THEME["bg_alt"], border=THEME["border"], pbg=THEME["bg_root"]).pack(side="left", padx=(10, 0))

    def _board(self) -> None:
        if not self.gm.has_match():
            self._quick_play()
            return
        out = tk.Frame(self.body, bg=THEME["bg_root"], padx=30, pady=18)
        out.pack(fill="both", expand=True)
        out.grid_columnconfigure(0, weight=3)
        out.grid_columnconfigure(1, weight=2)

        left = tk.Frame(out, bg=THEME["bg_root"])
        left.grid(row=0, column=0, sticky="nsew", padx=(0, 18))
        hr = tk.Frame(left, bg=THEME["bg_root"]); hr.pack(fill="x", pady=(0, 8))
        tk.Label(hr, text=f"Round {self.gm.round_no}", font=(FONT, 24, "bold"), fg=THEME["text"], bg=THEME["bg_root"]).pack(side="left")
        sub = MODE_LABELS[self.gm.mode] + (f"  ·  {self.gm.difficulty}" if self.gm.difficulty else "")
        tk.Label(hr, text=sub, font=(FONT, 11, "bold"), fg=THEME["cyan"], bg=THEME["bg_root"]).pack(side="right", pady=(8, 0))

        self._st_frame = tk.Frame(left, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], pady=9, padx=12)
        self._st_frame.pack(fill="x", pady=(0, 12))
        self._st_lbl = tk.Label(self._st_frame, text="", font=(FONT, 12, "bold"), fg=THEME["text"], bg=THEME["bg_card"])
        self._st_lbl.pack()

        grid = tk.Frame(left, bg=THEME["bg_root"]); grid.pack(pady=(2, 14))
        self._tiles = []
        for i in range(9):
            r, c = divmod(i, 3)
            t = BoardTile(grid, i, 132, self._click_cell, self._hover_cell)
            t.grid(row=r, column=c, padx=5, pady=5)
            self._tiles.append(t)

        ctr = tk.Frame(left, bg=THEME["bg_root"]); ctr.pack()
        self._next_btn = RoundedButton(ctr, "Next Round", self._next_round, w=134, h=40, bg=THEME["purple"], hover=THEME["purple_h"], pbg=THEME["bg_root"])
        self._next_btn.grid(row=0, column=0, padx=4)
        RoundedButton(ctr, "Restart Round", self._restart_round, w=134, h=40, bg=THEME["bg_card"], hover=THEME["bg_alt"], border=THEME["border"], pbg=THEME["bg_root"]).grid(row=0, column=1, padx=4)
        RoundedButton(ctr, "New Match", self._new_match, w=126, h=40, bg=THEME["blue"], hover=THEME["blue_h"], pbg=THEME["bg_root"]).grid(row=0, column=2, padx=4)
        self._res_btn = RoundedButton(left, "View Result", lambda: self.show("result"), w=160, h=34, bg=THEME["bg_card"], hover=THEME["bg_alt"], fg=THEME["win_txt"], border=THEME["win"], pbg=THEME["bg_root"])

        right = tk.Frame(out, bg=THEME["bg_root"])
        right.grid(row=0, column=1, sticky="nsew", padx=(8, 0), pady=(6, 0))
        mc = tk.Frame(right, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=18, pady=16)
        mc.pack(fill="x", pady=(0, 12))
        tk.Label(mc, text="Current Match Score", font=(FONT, 10, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).pack()
        self._score_lbl = tk.Label(mc, text="0  —  0", font=(FONT, 28, "bold"), fg=THEME["text"], bg=THEME["bg_card"])
        self._score_lbl.pack(pady=4)
        tk.Label(mc, text=f"{self.gm.px_name} (X) vs {self.gm.po_name} (O)", font=(FONT, 9), fg=THEME["dim"], bg=THEME["bg_card"]).pack()

        mg = tk.Frame(right, bg=THEME["bg_root"]); mg.pack(fill="x", pady=(0, 12))
        mg.grid_columnconfigure((0, 1), weight=1, uniform="sc")
        self._scards: dict[str, tuple[tk.Frame, tk.Label, tk.Label]] = {}
        specs = [("x_wins", f"Player X", THEME["cyan"]), ("o_wins", "Player O", THEME["o_col"]),
                 ("computer_wins", "Computer Wins", THEME["purple"]), ("draws", "Draws", THEME["muted"]),
                 ("rounds_played", "Rounds Played", THEME["blue"]), ("moves", "Moves", THEME["win_txt"])]
        for i, (k, ttl, col) in enumerate(specs):
            r, c = divmod(i, 2)
            fr = tk.Frame(mg, bg=THEME["bg_card"], highlightthickness=2 if k in ("x_wins", "o_wins") else 1,
                          highlightbackground=THEME["border"], padx=10, pady=10)
            fr.grid(row=r, column=c, sticky="ew", padx=(0, 5) if c == 0 else (5, 0), pady=5)
            tk.Label(fr, text=ttl, font=(FONT, 9, "bold"), fg=col, bg=THEME["bg_card"]).pack()
            vl = tk.Label(fr, text="0", font=(FONT, 20, "bold"), fg=THEME["text"], bg=THEME["bg_card"]); vl.pack()
            sl = tk.Label(fr, text="", font=(FONT, 8), fg=THEME["dim"], bg=THEME["bg_card"]); sl.pack()
            self._scards[k] = (fr, vl, sl)

        self._refresh_board()
        self._schedule_ai()

    def _refresh_board(self) -> None:
        gm = self.gm
        for i, t in enumerate(self._tiles):
            m = gm.board[i]
            is_w = gm.win_line is not None and i in gm.win_line
            if is_w:
                t.set_state(m, THEME["win_txt"], THEME["bg_win"], THEME["win"], "arrow", 3)
            elif gm.status != "ongoing":
                fg = THEME["dim"] if gm.win_line else (THEME["cyan"] if m == "X" else THEME["o_col"])
                t.set_state(m, fg, THEME["bg_dim"], "#1E2947", "arrow")
            elif m in ("X", "O"):
                t.set_state(m, THEME["cyan"] if m == "X" else THEME["o_col"], THEME["bg_cell"], THEME["border"], "arrow")
            else:
                t.set_state("", THEME["text"], THEME["bg_cell"], THEME["border"], "arrow" if gm.is_ai_turn() else "hand2")

        if gm.status == "win":
            self._st_frame.config(highlightbackground=THEME["win"])
            self._st_lbl.config(text=f"{gm.winner_name} ({gm.winner}) wins Round {gm.round_no}!", fg=THEME["win_txt"])
            self._next_btn.set_enabled(True); self._res_btn.pack(pady=(8, 0))
        elif gm.status == "draw":
            self._st_frame.config(highlightbackground=THEME["border_hi"])
            self._st_lbl.config(text=f"Round {gm.round_no} ended in a Draw!", fg=THEME["text"])
            self._next_btn.set_enabled(True); self._res_btn.pack(pady=(8, 0))
        else:
            self._next_btn.set_enabled(False); self._res_btn.pack_forget()
            col = THEME["cyan"] if gm.turn == "X" else THEME["o_col"]
            msg = f"{gm.name_of(gm.turn)} is thinking..." if gm.is_ai_turn() else f"{gm.name_of(gm.turn)} ({gm.turn}) — Your Turn"
            self._st_frame.config(highlightbackground=col)
            self._st_lbl.config(text=msg, fg=col)

        self._score_lbl.config(text=f"{gm.scores['x_wins']}  —  {gm.scores['o_wins']}")
        for k, (fr, vl, sl) in self._scards.items():
            if k == "moves":
                vl.config(text=str(gm.moves)); sl.config(text="of 9")
            else:
                vl.config(text=str(gm.scores[k]))
                if k in ("x_wins", "o_wins"):
                    sym = "X" if k == "x_wins" else "O"
                    act = gm.status == "ongoing" and gm.turn == sym
                    won = gm.status == "win" and gm.winner == sym
                    col = THEME["win"] if won else ((THEME["cyan"] if sym == "X" else THEME["o_col"]) if act else THEME["border"])
                    fr.config(highlightbackground=col)
                    sl.config(text="Winner!" if won else ("Active" if act else "Waiting"), fg=col if (won or act) else THEME["dim"])

    def _hover_cell(self, idx: int, enter: bool) -> None:
        gm = self.gm
        if gm.status != "ongoing" or gm.is_ai_turn() or not GameLogic.is_valid(gm.board, idx):
            return
        if enter:
            self._tiles[idx].set_state(gm.turn, THEME["x_dim"] if gm.turn == "X" else THEME["o_dim"],
                                       THEME["bg_hover"], THEME["cyan"] if gm.turn == "X" else THEME["o_col"])
        else:
            self._tiles[idx].set_state("", THEME["text"], THEME["bg_cell"], THEME["border"])

    def _click_cell(self, idx: int) -> None:
        if self.gm.status != "ongoing" or self.gm.is_ai_turn():
            return
        res = self.gm.make_move(idx)
        if not res["ok"]:
            if res["reason"] == "occupied":
                self._snd("err")
                self._st_frame.config(highlightbackground=THEME["amber"])
                self._st_lbl.config(text="Square already occupied — pick an empty one!", fg=THEME["amber"])
            return
        self._after_move(res)

    def _after_move(self, res: dict[str, Any]) -> None:
        if res["status"] == "win":
            self._snd("loss" if res["result"] == "Loss" else "win")
            self._refresh_board()
            rn = self.gm.round_no
            self._res_job = self.root.after(900, lambda: self.show("result") if self.screen == "board" and self.gm.round_no == rn and self.gm.status in ("win", "draw") else None)
        elif res["status"] == "draw":
            self._snd("draw"); self._refresh_board()
            rn = self.gm.round_no
            self._res_job = self.root.after(900, lambda: self.show("result") if self.screen == "board" and self.gm.round_no == rn and self.gm.status == "draw" else None)
        else:
            self._snd("x" if res["sym"] == "X" else "o")
            self._refresh_board(); self._schedule_ai()

    def _schedule_ai(self) -> None:
        if not self.gm.is_ai_turn():
            return
        rn, mv = self.gm.round_no, self.gm.moves
        def go() -> None:
            self._ai_job = None
            if self.screen == "board" and self.gm.round_no == rn and self.gm.moves == mv and self.gm.is_ai_turn():
                r = self.gm.make_ai_move()
                if r and r["ok"]:
                    self._after_move(r)
        self._ai_job = self.root.after(400, go)

    def _next_round(self) -> None:
        if self.gm.status in ("win", "draw"):
            self._cancel_timers(); self.gm.next_round(); self._refresh_board(); self._schedule_ai()

    def _restart_round(self) -> None:
        if self.gm.has_unfinished_moves() and not messagebox.askyesno("Restart Round", "Restart this round? Unfinished moves will not be saved.", parent=self.root):
            return
        self._cancel_timers(); self.gm.restart_round(); self.show("board")

    def _new_match(self) -> None:
        if self.gm.has_progress() and not messagebox.askyesno("New Match", "Reset the current match score and start a new match?", parent=self.root):
            return
        self._cancel_timers()
        human = self.gm.px_name if (self.gm.mode == "PvP" or self.gm.human_sym == "X") else self.gm.po_name
        self.gm.start_new_match(self.gm.mode, human, self.gm.po_name, self.gm.human_sym or "X", self.gm.difficulty or "Medium", self.gm.first_pref)
        self.show("board")

    def _result(self) -> None:
        gm = self.gm
        if gm.status not in ("win", "draw"):
            self.show("board"); return
        card = tk.Frame(self.body, bg=THEME["bg_card"], highlightthickness=2,
                        highlightbackground=THEME["win"] if gm.status == "win" and gm.result_label != "Loss" else (THEME["danger"] if gm.result_label == "Loss" else THEME["border_hi"]),
                        padx=34, pady=28)
        card.place(relx=0.5, rely=0.5, anchor="center")
        title = "IT'S A DRAW!" if gm.status == "draw" else f"{gm.winner_name.upper()} WINS!"
        col = THEME["text"] if gm.status == "draw" else (THEME["o_col"] if gm.result_label == "Loss" else THEME["win_txt"])
        tk.Label(card, text=title, font=(FONT, 26, "bold"), fg=col, bg=THEME["bg_card"]).pack()
        tk.Label(card, text=f"Round {gm.round_no}  ·  {gm.moves} moves  ·  {fmt_dur(gm.duration)}", font=(FONT, 11), fg=THEME["muted"], bg=THEME["bg_card"]).pack(pady=(4, 18))
        mid = tk.Frame(card, bg=THEME["bg_card"]); mid.pack(pady=(0, 20))
        mini_board(mid, gm.board, gm.win_line, 196, THEME["bg_card"]).grid(row=0, column=0, padx=(0, 24))
        info = tk.Frame(mid, bg=THEME["bg_card"]); info.grid(row=0, column=1, sticky="w")
        for i, (k, v) in enumerate([("Round ID", f"#{gm.last_round_id}"), ("Mode", MODE_LABELS[gm.mode]),
                                    ("Difficulty", gm.difficulty or "—"), ("Result", gm.result_label),
                                    ("Match Score", f"{gm.scores['x_wins']} : {gm.scores['o_wins']}")]):
            tk.Label(info, text=k, font=(FONT, 10), fg=THEME["dim"], bg=THEME["bg_card"]).grid(row=i, column=0, sticky="w", pady=4, padx=(0, 16))
            tk.Label(info, text=v, font=(FONT, 10, "bold"), fg=THEME["text"], bg=THEME["bg_card"]).grid(row=i, column=1, sticky="w", pady=4)
        btns = tk.Frame(card, bg=THEME["bg_card"]); btns.pack()
        RoundedButton(btns, "Next Round", lambda: (gm.next_round(), self.show("board")), w=140, h=42, bg=THEME["purple"], hover=THEME["purple_h"], pbg=THEME["bg_card"]).grid(row=0, column=0, padx=5)
        if gm.last_round_id:
            RoundedButton(btns, "Round Details", lambda: self._open_detail(gm.last_round_id or 0), w=136, h=42, bg=THEME["blue"], hover=THEME["blue_h"], pbg=THEME["bg_card"]).grid(row=0, column=1, padx=5)
        RoundedButton(btns, "History", lambda: self.show("history"), w=110, h=42, bg=THEME["bg_alt"], hover=THEME["border"], border=THEME["border"], pbg=THEME["bg_card"]).grid(row=0, column=2, padx=5)
        RoundedButton(btns, "Home", lambda: self.show("home"), w=100, h=42, bg=THEME["bg_alt"], hover=THEME["border"], border=THEME["border"], pbg=THEME["bg_card"]).grid(row=0, column=3, padx=5)

    def _history(self) -> None:
        out = tk.Frame(self.body, bg=THEME["bg_root"], padx=30, pady=20)
        out.pack(fill="both", expand=True)
        hd = tk.Frame(out, bg=THEME["bg_root"]); hd.pack(fill="x", pady=(0, 12))
        tk.Label(hd, text="Game History", font=(FONT, 24, "bold"), fg=THEME["text"], bg=THEME["bg_root"]).pack(side="left")
        cnt = tk.Label(hd, text="", font=(FONT, 10), fg=THEME["muted"], bg=THEME["bg_root"]); cnt.pack(side="right", pady=(8, 0))

        bar = tk.Frame(out, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=12, pady=10)
        bar.pack(fill="x", pady=(0, 12))
        mv, rv, sv, qv = tk.StringVar(value="All"), tk.StringVar(value="All"), tk.StringVar(value="Newest"), tk.StringVar()
        for lbl, var, vals, w in (("Mode:", mv, ("All", "PvC", "PvP"), 6),
                                  ("Result:", rv, ("All", "Wins", "Losses", "Draws", "X Wins", "O Wins"), 8),
                                  ("Sort:", sv, ("Newest", "Oldest"), 7)):
            tk.Label(bar, text=lbl, font=(FONT, 9, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).pack(side="left")
            cb = ttk.Combobox(bar, textvariable=var, values=vals, state="readonly", width=w, style="T.TCombobox")
            cb.pack(side="left", padx=(5, 12))
            cb.bind("<<ComboboxSelected>>", lambda _e: load())
        tk.Label(bar, text="Search:", font=(FONT, 9, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).pack(side="left")
        se = tk.Entry(bar, textvariable=qv, width=20, bg=THEME["bg_input"], fg=THEME["text"], insertbackground=THEME["cyan"],
                      relief="flat", font=(FONT, 10), highlightthickness=1, highlightbackground=THEME["border"])
        se.pack(side="left", padx=(5, 0), ipady=3)
        se.bind("<KeyRelease>", lambda _e: load())

        tf = tk.Frame(out, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"])
        tf.pack(fill="both", expand=True, pady=(0, 12))
        cols = ("id", "date", "mode", "players", "winner", "result", "moves", "dur")
        tree = ttk.Treeview(tf, columns=cols, show="headings", style="T.Treeview", selectmode="browse")
        for c, t, w, a in (("id", "Round ID", 78, "center"), ("date", "Date", 148, "center"),
                           ("mode", "Game Mode", 122, "center"), ("players", "Players", 240, "w"),
                           ("winner", "Winner", 130, "center"), ("result", "Result", 82, "center"),
                           ("moves", "Moves", 66, "center"), ("dur", "Duration", 82, "center")):
            tree.heading(c, text=t); tree.column(c, width=w, anchor=a)
        sb = ttk.Scrollbar(tf, orient="vertical", command=tree.yview, style="T.Vertical.TScrollbar")
        tree.configure(yscrollcommand=sb.set)
        tree.pack(side="left", fill="both", expand=True); sb.pack(side="right", fill="y")

        def load() -> None:
            for item in tree.get_children():
                tree.delete(item)
            rows = self.history.get_rounds(mv.get(), rv.get(), qv.get(), sv.get())
            cnt.config(text=f"{len(rows)} record{'s' if len(rows) != 1 else ''}")
            for r in rows:
                md = f"PvC ({r['difficulty']})" if r["game_mode"] == "PvC" and r["difficulty"] else r["game_mode"]
                wn = "Draw" if r["winner"] == "Draw" else f"{r['winner_name']} ({r['winner']})"
                tree.insert("", "end", iid=str(r["round_id"]), values=(
                    f"#{r['round_id']}", r["completed_at"], md, f"{r['player_x_name']} vs {r['player_o_name']}",
                    wn, r["result"], r["moves_count"], fmt_dur(r["duration_seconds"])))

        def sel() -> Optional[int]:
            s = tree.selection()
            return int(s[0]) if s else None

        def view() -> None:
            rid = sel()
            if rid is None:
                messagebox.showinfo("History", "Select a round first.", parent=self.root); return
            self._open_detail(rid)

        def delete() -> None:
            rid = sel()
            if rid is None:
                messagebox.showinfo("History", "Select a record to delete.", parent=self.root); return
            if messagebox.askyesno("Delete Record", f"Delete Round #{rid} permanently?", parent=self.root):
                self.history.delete_round(rid); load()

        def clear() -> None:
            if not self.history.get_rounds():
                messagebox.showinfo("History", "History is already empty.", parent=self.root); return
            if messagebox.askyesno("Clear History", "Delete ALL saved game history and statistics?", parent=self.root):
                self.history.clear_all(); load()

        tree.bind("<Double-1>", lambda _e: view())
        act = tk.Frame(out, bg=THEME["bg_root"]); act.pack(fill="x")
        RoundedButton(act, "View Details", view, w=136, h=40, bg=THEME["purple"], hover=THEME["purple_h"], pbg=THEME["bg_root"]).pack(side="left")
        RoundedButton(act, "Delete Selected", delete, w=146, h=40, bg=THEME["bg_card"], hover=THEME["danger_bg"], fg=THEME["danger"], border=THEME["danger"], pbg=THEME["bg_root"]).pack(side="left", padx=(10, 0))
        RoundedButton(act, "Clear All History", clear, w=150, h=40, bg=THEME["bg_card"], hover=THEME["danger"], border=THEME["border"], pbg=THEME["bg_root"]).pack(side="right")
        load()

    def _open_detail(self, rid: int) -> None:
        self.detail_id = rid
        self.show("details")

    def _details(self) -> None:
        rec = self.history.get_round(self.detail_id) if self.detail_id else None
        if not rec:
            self.show("history"); return
        out = tk.Frame(self.body, bg=THEME["bg_root"], padx=40, pady=24); out.pack(fill="both", expand=True)
        tk.Label(out, text=f"Round Details  ·  #{rec['round_id']}", font=(FONT, 24, "bold"), fg=THEME["text"], bg=THEME["bg_root"]).pack(anchor="w", pady=(0, 16))
        body = tk.Frame(out, bg=THEME["bg_root"]); body.pack(fill="both", expand=True)
        body.grid_columnconfigure(0, weight=3); body.grid_columnconfigure(1, weight=2)
        ic = tk.Frame(body, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=24, pady=20)
        ic.grid(row=0, column=0, sticky="nsew", padx=(0, 14))
        for i, (k, v) in enumerate([
            ("Round ID", f"#{rec['round_id']}"), ("Match ID", f"#{rec['match_id']}"),
            ("Round Number", f"Round {rec['round_number']}"), ("Game Mode", MODE_LABELS.get(rec["game_mode"], rec["game_mode"])),
            ("Difficulty", rec["difficulty"] or "—"), ("Player X", rec["player_x_name"]),
            ("Player O / Computer", rec["player_o_name"]), ("First Player", rec["first_player"]),
            ("Winner", "Draw" if rec["winner"] == "Draw" else f"{rec['winner_name']} ({rec['winner']})"),
            ("Result", rec["result"]), ("Moves Played", str(rec["moves_count"])),
            ("Start Time", rec["started_at"]), ("Completed At", rec["completed_at"]),
            ("Duration", f"{fmt_dur(rec['duration_seconds'])} ({rec['duration_seconds']:.2f}s)"),
        ]):
            tk.Label(ic, text=k, font=(FONT, 10), fg=THEME["dim"], bg=THEME["bg_card"]).grid(row=i, column=0, sticky="w", pady=4, padx=(0, 22))
            tk.Label(ic, text=v, font=(FONT, 10, "bold"), fg=THEME["win_txt"] if k == "Winner" and rec["winner"] != "Draw" else THEME["text"], bg=THEME["bg_card"]).grid(row=i, column=1, sticky="w", pady=4)
        bc = tk.Frame(body, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=22, pady=22)
        bc.grid(row=0, column=1, sticky="nsew")
        tk.Label(bc, text="Final Board Arrangement", font=(FONT, 14, "bold"), fg=THEME["cyan"], bg=THEME["bg_card"]).pack(pady=(4, 16))
        wl = GameLogic.deser_line(rec["winning_line"])
        mini_board(bc, GameLogic.deser_board(rec["board_state"]), wl, 260, THEME["bg_card"]).pack()
        tk.Label(bc, text="Winning line highlighted in green." if wl else "Draw — no winning line.", font=(FONT, 9), fg=THEME["dim"], bg=THEME["bg_card"]).pack(pady=(12, 0))
        act = tk.Frame(out, bg=THEME["bg_root"]); act.pack(fill="x", pady=(16, 0))
        RoundedButton(act, "Back to History", lambda: self.show("history"), w=150, h=40, bg=THEME["blue"], hover=THEME["blue_h"], pbg=THEME["bg_root"]).pack(side="left")
        def rm() -> None:
            if messagebox.askyesno("Delete Record", f"Delete Round #{rec['round_id']} permanently?", parent=self.root):
                self.history.delete_round(int(rec["round_id"])); self.show("history")
        RoundedButton(act, "Delete Record", rm, w=140, h=40, bg=THEME["bg_card"], hover=THEME["danger_bg"], fg=THEME["danger"], border=THEME["danger"], pbg=THEME["bg_root"]).pack(side="left", padx=(10, 0))

    def _stats(self) -> None:
        s = self.stats.get_summary()
        out = tk.Frame(self.body, bg=THEME["bg_root"], padx=30, pady=20); out.pack(fill="both", expand=True)
        hd = tk.Frame(out, bg=THEME["bg_root"]); hd.pack(fill="x", pady=(0, 14))
        tk.Label(hd, text="Statistics Dashboard", font=(FONT, 24, "bold"), fg=THEME["text"], bg=THEME["bg_root"]).pack(side="left")
        tk.Label(hd, text="Live from SQLite records", font=(FONT, 10), fg=THEME["dim"], bg=THEME["bg_root"]).pack(side="right", pady=(8, 0))

        kr = tk.Frame(out, bg=THEME["bg_root"]); kr.pack(fill="x", pady=(0, 14))
        kr.grid_columnconfigure((0, 1, 2, 3, 4, 5), weight=1, uniform="k")
        for i, (lbl, val, col) in enumerate([
            ("Total Games", str(s["total"]), THEME["cyan"]), ("Total Wins", str(s["wins"]), THEME["win_txt"]),
            ("Total Losses", str(s["losses"]), THEME["danger"]), ("Total Draws", str(s["draws"]), THEME["muted"]),
            ("Win %", f"{s['win_pct']:.1f}%", THEME["purple"]),
            ("Most Played", s["most_played"].replace("Player vs ", "vs "), THEME["blue"]),
        ]):
            fr = tk.Frame(kr, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=8, pady=12)
            fr.grid(row=0, column=i, sticky="ew", padx=(0, 6) if i < 5 else 0)
            tk.Label(fr, text=lbl, font=(FONT, 9, "bold"), fg=THEME["muted"], bg=THEME["bg_card"]).pack()
            tk.Label(fr, text=val, font=(FONT, 12 if i == 5 else 21, "bold"), fg=col, bg=THEME["bg_card"]).pack(pady=(4, 0))

        pr = tk.Frame(out, bg=THEME["bg_root"]); pr.pack(fill="x", pady=(0, 14))
        pr.grid_columnconfigure((0, 1, 2), weight=1, uniform="p")
        for i, (ttl, d, col) in enumerate([("Player X Performance", s["player_x"], THEME["cyan"]),
                                           ("Player O Performance", s["player_o"], THEME["o_col"]),
                                           ("Computer Performance", s["computer"], THEME["purple"])]):
            fr = tk.Frame(pr, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=16, pady=14)
            fr.grid(row=0, column=i, sticky="nsew", padx=(0, 10) if i < 2 else 0)
            tk.Label(fr, text=ttl, font=(FONT, 12, "bold"), fg=col, bg=THEME["bg_card"]).pack(anchor="w")
            tk.Label(fr, text=f"Games: {d['games']}  ·  Win Rate: {d['rate']:.1f}%", font=(FONT, 9), fg=THEME["muted"], bg=THEME["bg_card"]).pack(anchor="w", pady=(3, 8))
            bar = tk.Canvas(fr, height=9, bg=THEME["bg_input"], highlightthickness=0); bar.pack(fill="x", pady=(0, 10))
            def _db(e: tk.Event, cv: tk.Canvas = bar, r: float = d["rate"], c: str = col) -> None:
                cv.delete("all"); w = max(1, int(e.width))
                cv.create_rectangle(0, 0, w, 9, fill=THEME["bg_input"], outline="")
                if r > 0:
                    cv.create_rectangle(0, 0, int(min(100, r) / 100 * w), 9, fill=c, outline="")
            bar.bind("<Configure>", _db)
            dr = tk.Frame(fr, bg=THEME["bg_card"]); dr.pack(fill="x")
            for k, lb, c in (("wins", "Wins", THEME["win_txt"]), ("losses", "Losses", THEME["danger"]), ("draws", "Draws", THEME["muted"])):
                cc = tk.Frame(dr, bg=THEME["bg_card"]); cc.pack(side="left", expand=True)
                tk.Label(cc, text=str(d[k]), font=(FONT, 15, "bold"), fg=c, bg=THEME["bg_card"]).pack()
                tk.Label(cc, text=lb, font=(FONT, 8), fg=THEME["dim"], bg=THEME["bg_card"]).pack()

        dc = tk.Frame(out, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=20, pady=16)
        dc.pack(fill="x", pady=(0, 16))
        tk.Label(dc, text="Difficulty Statistics (Player vs Computer)", font=(FONT, 12, "bold"), fg=THEME["text"], bg=THEME["bg_card"]).pack(anchor="w", pady=(0, 10))
        dg = tk.Frame(dc, bg=THEME["bg_card"]); dg.pack(fill="x")
        dg.grid_columnconfigure((0, 1, 2, 3, 4, 5), weight=1)
        for c, h in enumerate(("Difficulty", "Games", "Human Wins", "Computer Wins", "Draws", "Human Win %")):
            tk.Label(dg, text=h, font=(FONT, 9, "bold"), fg=THEME["cyan"], bg=THEME["bg_alt"], pady=6).grid(row=0, column=c, sticky="ew", padx=1)
        for r, lv in enumerate(DIFFICULTIES, 1):
            d = s["difficulties"][lv]
            for c, v in enumerate((lv, d["games"], d["human_wins"], d["computer_wins"], d["draws"], f"{d['win_rate']:.1f}%")):
                tk.Label(dg, text=str(v), font=(FONT, 10, "bold" if c == 0 else "normal"),
                         fg=THEME["text"] if c == 0 else THEME["muted"], bg=THEME["bg_card"], pady=7).grid(row=r, column=c, sticky="ew")

        act = tk.Frame(out, bg=THEME["bg_root"]); act.pack(fill="x")
        RoundedButton(act, "Refresh", lambda: self.show("stats"), w=120, h=40, bg=THEME["blue"], hover=THEME["blue_h"], pbg=THEME["bg_root"]).pack(side="left")
        def rst() -> None:
            if messagebox.askyesno("Reset Statistics", "Delete all history and reset all statistics?", parent=self.root):
                self.stats.reset_statistics(); self.show("stats")
        RoundedButton(act, "Reset Statistics", rst, w=150, h=40, bg=THEME["bg_card"], hover=THEME["danger_bg"], fg=THEME["danger"], border=THEME["danger"], pbg=THEME["bg_root"]).pack(side="right")

    def _settings(self) -> None:
        cur = self.settings.get_all()
        out = tk.Frame(self.body, bg=THEME["bg_root"], padx=40, pady=26); out.pack(fill="both", expand=True)
        tk.Label(out, text="Settings", font=(FONT, 24, "bold"), fg=THEME["text"], bg=THEME["bg_root"]).pack(anchor="w")
        tk.Label(out, text="Saved permanently in SQLite across restarts.", font=(FONT, 11), fg=THEME["muted"], bg=THEME["bg_root"]).pack(anchor="w", pady=(2, 18))

        card = tk.Frame(out, bg=THEME["bg_card"], highlightthickness=1, highlightbackground=THEME["border"], padx=28, pady=22)
        card.pack(fill="x", pady=(0, 16)); card.grid_columnconfigure(1, weight=1)
        snd = tk.BooleanVar(value=cur["sound_enabled"])
        sym = tk.StringVar(value=cur["human_symbol"])
        dif = tk.StringVar(value=cur["default_difficulty"])
        fst = tk.StringVar(value=cur["first_player"])
        px = tk.StringVar(value=cur["player_x_name"])
        po = tk.StringVar(value=cur["player_o_name"])

        tk.Label(card, text="Sound Effects", font=(FONT, 11, "bold"), fg=THEME["text"], bg=THEME["bg_card"]).grid(row=0, column=0, sticky="w", pady=10, padx=(0, 30))
        tk.Checkbutton(card, text="Sound ON", variable=snd, bg=THEME["bg_card"], fg=THEME["cyan"], selectcolor=THEME["bg_input"], activebackground=THEME["bg_card"], font=(FONT, 10)).grid(row=0, column=1, sticky="w")
        tk.Label(card, text="Human Symbol", font=(FONT, 11, "bold"), fg=THEME["text"], bg=THEME["bg_card"]).grid(row=1, column=0, sticky="w", pady=10)
        sf = tk.Frame(card, bg=THEME["bg_card"]); sf.grid(row=1, column=1, sticky="w")
        for s, col in (("X", THEME["cyan"]), ("O", THEME["o_col"])):
            tk.Radiobutton(sf, text=s, variable=sym, value=s, bg=THEME["bg_card"], fg=col, selectcolor=THEME["bg_input"], activebackground=THEME["bg_card"], font=(FONT, 11, "bold")).pack(side="left", padx=(0, 20))
        tk.Label(card, text="Default Difficulty", font=(FONT, 11, "bold"), fg=THEME["text"], bg=THEME["bg_card"]).grid(row=2, column=0, sticky="w", pady=10)
        ttk.Combobox(card, textvariable=dif, values=DIFFICULTIES, state="readonly", width=20, style="T.TCombobox").grid(row=2, column=1, sticky="w")
        tk.Label(card, text="First Player Preference", font=(FONT, 11, "bold"), fg=THEME["text"], bg=THEME["bg_card"]).grid(row=3, column=0, sticky="w", pady=10)
        ttk.Combobox(card, textvariable=fst, values=("Human", "Computer", "Alternate", "X", "O"), state="readonly", width=20, style="T.TCombobox").grid(row=3, column=1, sticky="w")
        tk.Label(card, text="Default Player X Name", font=(FONT, 11, "bold"), fg=THEME["text"], bg=THEME["bg_card"]).grid(row=4, column=0, sticky="w", pady=10)
        tk.Entry(card, textvariable=px, width=26, bg=THEME["bg_input"], fg=THEME["text"], insertbackground=THEME["cyan"], relief="flat", highlightthickness=1, highlightbackground=THEME["border"]).grid(row=4, column=1, sticky="w", ipady=4)
        tk.Label(card, text="Default Player O Name", font=(FONT, 11, "bold"), fg=THEME["text"], bg=THEME["bg_card"]).grid(row=5, column=0, sticky="w", pady=10)
        tk.Entry(card, textvariable=po, width=26, bg=THEME["bg_input"], fg=THEME["text"], insertbackground=THEME["o_col"], relief="flat", highlightthickness=1, highlightbackground=THEME["border"]).grid(row=5, column=1, sticky="w", ipady=4)

        fb = tk.Label(out, text="", font=(FONT, 10, "bold"), fg=THEME["win_txt"], bg=THEME["bg_root"])
        fb.pack(anchor="w", pady=(0, 10))

        def save() -> None:
            self.settings.update_many({"sound_enabled": snd.get(), "human_symbol": sym.get(),
                                       "default_difficulty": dif.get(), "first_player": fst.get(),
                                       "player_x_name": px.get(), "player_o_name": po.get()})
            fb.config(text="Settings saved.")

        def restore() -> None:
            if messagebox.askyesno("Restore Defaults", "Reset all settings to defaults?", parent=self.root):
                self.settings.reset_defaults(); self.show("settings")

        def reset_st() -> None:
            if messagebox.askyesno("Reset Statistics", "Delete all history and reset statistics?", parent=self.root):
                self.stats.reset_statistics(); fb.config(text="Statistics reset.")

        act = tk.Frame(out, bg=THEME["bg_root"]); act.pack(fill="x")
        RoundedButton(act, "Save Settings", save, w=155, h=42, bg=THEME["purple"], hover=THEME["purple_h"], pbg=THEME["bg_root"]).pack(side="left")
        RoundedButton(act, "Restore Defaults", restore, w=150, h=42, bg=THEME["bg_card"], hover=THEME["bg_alt"], border=THEME["border"], pbg=THEME["bg_root"]).pack(side="left", padx=(10, 0))
        RoundedButton(act, "Reset Statistics", reset_st, w=150, h=42, bg=THEME["bg_card"], hover=THEME["danger_bg"], fg=THEME["danger"], border=THEME["danger"], pbg=THEME["bg_root"]).pack(side="right")


def main() -> None:
    root = tk.Tk()
    MainApplication(root)
    root.mainloop()


if __name__ == "__main__":
    main()
