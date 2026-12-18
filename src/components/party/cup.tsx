import { useEffect } from "react";
import { Trophy } from "lucide-react";
import { playFanfare } from "@/lib/party/audio";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import { Button } from "@/components/ui/button";
import { Header, PartyFrame, Standings } from "@/components/party/chrome";

export function Cup({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const top = Math.max(0, ...players.map((p) => p.laughs));
  const winners = players.filter((p) => p.laughs === top);

  useEffect(() => {
    if (top > 0) playFanfare();
  }, [top]);

  return (
    <PartyFrame>
      <Header title="جام امشب" onBack={onExit} />
      <div className="cup-glow mx-auto mt-4 flex size-32 items-center justify-center rounded-full bg-accent text-accent-fg">
        <Trophy className="size-14" aria-hidden />
      </div>
      <p className="mt-8 text-center text-sm text-muted">{top > 0 ? "جام خنده می‌رسد به" : "هنوز کسی امتیاز نگرفته"}</p>
      <h2 className="display mt-1 text-center text-3xl">{top > 0 ? winners.map((p) => p.name).join(" و ") : "—"}</h2>
      {top > 0 ? <p className="mt-2 text-center tabular-nums text-muted">{fa(top)} امتیاز خنده</p> : null}
      <div className="mt-8">
        <Standings players={players} />
      </div>
      <Button className="mt-8" size="xl" onClick={onExit}>
        برگشت سر میز
      </Button>
    </PartyFrame>
  );
}
