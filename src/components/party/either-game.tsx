import { useState } from "react";
import { EITHER } from "@/lib/party/content";
import { GAMES } from "@/lib/party/catalog";
import { drawCard } from "@/lib/party/draw";
import { playOk } from "@/lib/party/audio";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import type { EitherCard } from "@/lib/party/types";
import { Button } from "@/components/ui/button";
import { Choice, Header, Note, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "either")!.rule;

export function EitherGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [card, setCard] = useState<EitherCard>(() => drawCard("either", EITHER));
  const [index, setIndex] = useState(1);
  const [awarding, setAwarding] = useState(false);
  const [note, setNote] = useState("");

  function next() {
    setCard(drawCard("either", EITHER));
    setIndex((n) => n + 1);
    setAwarding(false);
  }

  function award(id: string) {
    const player = players.find((p) => p.id === id);
    if (!player) return;
    addLaughs([id]);
    playOk();
    setNote(`یک امتیاز خنده برای ${player.name}.`);
    next();
  }

  return (
    <PartyFrame>
      <Header title="این یا اون" onBack={onExit} />
      <Rule>{rule}</Rule>
      <p className="text-sm text-muted">کارت {fa(index)} · گوشی وسط میز</p>
      <Paper kicker="هم‌زمان بگویید">
        <p className="display text-3xl leading-tight">{card.left}</p>
        <p className="my-3 text-sm font-medium text-paper-muted">یا</p>
        <p className="display text-3xl leading-tight text-pop">{card.right}</p>
      </Paper>
      {awarding ? (
        <div className="mt-4 flex flex-col gap-2">
          <p className="text-sm text-muted">بامزه‌ترین دلیل مالِ کی بود؟</p>
          {players.map((player) => (
            <Choice key={player.id} onClick={() => award(player.id)}>
              {player.name}
            </Choice>
          ))}
          <Button variant="ghost" onClick={() => setAwarding(false)}>
            بی‌خیال امتیاز
          </Button>
        </div>
      ) : (
        <div className="mt-5 flex flex-col gap-2">
          <Button onClick={next}>کارت بعد</Button>
          <Button variant="secondary" onClick={() => setAwarding(true)}>
            امتیاز خنده به یکی
          </Button>
        </div>
      )}
      <Note>{note}</Note>
    </PartyFrame>
  );
}
