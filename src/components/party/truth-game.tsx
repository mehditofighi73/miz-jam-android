import { useState } from "react";
import { DARES, TRUTHS } from "@/lib/party/content";
import { GAMES } from "@/lib/party/catalog";
import { drawCard } from "@/lib/party/draw";
import { playOk } from "@/lib/party/audio";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import type { Card } from "@/lib/party/types";
import { Button } from "@/components/ui/button";
import { Header, Note, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "truth")!.rule;

export function TruthGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [turn, setTurn] = useState(0);
  const [kind, setKind] = useState<"truth" | "dare" | null>(null);
  const [card, setCard] = useState<Card | null>(null);
  const [redraws, setRedraws] = useState(0);
  const [note, setNote] = useState("");

  const player = players[turn % Math.max(players.length, 1)];

  function pick(next: "truth" | "dare") {
    setKind(next);
    setCard(drawCard(next, next === "truth" ? TRUTHS : DARES));
    setRedraws(0);
    setNote("");
  }

  function redraw() {
    if (!kind || redraws >= 1) return;
    setCard(drawCard(kind, kind === "truth" ? TRUTHS : DARES));
    setRedraws(1);
  }

  function advance(award: boolean) {
    if (!player) return;
    if (award) {
      addLaughs([player.id]);
      setNote(`یک امتیاز برای ${player.name}. نوبت نفر بعد.`);
      playOk();
    } else {
      setNote("رد شد. نوبت نفر بعد.");
    }
    setTurn((value) => value + 1);
    setKind(null);
    setCard(null);
    setRedraws(0);
  }

  if (!player) return null;

  return (
    <PartyFrame>
      <Header title="حقیقت یا جرأت" onBack={onExit} />
      <Rule>{rule}</Rule>
      <p className="text-sm text-muted">
        نوبت {fa((turn % players.length) + 1)} از {fa(players.length)}
      </p>
      <h2 className="display mt-1 text-3xl">{player.name}</h2>

      {card && kind ? (
        <Paper kicker={kind === "truth" ? "حقیقت" : "جرأت"}>
          <p className="text-pretty text-lg leading-normal">{card.text}</p>
          <div className="mt-5 flex flex-col gap-2">
            <Button onClick={() => advance(true)}>انجام شد</Button>
            {redraws < 1 ? (
              <Button variant="secondary" onClick={redraw}>
                یک کارت دیگر
              </Button>
            ) : null}
            <Button variant="ghost" className="text-paper-fg" onClick={() => advance(false)}>
              رد کن
            </Button>
          </div>
        </Paper>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button onClick={() => pick("truth")}>حقیقت</Button>
          <Button variant="pop" onClick={() => pick("dare")}>
            جرأت
          </Button>
        </div>
      )}
      <Note>{note}</Note>
    </PartyFrame>
  );
}
