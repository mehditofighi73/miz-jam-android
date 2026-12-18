import { useEffect, useState } from "react";
import { LIKELY } from "@/lib/party/content";
import { GAMES } from "@/lib/party/catalog";
import { drawCard } from "@/lib/party/draw";
import { playOk } from "@/lib/party/audio";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import type { Card, Player } from "@/lib/party/types";
import { Button } from "@/components/ui/button";
import { Choice, Header, Note, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "likely")!.rule;

type Phase = "read" | "cover" | "pick" | "result";

export function LikelyGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [prompt, setPrompt] = useState<Card | null>(null);
  const [phase, setPhase] = useState<Phase>("read");
  const [cursor, setCursor] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");

  useEffect(() => {
    setPrompt(drawCard("likely", LIKELY));
  }, []);

  const voter = players[cursor];

  function openNext() {
    setPrompt(drawCard("likely", LIKELY));
    setPhase("read");
    setCursor(0);
    setPick(null);
    setVotes({});
    setNote("");
  }

  function commit(nextVotes: Record<string, string>) {
    const tally = new Map<string, number>();
    for (const player of players) tally.set(player.id, 0);
    for (const target of Object.values(nextVotes)) tally.set(target, (tally.get(target) ?? 0) + 1);
    const max = Math.max(...tally.values());
    const stars = players.filter((p) => (tally.get(p.id) ?? 0) === max && max > 0);
    addLaughs(stars.map((p) => p.id));
    playOk();
    setNote(
      stars.length > 1
        ? `مساوی. امتیاز برای ${stars.map((p) => p.name).join(" و ")}.`
        : `ستارهٔ این سؤال: ${stars[0]?.name ?? ""}.`,
    );
    setPhase("result");
  }

  const tally = new Map<string, number>();
  for (const player of players) tally.set(player.id, 0);
  for (const target of Object.values(votes)) tally.set(target, (tally.get(target) ?? 0) + 1);
  const max = Math.max(0, ...tally.values());
  const ranked = [...players].sort((a, b) => (tally.get(b.id) ?? 0) - (tally.get(a.id) ?? 0));

  return (
    <PartyFrame>
      <Header title="کی بیشتر؟" onBack={onExit} />
      <Rule>{rule}</Rule>
      <Paper key={prompt?.id} kicker="کی بیشتر احتمال دارد…">
        <h2 className="text-2xl font-semibold text-pretty leading-snug">{prompt?.text ?? "…"}</h2>
      </Paper>

      {phase === "read" ? (
        <Button className="mt-6" onClick={() => setPhase("cover")} disabled={!prompt}>
          شروع رأی مخفی
        </Button>
      ) : null}

      {phase === "cover" && voter ? (
        <>
          <p className="mt-5 text-pretty leading-normal text-muted">
            نفر {fa(cursor + 1)} از {fa(players.length)}. گوشی را بده به {voter.name}. بقیه نگاه نکنند.
          </p>
          <Button className="mt-4" onClick={() => setPhase("pick")}>
            اسم‌ها را نشان بده
          </Button>
        </>
      ) : null}

      {phase === "pick" && voter ? (
        <>
          <p className="mt-4 text-sm text-muted">{voter.name}، انتخاب تو</p>
          <div className="mt-3 flex flex-col gap-2">
            {players.map((player) => (
              <Choice key={player.id} selected={pick === player.id} onClick={() => setPick(player.id)}>
                {player.name}
                {player.id === voter.id ? " (خودم)" : ""}
              </Choice>
            ))}
          </div>
          <Button
            className="mt-4"
            disabled={!pick}
            onClick={() => {
              if (!pick || !voter) return;
              const next = { ...votes, [voter.id]: pick };
              setVotes(next);
              setPick(null);
              if (cursor + 1 >= players.length) {
                commit(next);
                return;
              }
              setCursor((n) => n + 1);
              setPhase("cover");
            }}
          >
            ثبت و پوشاندن
          </Button>
        </>
      ) : null}

      {phase === "result" ? (
        <>
          <ul className="mt-5 flex flex-col gap-3">
            {ranked.map((player) => (
              <Bar key={player.id} player={player} count={tally.get(player.id) ?? 0} max={max} />
            ))}
          </ul>
          <Note>{note}</Note>
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={openNext}>سؤال بعد</Button>
            <Button variant="secondary" onClick={onExit}>
              برگشت سر میز
            </Button>
          </div>
        </>
      ) : null}
    </PartyFrame>
  );
}

function Bar({ player, count, max }: { player: Player; count: number; max: number }) {
  const width = max === 0 ? 0 : (count / max) * 100;
  return (
    <li>
      <div className="mb-1 flex items-baseline justify-between gap-3">
        <span className="font-medium">{player.name}</span>
        <span className="tabular-nums text-sm text-muted">{fa(count)}</span>
      </div>
      <div className="h-2 rounded-full bg-surface-2">
        <div className="h-full rounded-full bg-accent" style={{ width: `${width}%` }} />
      </div>
    </li>
  );
}
