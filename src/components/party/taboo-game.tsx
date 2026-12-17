import { useEffect, useRef, useState } from "react";
import { TABOO } from "@/lib/party/content";
import { GAMES } from "@/lib/party/catalog";
import { shuffle } from "@/lib/party/draw";
import { playBuzz, playOk } from "@/lib/party/audio";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import type { Player, TabooCard } from "@/lib/party/types";
import { Button } from "@/components/ui/button";
import { Header, Note, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "taboo")!.rule;
const HANDS = 2;

export function TabooGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const [key, setKey] = useState(0);
  return (
    <TabooMatch
      key={key}
      players={players}
      onExit={onExit}
      onReplay={() => setKey((n) => n + 1)}
    />
  );
}

function TabooMatch({
  players,
  onExit,
  onReplay,
}: {
  players: Player[];
  onExit: () => void;
  onReplay: () => void;
}) {
  const addLaughs = useParty((s) => s.addLaughs);
  const teams: [Player[], Player[]] = [
    players.filter((_, i) => i % 2 === 0),
    players.filter((_, i) => i % 2 === 1),
  ];
  const [team, setTeam] = useState(0);
  const [hand, setHand] = useState(1);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [speakerAt, setSpeakerAt] = useState<[number, number]>([0, 0]);
  const [phase, setPhase] = useState<"ready" | "play" | "gap" | "done">("ready");
  const [duration, setDuration] = useState(60);
  const [left, setLeft] = useState(60);
  const [running, setRunning] = useState(false);
  const [card, setCard] = useState<TabooCard | null>(null);
  const [skips, setSkips] = useState(3);
  const [awarded, setAwarded] = useState(false);
  const [note, setNote] = useState("");
  const deckRef = useRef<TabooCard[]>([]);
  const endRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    let raf = 0;
    const loop = (now: number) => {
      const remain = (endRef.current - now) / 1000;
      if (remain <= 0) {
        setLeft(0);
        setRunning(false);
        setPhase("gap");
        playBuzz();
        return;
      }
      setLeft(remain);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  function takeCard() {
    if (deckRef.current.length === 0) deckRef.current = shuffle(TABOO);
    return deckRef.current.pop() ?? TABOO[0]!;
  }

  function start() {
    setCard(takeCard());
    setSkips(3);
    setLeft(duration);
    endRef.current = performance.now() + duration * 1000;
    setPhase("play");
    setRunning(true);
  }

  function nextCard(kind: "ok" | "skip" | "foul") {
    if (phase !== "play") return;
    if (kind === "skip") {
      if (skips <= 0) return;
      setSkips((n) => n - 1);
    }
    if (kind === "ok") {
      setScores((current) => {
        const next: [number, number] = [current[0], current[1]];
        next[team] += 1;
        return next;
      });
      playOk();
    }
    if (kind === "foul") playBuzz();
    setCard(takeCard());
  }

  function advance() {
    setSpeakerAt((current) => {
      const next: [number, number] = [current[0], current[1]];
      next[team] = (next[team] + 1) % Math.max(teams[team].length, 1);
      return next;
    });
    if (team === 0) {
      setTeam(1);
      setPhase("ready");
      return;
    }
    if (hand < HANDS) {
      setTeam(0);
      setHand((n) => n + 1);
      setPhase("ready");
      return;
    }
    setPhase("done");
  }

  function award() {
    if (awarded) return;
    const [a, b] = scores;
    const ids =
      a === b ? players.map((p) => p.id) : a > b ? teams[0].map((p) => p.id) : teams[1].map((p) => p.id);
    addLaughs(ids);
    setAwarded(true);
    setNote(a === b ? "مساوی بود. به هر دو نیمکت امتیاز دادیم." : "امتیاز خنده برای نیمکت برنده ثبت شد.");
    playOk();
  }

  const side = teams[team];
  const describer = side[speakerAt[team] % Math.max(side.length, 1)];
  const guessers = side.filter((p) => p.id !== describer?.id);
  const names = ["نیمکت یک", "نیمکت دو"] as const;

  return (
    <PartyFrame>
      <Header title="ممنوعه" onBack={onExit} />
      {phase === "ready" ? <Rule>{rule}</Rule> : null}

      <div className="mb-5 grid grid-cols-2 gap-2">
        {teams.map((members, index) => (
          <div
            key={names[index]}
            className={
              index === team && phase !== "done"
                ? "rounded-lg border border-transparent bg-accent px-3 py-3 text-accent-fg"
                : "rounded-lg border border-border bg-surface px-3 py-3"
            }
          >
            <p className="text-sm">{names[index]}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums">{fa(scores[index] ?? 0)}</p>
            <p className="mt-1 text-sm opacity-80">{members.map((p) => p.name).join("، ")}</p>
          </div>
        ))}
      </div>

      {phase === "ready" && describer ? (
        <>
          <p className="text-sm text-muted">
            دست {fa(hand)} از {fa(HANDS)} · {names[team]}
          </p>
          <h2 className="mt-2 text-2xl font-semibold">توضیح: {describer.name}</h2>
          <p className="mt-2 text-pretty leading-normal text-muted">
            حدس: {guessers.map((p) => p.name).join("، ") || "—"}
          </p>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[45, 60, 75].map((sec) => (
              <Button
                key={sec}
                variant={duration === sec ? "primary" : "secondary"}
                onClick={() => setDuration(sec)}
              >
                {fa(sec)}
              </Button>
            ))}
          </div>
          <Button className="mt-3" onClick={start}>
            شروع زمان
          </Button>
        </>
      ) : null}

      {phase === "play" && card ? (
        <>
          <p className="text-center text-sm text-muted tabular-nums">
            {fa(Math.ceil(left))} · رد باقی‌مانده {fa(skips)}
          </p>
          <div className="mt-2 h-1 rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(left / duration) * 100}%` }} />
          </div>
          <div className="paper mt-5 px-5 py-6 text-center">
            <h2 className="display text-3xl">{card.word}</h2>
            <p className="mt-5 text-sm font-medium text-paper-muted">این‌ها را نگو</p>
            <ul className="mt-3 flex flex-wrap justify-center gap-2">
              {card.banned.map((word) => (
                <li key={word} className="rounded-full bg-pop px-3 py-1 text-base text-pop-fg">
                  {word}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2">
            <Button onClick={() => nextCard("ok")}>درست</Button>
            <Button variant="secondary" onClick={() => nextCard("skip")} disabled={skips <= 0}>
              رد
            </Button>
            <Button variant="secondary" className="text-danger" onClick={() => nextCard("foul")}>
              خطا
            </Button>
          </div>
        </>
      ) : null}

      {phase === "gap" ? (
        <>
          <h2 className="text-2xl font-semibold">وقت تمام</h2>
          <p className="mt-2 text-pretty leading-normal text-muted">
            {names[0]} {fa(scores[0])} · {names[1]} {fa(scores[1])}
          </p>
          <Button className="mt-6" onClick={advance}>
            {team === 1 && hand === HANDS ? "نتیجه" : "نیمکت بعد"}
          </Button>
        </>
      ) : null}

      {phase === "done" ? (
        <>
          <h2 className="text-2xl font-semibold">
            {scores[0] === scores[1]
              ? "مساوی"
              : scores[0] > scores[1]
                ? "نیمکت یک برنده شد"
                : "نیمکت دو برنده شد"}
          </h2>
          <p className="mt-2 tabular-nums text-muted">
            {fa(scores[0])} به {fa(scores[1])}
          </p>
          <Note>{note}</Note>
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={award} disabled={awarded}>
              {awarded ? "امتیاز ثبت شد" : "ثبت امتیاز خنده"}
            </Button>
            <Button variant="secondary" onClick={onReplay}>
              بازی تازه
            </Button>
            <Button variant="secondary" onClick={onExit}>
              برگشت سر میز
            </Button>
          </div>
        </>
      ) : null}
    </PartyFrame>
  );
}
