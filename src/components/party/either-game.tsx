import { useState } from "react";
import { EITHER } from "@/lib/party/content";
import { GAMES } from "@/lib/party/catalog";
import { drawCard } from "@/lib/party/draw";
import { playOk } from "@/lib/party/audio";
import { useParty } from "@/lib/party/store";
import { Button } from "@/components/ui/button";
import { Choice, Header, Note, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "either")!.rule;

export function EitherGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [turn, setTurn] = useState(0);
  const [card, setCard] = useState(() => drawCard("either", EITHER));
  const [phase, setPhase] = useState<"cover" | "secret" | "guess" | "reveal">("cover");
  const [secret, setSecret] = useState("");
  const [hits, setHits] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const target = players[turn % Math.max(players.length, 1)];

  if (!target) return null;

  function finish() {
    if (!target) return;
    addLaughs(hits.length ? hits : [target.id], hits.length ? 1 : 2);
    setNote(hits.length ? "ذهن‌خوان‌ها امتیاز گرفتند." : `کسی ${target.name} را نشناخت: دو امتیاز برای خودش.`);
    playOk();
    setTurn((n) => n + 1);
    setCard(drawCard("either", EITHER));
    setHits([]);
    setPhase("cover");
  }

  return (
    <PartyFrame>
      <Header title="ذهن‌خوان" onBack={onExit} />
      <Rule>{rule}</Rule>
      {phase === "cover" ? (
        <>
          <h2 className="text-2xl font-semibold">گوشی را بده به {target.name}</h2>
          <Button className="mt-6" onClick={() => setPhase("secret")}>من {target.name} هستم</Button>
        </>
      ) : null}
      {phase === "secret" ? (
        <Paper kicker="مخفی انتخاب کن">
          <div className="flex flex-col gap-2">
            {[card.left, card.right].map((option) => (
              <Button key={option} onClick={() => { setSecret(option); setPhase("guess"); }}>{option}</Button>
            ))}
          </div>
        </Paper>
      ) : null}
      {phase === "guess" ? (
        <>
          <Paper kicker={`${target.name} کدام را انتخاب کرد؟`}>
            <p className="display text-3xl">{card.left}</p>
            <p className="my-3 text-paper-muted">یا</p>
            <p className="display text-3xl text-pop">{card.right}</p>
          </Paper>
          <p className="mt-4 text-muted">بحث کنید، بعد با شمارش سه همه حدسشان را بگویند. {target.name} فقط پوکرفیس!</p>
          <Button className="mt-4" onClick={() => setPhase("reveal")}>رو کن</Button>
        </>
      ) : null}
      {phase === "reveal" ? (
        <>
          <Paper kicker={`انتخاب ${target.name}`}>
            <p className="display text-3xl">{secret}</p>
          </Paper>
          <p className="mt-4 text-muted">کی درست حدس زد؟</p>
          <div className="mt-2 flex flex-col gap-2">
            {players.filter((p) => p.id !== target.id).map((p) => (
              <Choice key={p.id} selected={hits.includes(p.id)} onClick={() => setHits((h) => h.includes(p.id) ? h.filter((id) => id !== p.id) : [...h, p.id])}>
                {p.name}
              </Choice>
            ))}
            <Button onClick={finish}>ثبت و نفر بعد</Button>
          </div>
        </>
      ) : null}
      <Note>{note}</Note>
    </PartyFrame>
  );
}
