import { useState } from "react";
import { WAVES } from "@/lib/party/content";
import { drawCard } from "@/lib/party/draw";
import { playOk } from "@/lib/party/audio";
import { GAMES } from "@/lib/party/catalog";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import { Button } from "@/components/ui/button";
import { Header, Note, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "wave")!.rule;
const roll = () => 8 + Math.floor(Math.random() * 85);

function Spectrum({ target, guess }: { target?: number; guess?: number }) {
  const at = (v: number) => ({ insetInlineStart: `${v}%`, marginInlineStart: -8 });
  return (
    <div
      className="relative my-8 h-4 rounded-full"
      style={{ background: "linear-gradient(to left, var(--color-pop), var(--color-surface-2), var(--color-accent))" }}
    >
      {target !== undefined ? <span className="absolute -top-3 h-10 w-4 rounded-sm bg-paper-fg" style={at(target)} /> : null}
      {guess !== undefined ? <span className="absolute top-0 size-4 rounded-full bg-accent ring-2 ring-paper-fg" style={at(guess)} /> : null}
    </div>
  );
}

export function WaveGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [turn, setTurn] = useState(0);
  const [card, setCard] = useState(() => drawCard("wave", WAVES));
  const [target, setTarget] = useState(roll);
  const [guess, setGuess] = useState(50);
  const [phase, setPhase] = useState<"cover" | "see" | "guess" | "reveal">("cover");
  const [note, setNote] = useState("");
  const psychic = players[turn % Math.max(players.length, 1)];
  if (!psychic) return null;
  const pid = psychic.id;
  const pname = psychic.name;
  const miss = Math.abs(target - guess);
  const pts = miss <= 6 ? 3 : miss <= 14 ? 2 : miss <= 24 ? 1 : 0;

  function reveal() {
    if (pts) {
      addLaughs([pid], pts);
      playOk();
    }
    if (miss <= 6) addLaughs(players.filter((p) => p.id !== pid).map((p) => p.id));
    setNote(
      pts
        ? `${pname}: ${fa(pts)} امتیاز${miss <= 6 ? "؛ بقیه هم هم‌موج بودند و یک امتیاز گرفتند" : ""}.`
        : "ناهم‌موج! این دور کسی امتیاز نگرفت.",
    );
    setPhase("reveal");
  }

  function next() {
    setTurn((n) => n + 1);
    setCard(drawCard("wave", WAVES));
    setTarget(roll());
    setGuess(50);
    setNote("");
    setPhase("cover");
  }

  const poles = (
    <div className="flex justify-between gap-4 text-lg font-semibold">
      <span>{card.left}</span>
      <span>{card.right}</span>
    </div>
  );

  return (
    <PartyFrame>
      <Header title="هم‌موج" onBack={onExit} />
      <Rule>{rule}</Rule>
      {phase === "cover" ? (
        <>
          <h2 className="text-2xl font-semibold">گوشی را بده به {pname}</h2>
          <p className="mt-3 text-muted">بقیه نگاه نکنند. {pname} هدف مخفی را می‌بیند و یک سرنخ می‌سازد.</p>
          <Button className="mt-6" onClick={() => setPhase("see")}>
            هدف را نشان بده
          </Button>
        </>
      ) : null}
      {phase === "see" ? (
        <>
          <Paper kicker="هدف فقط برای توست">
            {poles}
            <Spectrum target={target} />
          </Paper>
          <p className="mt-4 text-muted">یک سرنخ فکر کن؛ نه عدد، نه خود دو سر طیف. بعد گوشی را وسط میز بگذار.</p>
          <Button className="mt-4" onClick={() => setPhase("guess")}>
            پوشاندم
          </Button>
        </>
      ) : null}
      {phase === "guess" ? (
        <>
          <Paper kicker={`سرنخ ${pname} را بشنوید و نشانگر را بگذارید`}>
            {poles}
            <Spectrum guess={guess} />
            <input
              type="range"
              min={0}
              max={100}
              value={guess}
              onChange={(e) => setGuess(Number(e.target.value))}
              className="w-full"
              style={{ accentColor: "var(--color-pop)" }}
              aria-label="نشانگر حدس"
            />
          </Paper>
          <Button className="mt-5" onClick={reveal}>
            رو کن
          </Button>
        </>
      ) : null}
      {phase === "reveal" ? (
        <>
          <Paper kicker="نتیجه">
            {poles}
            <Spectrum target={target} guess={guess} />
          </Paper>
          <Note>{note}</Note>
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={next}>دور بعد</Button>
            <Button variant="secondary" onClick={onExit}>
              برگشت سر میز
            </Button>
          </div>
        </>
      ) : null}
    </PartyFrame>
  );
}
