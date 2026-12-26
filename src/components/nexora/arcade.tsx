import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Brain, Gamepad2, RotateCcw, Trophy } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "./layout";
import { NEXORA_API_URL } from "@/lib/nexora-api";

const symbols = ["🍋", "🚀", "🎮", "🌙", "🍀", "⭐"];
type Card = { id: number; symbol: string; open: boolean; matched: boolean };

export function ArcadePage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaderboard, setLeaderboard] = useState<
    { username: string; display_name: string; score: number; created_at: string }[]
  >([]);
  const [token, setToken] = useState("");
  const complete = cards.length > 0 && matches === symbols.length;
  const score = useMemo(() => Math.max(100, 1200 - moves * 35 - seconds * 3), [moves, seconds]);

  function newGame() {
    const deck = [...symbols, ...symbols].map((symbol, id) => ({
      id,
      symbol,
      open: false,
      matched: false,
    }));
    for (let index = deck.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1));
      [deck[index], deck[swap]] = [deck[swap], deck[index]];
    }
    setCards(deck);
    setMoves(0);
    setMatches(0);
    setSeconds(0);
    setStarted(false);
    setBusy(false);
  }

  useEffect(() => {
    newGame();
    setToken(sessionStorage.getItem("nexora_token") || "");
  }, []);
  useEffect(() => {
    if (!started || complete) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [started, complete]);
  useEffect(() => {
    let active = true;
    fetch(`${NEXORA_API_URL}/api/games/memory-match/leaderboard`)
      .then((response) => response.json())
      .then((result) => {
        if (active && result.ok) setLeaderboard(result.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  async function flip(id: number) {
    if (busy || complete || !cards.length) return;
    const card = cards.find((item) => item.id === id);
    if (!card || card.open || card.matched) return;
    setStarted(true);
    const opened = cards.map((item) => (item.id === id ? { ...item, open: true } : item));
    const visible = opened.filter((item) => item.open && !item.matched);
    setCards(opened);
    if (visible.length === 2) {
      setMoves((value) => value + 1);
      if (visible[0].symbol === visible[1].symbol) {
        setTimeout(() => {
          setCards((current) =>
            current.map((item) =>
              item.symbol === visible[0].symbol ? { ...item, matched: true, open: false } : item,
            ),
          );
          setMatches((value) => value + 1);
        }, 350);
      } else {
        setBusy(true);
        setTimeout(() => {
          setCards((current) =>
            current.map((item) => (item.open && !item.matched ? { ...item, open: false } : item)),
          );
          setBusy(false);
        }, 850);
      }
    }
  }

  useEffect(() => {
    if (!complete || !token) return;
    fetch(`${NEXORA_API_URL}/api/games/memory-match/scores`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ score, mode: "memory-match" }),
    })
      .then(async (response) => {
        const result = await response.json();
        if (response.ok && result.ok) {
          toast.success(`Score submitted: ${score}`);
          const board = await fetch(`${NEXORA_API_URL}/api/games/memory-match/leaderboard`).then(
            (r) => r.json(),
          );
          if (board.ok) setLeaderboard(board.data);
        }
      })
      .catch(() => {});
  }, [complete, token]);

  return (
    <>
      <PageTitle
        title="NEXORA Arcade"
        description="Play quick, skill-based mini-games. Scores are community submissions, not verified competition results."
      />
      <section className="platform-panel">
        <div className="collection-actions">
          <div>
            <span className="section-index">01 / MEMORY MATCH</span>
            <h2>
              <Brain size={20} />
              Memory Match
            </h2>
            <p className="tiny">
              Find all six pairs. Fewer moves and less time earn a higher score.
            </p>
          </div>
          <button className="button outline" onClick={newGame}>
            <RotateCcw size={16} />
            New game
          </button>
        </div>
        <div className="arcade-stats">
          <span>
            Moves <b>{moves}</b>
          </span>
          <span>
            Time <b>{seconds}s</b>
          </span>
          <span>
            Matches <b>{matches}/6</b>
          </span>
          <span>
            Score <b>{complete ? score : "—"}</b>
          </span>
        </div>
        <div className="memory-grid">
          {cards.map((card) => (
            <button
              key={card.id}
              className={`memory-card ${card.open || card.matched ? "revealed" : ""}`}
              onClick={() => void flip(card.id)}
              disabled={card.open || card.matched || busy || complete}
              aria-label={card.open || card.matched ? card.symbol : "Hidden card"}
            >
              {card.open || card.matched ? card.symbol : "?"}
            </button>
          ))}
        </div>
        {complete && (
          <div className="demo-notice">
            <Trophy size={17} />
            Completed in {moves} moves and {seconds} seconds. Final score: {score}.{" "}
            {token ? (
              "Your score was submitted to the community leaderboard."
            ) : (
              <>
                {" "}
                <Link to="/login">Sign in</Link> to submit your score.
              </>
            )}
          </div>
        )}
      </section>
      <section className="platform-panel">
        <h2>
          <Trophy size={19} />
          Community leaderboard
        </h2>
        {leaderboard.length ? (
          <div className="community-feed">
            {leaderboard.map((entry, index) => (
              <div
                className="collection-actions"
                key={`${entry.username}-${entry.created_at}-${index}`}
              >
                <b>
                  #{index + 1} · {entry.display_name}
                </b>
                <span>@{entry.username}</span>
                <strong>{entry.score}</strong>
              </div>
            ))}
          </div>
        ) : (
          <p className="tiny">
            No scores yet. Complete a game and submit your result to start the board.
          </p>
        )}
        <p className="tiny">
          Scores are self-reported by players. They are not anti-cheat verified.
        </p>
      </section>
      <section className="platform-panel">
        <h2>
          <Gamepad2 size={19} />
          Creator games
        </h2>
        <p>Browse published games created by the NEXORA community.</p>
        <Link to="/games" className="button outline">
          Explore published games
        </Link>
      </section>
    </>
  );
}
