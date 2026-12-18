import { useEffect, useRef, useState } from "react";
import { FUSE } from "@/lib/party/content";
import { GAMES } from "@/lib/party/catalog";
import { drawCard } from "@/lib/party/draw";
import { playBuzz, playTick } from "@/lib/party/audio";
import { useParty } from "@/lib/party/store";
import { Button } from "@/components/ui/button";
import { Header, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "fuse")!.rule;

export function FuseGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [phase, setPhase] = useState<"ready" | "lit" | "boom">("ready");
  const [cat, setCat] = useState(() => drawCard("fuse", FUSE));
  const [holder, setHolder] = useState(0);
  const holderRef = useRef(0);
  const n = Math.max(players.length, 1);

  useEffect(() => {
    if (phase !== "lit") return;
    const total = 18000 + Math.random() * 27000;
    const t0 = Date.now();
    let id = 0;
    const step = () => {
      const left = total - (Date.now() - t0);
      if (left <= 0) {
        playBuzz();
        const loser = players[holderRef.current % n];
        addLaughs(players.filter((p) => p.id !== loser?.id).map((p) => p.id));
        setPhase("boom");
        return;
      }
      playTick();
      id = window.setTimeout(step, Math.max(140, Math.min(650, left / 14)));
    };
    step();
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function pass() {
    holderRef.current = (holderRef.current + 1) % n;
    setHolder(holderRef.current);
  }

  const current = players[holder % n];
  if (!current) return null;

  return (
    <PartyFrame>
      <Header title="فتیله" onBack={onExit} />
      {phase === "ready" ? <Rule>{rule}</Rule> : null}
      {phase !== "boom" ? (
        <Paper kicker="موضوع">
          <h2 className="display text-3xl leading-tight">{cat.text}</h2>
        </Paper>
      ) : null}
      {phase === "ready" ? (
        <>
          <p className="mt-5 text-muted">اول از {current.name}. فتیله نامعلوم می‌سوزد.</p>
          <Button className="mt-4" onClick={() => setPhase("lit")}>
            فتیله را روشن کن
          </Button>
        </>
      ) : null}
      {phase === "lit" ? (
        <>
          <h2 className="mt-6 text-center text-3xl font-semibold">{current.name}</h2>
          <p className="mt-2 text-center text-muted">یک مورد تازه بگو و زود پاس بده!</p>
          <Button variant="pop" className="mt-6" onClick={pass}>
            گفتم، پاس!
          </Button>
        </>
      ) : null}
      {phase === "boom" ? (
        <>
          <h2 className="display mt-8 text-center text-4xl">ترکید!</h2>
          <p className="mt-3 text-center text-lg">توی دست {current.name} ترکید. بقیه یک امتیاز گرفتند.</p>
          <div className="mt-8 flex flex-col gap-2">
            <Button
              onClick={() => {
                setCat(drawCard("fuse", FUSE));
                setPhase("ready");
              }}
            >
              دور بعد (شروع با {current.name})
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
