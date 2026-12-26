import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Brain, Gamepad2, RotateCcw, Trophy } from "lucide-react";
import { toast } from "sonner";
import { PageTitle } from "./layout";
import { useAccount } from "./auth";
import { useDemo } from "./state";
import { NEXORA_API_URL } from "@/lib/nexora-api";
import {
  calculateMemoryScore,
  createMemoryDeck,
  MEMORY_SYMBOLS,
  type MemoryCard,
} from "./arcade-logic";

type LeaderboardEntry = {
  username: string;
  display_name: string;
  score: number;
  created_at: string;
};

export function ArcadePage() {
  const { token, ready } = useAccount();
  const { lang } = useDemo();
  const ar = lang === "ar";
  const [cards, setCards] = useState<MemoryCard[]>(createMemoryDeck);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardStatus, setLeaderboardStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [boardRefresh, setBoardRefresh] = useState(0);
  const [scoreSubmitStatus, setScoreSubmitStatus] = useState<
    "idle" | "submitting" | "submitted" | "error"
  >("idle");
  const roundRef = useRef(1);
  const submittedRoundRef = useRef<number | null>(null);
  const timeoutIdsRef = useRef<number[]>([]);
  const complete = cards.length > 0 && matches === MEMORY_SYMBOLS.length;
  const score = useMemo(() => calculateMemoryScore(moves, seconds), [moves, seconds]);

  function clearGameTimeouts() {
    timeoutIdsRef.current.forEach((timeoutId) => window.clearTimeout(timeoutId));
    timeoutIdsRef.current = [];
  }

  function scheduleGameTimeout(callback: () => void, delay: number) {
    const scheduledRound = roundRef.current;
    const timeoutId = window.setTimeout(() => {
      timeoutIdsRef.current = timeoutIdsRef.current.filter((id) => id !== timeoutId);
      if (roundRef.current === scheduledRound) callback();
    }, delay);
    timeoutIdsRef.current.push(timeoutId);
  }

  function newGame() {
    roundRef.current += 1;
    clearGameTimeouts();
    submittedRoundRef.current = null;
    setCards(createMemoryDeck());
    setMoves(0);
    setMatches(0);
    setSeconds(0);
    setStarted(false);
    setBusy(false);
    setScoreSubmitStatus("idle");
  }

  useEffect(
    () => () => {
      roundRef.current += 1;
      clearGameTimeouts();
    },
    [],
  );

  useEffect(() => {
    if (!started || complete) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [started, complete]);

  useEffect(() => {
    let active = true;
    setLeaderboardStatus("loading");
    fetch(`${NEXORA_API_URL}/api/games/memory-match/leaderboard`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Leaderboard request failed.");
        const result = (await response.json()) as {
          ok: boolean;
          data?: LeaderboardEntry[];
        };
        if (!result.ok) throw new Error("Leaderboard is unavailable.");
        if (active) {
          setLeaderboard(Array.isArray(result.data) ? result.data : []);
          setLeaderboardStatus("ready");
        }
      })
      .catch(() => {
        if (active) setLeaderboardStatus("error");
      });
    return () => {
      active = false;
    };
  }, [boardRefresh]);

  function flip(id: number) {
    if (busy || complete || !cards.length) return;
    const card = cards.find((item) => item.id === id);
    if (!card || card.open || card.matched) return;

    setStarted(true);
    const opened = cards.map((item) => (item.id === id ? { ...item, open: true } : item));
    const visible = opened.filter((item) => item.open && !item.matched);
    setCards(opened);

    if (visible.length !== 2) return;
    const first = visible[0];
    const second = visible[1];
    if (!first || !second) return;

    setMoves((value) => value + 1);
    setBusy(true);
    if (first.symbol === second.symbol) {
      scheduleGameTimeout(() => {
        setCards((current) =>
          current.map((item) =>
            item.symbol === first.symbol ? { ...item, matched: true, open: false } : item,
          ),
        );
        setMatches((value) => value + 1);
        setBusy(false);
      }, 350);
      return;
    }

    scheduleGameTimeout(() => {
      setCards((current) =>
        current.map((item) => (item.open && !item.matched ? { ...item, open: false } : item)),
      );
      setBusy(false);
    }, 850);
  }

  useEffect(() => {
    if (!complete || !token) return;
    const completedRound = roundRef.current;
    if (submittedRoundRef.current === completedRound) return;
    submittedRoundRef.current = completedRound;
    let active = true;
    setScoreSubmitStatus("submitting");

    void (async () => {
      try {
        const response = await fetch(`${NEXORA_API_URL}/api/games/memory-match/scores`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ score, mode: "memory-match" }),
        });
        const result = (await response.json()) as { ok: boolean; error?: { message?: string } };
        if (!response.ok || !result.ok) {
          throw new Error(result.error?.message || "Could not submit the score.");
        }
        if (active && roundRef.current === completedRound) {
          setScoreSubmitStatus("submitted");
          toast.success(
            ar ? "تم إرسال النتيجة إلى لوحة المجتمع." : "Score submitted to the community board.",
          );
          setBoardRefresh((value) => value + 1);
        }
      } catch {
        if (active && roundRef.current === completedRound) {
          setScoreSubmitStatus("error");
          toast.error(
            ar
              ? "تعذر إرسال النتيجة. لم تُحفظ على الخادم."
              : "Score submission failed. It was not saved.",
          );
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [ar, complete, score, token]);

  return (
    <>
      <PageTitle
        title={ar ? "ساحة NEXORA" : "NEXORA Arcade"}
        description={
          ar
            ? "ألعاب قصيرة تعتمد على المهارة. النتائج يرسلها اللاعبون وليست منافسة موثقة ضد الغش."
            : "Play quick, skill-based mini-games. Scores are community submissions, not verified competition results."
        }
      />
      <section className="platform-panel">
        <div className="collection-actions">
          <div>
            <span className="section-index">01 / {ar ? "طابق الرموز" : "MEMORY MATCH"}</span>
            <h2>
              <Brain size={20} />
              {ar ? "طابق الرموز" : "Memory Match"}
            </h2>
            <p className="tiny">
              {ar
                ? "اعثر على الأزواج الستة. كلما قلّت الحركات والوقت ارتفعت نتيجتك."
                : "Find all six pairs. Fewer moves and less time earn a higher score."}
            </p>
          </div>
          <button className="button outline" onClick={newGame}>
            <RotateCcw size={16} />
            {ar ? "لعبة جديدة" : "New game"}
          </button>
        </div>
        <div className="arcade-stats">
          <span>
            {ar ? "الحركات" : "Moves"} <b>{moves}</b>
          </span>
          <span>
            {ar ? "الوقت" : "Time"}{" "}
            <b>
              {seconds}
              {ar ? "ث" : "s"}
            </b>
          </span>
          <span>
            {ar ? "الأزواج" : "Matches"} <b>{matches}/6</b>
          </span>
          <span>
            {ar ? "النتيجة" : "Score"} <b>{complete ? score : "—"}</b>
          </span>
        </div>
        <div className="memory-grid">
          {cards.map((card) => (
            <button
              key={card.id}
              className={`memory-card ${card.open || card.matched ? "revealed" : ""}`}
              onClick={() => flip(card.id)}
              disabled={card.open || card.matched || busy || complete}
              aria-label={
                card.open || card.matched ? card.symbol : ar ? "بطاقة مخفية" : "Hidden card"
              }
            >
              {card.open || card.matched ? card.symbol : "؟"}
            </button>
          ))}
        </div>
        {complete && (
          <div className="demo-notice" aria-live="polite">
            <Trophy size={17} />
            {ar
              ? `اكتملت اللعبة في ${moves} حركات و${seconds} ثانية. النتيجة النهائية: ${score}.`
              : `Completed in ${moves} moves and ${seconds} seconds. Final score: ${score}.`}
            {!ready ? (
              <span>{ar ? " جارٍ التحقق من الحساب…" : " Checking account…"}</span>
            ) : token ? (
              <span>
                {scoreSubmitStatus === "submitting"
                  ? ar
                    ? " جارٍ إرسال النتيجة…"
                    : " Submitting score…"
                  : scoreSubmitStatus === "submitted"
                    ? ar
                      ? " أُرسلت النتيجة إلى لوحة المجتمع."
                      : " Your score was submitted to the community leaderboard."
                    : scoreSubmitStatus === "error"
                      ? ar
                        ? " لم يتم إرسال النتيجة."
                        : " The score was not submitted."
                      : ""}
              </span>
            ) : (
              <span>
                {" "}
                <Link to="/login">{ar ? "سجّل الدخول" : "Sign in"}</Link>
                {ar ? " لإرسال نتيجتك." : " to submit your score."}
              </span>
            )}
          </div>
        )}
      </section>
      <section className="platform-panel">
        <h2>
          <Trophy size={19} />
          {ar ? "لوحة نتائج المجتمع" : "Community leaderboard"}
        </h2>
        {leaderboardStatus === "loading" ? (
          <p className="tiny">{ar ? "جارٍ تحميل النتائج…" : "Loading scores…"}</p>
        ) : leaderboardStatus === "error" ? (
          <div>
            <p className="tiny">
              {ar
                ? "تعذر تحميل لوحة النتائج من الخدمة."
                : "Could not load the leaderboard from the service."}
            </p>
            <button
              className="button outline small"
              onClick={() => setBoardRefresh((value) => value + 1)}
            >
              {ar ? "إعادة المحاولة" : "Retry"}
            </button>
          </div>
        ) : leaderboard.length ? (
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
            {ar
              ? "لا توجد نتائج بعد. أكمل لعبة وأرسل نتيجتك لتبدأ اللوحة."
              : "No scores yet. Complete a game and submit your result to start the board."}
          </p>
        )}
        <p className="tiny">
          {ar
            ? "النتائج يرسلها اللاعبون بأنفسهم ولا تخضع حالياً للتحقق من الغش."
            : "Scores are self-reported by players. They are not anti-cheat verified."}
        </p>
      </section>
      <section className="platform-panel">
        <h2>
          <Gamepad2 size={19} />
          {ar ? "ألعاب المبدعين" : "Creator games"}
        </h2>
        <p>
          {ar
            ? "تصفح الألعاب التي نشرها أعضاء مجتمع NEXORA."
            : "Browse published games created by the NEXORA community."}
        </p>
        <Link to="/games" className="button outline">
          {ar ? "استكشف الألعاب المنشورة" : "Explore published games"}
        </Link>
      </section>
    </>
  );
}
