import { useState } from "react";
import { CRIMES } from "@/lib/party/content";
import { drawCard, shuffle } from "@/lib/party/draw";
import { playBuzz, playOk } from "@/lib/party/audio";
import { useCountdown } from "@/lib/party/timer";
import type { Player } from "@/lib/party/types";
import { GAMES } from "@/lib/party/catalog";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import { Button } from "@/components/ui/button";
import { Header, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "court")!.rule;
const SPEECH = 30;

type Case = { crime: string; accused: Player; prosecutor: Player; defender: Player };

function newCase(players: Player[], turn: number): Case {
  const accused = players[turn % players.length]!;
  const [a, b] = shuffle(players.filter((p) => p.id !== accused.id));
  return { crime: drawCard("court", CRIMES).text, accused, prosecutor: a!, defender: b ?? a! };
}

export function CourtGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [turn, setTurn] = useState(0);
  const [kase, setKase] = useState(() => newCase(players, 0));
  const [phase, setPhase] = useState<"intro" | "pro" | "def" | "verdict" | "result">("intro");
  const [guilty, setGuilty] = useState(false);
  const speaking = phase === "pro" || phase === "def";
  const left = useCountdown(
    SPEECH,
    speaking,
    () => {
      playBuzz();
      setPhase((p) => (p === "pro" ? "def" : "verdict"));
    },
    phase,
  );

  function judge(g: boolean) {
    if (g) addLaughs([kase.prosecutor.id], 2);
    else {
      addLaughs([kase.defender.id], 2);
      addLaughs([kase.accused.id], 1);
    }
    playOk();
    setGuilty(g);
    setPhase("result");
  }

  function next() {
    setTurn((t) => t + 1);
    setKase(newCase(players, turn + 1));
    setPhase("intro");
  }

  const speaker = phase === "pro" ? kase.prosecutor : kase.defender;

  return (
    <PartyFrame>
      <Header title="دادگاه میز" onBack={onExit} />
      {phase === "intro" ? <Rule>{rule}</Rule> : null}
      <Paper kicker="کیفرخواست">
        <p className="text-lg leading-normal">{kase.crime}</p>
        <p className="mt-3 font-semibold">متهم: {kase.accused.name}</p>
      </Paper>
      {phase === "intro" ? (
        <>
          <p className="mt-5 leading-normal text-muted">
            دادستان: <b className="text-fg">{kase.prosecutor.name}</b> · وکیل: <b className="text-fg">{kase.defender.name}</b>
          </p>
          <Button className="mt-5" onClick={() => setPhase("pro")}>
            افتتاح جلسه
          </Button>
        </>
      ) : null}
      {speaking ? (
        <>
          <p className="mt-5 text-sm text-muted">{phase === "pro" ? "دادستان" : "وکیل مدافع"}</p>
          <h2 className="text-2xl font-semibold">{speaker.name}، سی ثانیه وقت داری</h2>
          <div className="mt-3 h-1 rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent" style={{ width: `${(left / SPEECH) * 100}%` }} />
          </div>
          <p className="mt-2 text-center tabular-nums text-muted">{fa(Math.ceil(left))}</p>
          <Button className="mt-4" variant="secondary" onClick={() => setPhase(phase === "pro" ? "def" : "verdict")}>
            تمام شد
          </Button>
        </>
      ) : null}
      {phase === "verdict" ? (
        <>
          <h2 className="mt-5 text-2xl font-semibold">هیئت منصفه، حکم؟</h2>
          <p className="mt-2 text-muted">با شمارش سه، همه هم‌زمان دست بالا ببرند: اکثریت حکم است.</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Button variant="pop" onClick={() => judge(true)}>
              مجرم است
            </Button>
            <Button onClick={() => judge(false)}>بی‌گناه است</Button>
          </div>
        </>
      ) : null}
      {phase === "result" ? (
        <>
          <h2 className="mt-5 text-2xl font-semibold">{guilty ? "حکم: مجرم" : "حکم: بی‌گناه"}</h2>
          <p className="mt-2 text-muted">
            {guilty
              ? `دو امتیاز برای دادستان، ${kase.prosecutor.name}.`
              : `دو امتیاز برای ${kase.defender.name} و یک امتیاز برای ${kase.accused.name}.`}
          </p>
          <div className="mt-5 flex flex-col gap-2">
            <Button onClick={next}>پروندهٔ بعد</Button>
            <Button variant="secondary" onClick={onExit}>
              برگشت سر میز
            </Button>
          </div>
        </>
      ) : null}
    </PartyFrame>
  );
}
