import { useState } from "react";
import { SPY_PAIRS } from "@/lib/party/content";
import { GAMES } from "@/lib/party/catalog";
import { drawCard, shuffle } from "@/lib/party/draw";
import { playOk } from "@/lib/party/audio";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import type { Player, SpyPair } from "@/lib/party/types";
import { Button } from "@/components/ui/button";
import { Choice, Header, Note, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "spy")!.rule;

type Hand = { playerId: string; word: string; spy: boolean };

type Deal = {
  hands: Hand[];
  order: Player[];
  pair: SpyPair;
  spyId: string;
};

type Phase = "intro" | "cover" | "word" | "talk" | "voteCover" | "votePick" | "last" | "reveal";

function makeDeal(players: Player[]): Deal {
  const pair = drawCard("spy", SPY_PAIRS);
  const spy = shuffle(players)[0]!;
  return {
    pair,
    spyId: spy.id,
    order: shuffle(players),
    hands: players.map((player) => ({
      playerId: player.id,
      spy: player.id === spy.id,
      word: player.id === spy.id ? pair.spy : pair.civil,
    })),
  };
}

export function SpyGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [round, setRound] = useState(0);
  return <SpyMatch key={round} players={players} onExit={onExit} addLaughs={addLaughs} onReplay={() => setRound((n) => n + 1)} />;
}

function SpyMatch({
  players,
  onExit,
  addLaughs,
  onReplay,
}: {
  players: Player[];
  onExit: () => void;
  addLaughs: (ids: string[], n?: number) => void;
  onReplay: () => void;
}) {
  const [phase, setPhase] = useState<Phase>("intro");
  const [deal, setDeal] = useState<Deal | null>(null);
  const [cursor, setCursor] = useState(0);
  const [spoken, setSpoken] = useState(0);
  const [votes, setVotes] = useState<Record<string, string>>({});
  const [pick, setPick] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [stolen, setStolen] = useState(false);

  function start() {
    setDeal(makeDeal(players));
    setCursor(0);
    setSpoken(0);
    setVotes({});
    setPick(null);
    setPhase("cover");
  }

  if (!deal || phase === "intro") {
    return (
      <PartyFrame>
        <Header title="جاسوس" onBack={onExit} />
        <Rule>{rule}</Rule>
        <ul className="flex flex-col gap-3 text-pretty leading-normal text-muted">
          <li>یک نفر کلمهٔ متفاوت می‌گیرد و خودش هم نمی‌داند تنهاست.</li>
          <li>هر کس دو بار، فقط یک کلمه راهنما می‌گوید.</li>
          <li>رأی مخفی است. مساوی یعنی جاسوس در رفته.</li>
        </ul>
        <Button className="mt-6" onClick={start} disabled={players.length < 4}>
          پخش کلمه‌ها
        </Button>
      </PartyFrame>
    );
  }

  const seat = players[cursor];
  const hand = deal.hands.find((item) => item.playerId === seat?.id);
  const speaker = deal.order[spoken % deal.order.length];
  const talkRound = Math.floor(spoken / deal.order.length) + 1;

  function counts() {
    const tally = new Map<string, number>();
    for (const player of players) tally.set(player.id, 0);
    for (const target of Object.values(votes)) tally.set(target, (tally.get(target) ?? 0) + 1);
    return tally;
  }

  function closeVote(nextVotes: Record<string, string>) {
    const tally = new Map<string, number>();
    for (const player of players) tally.set(player.id, 0);
    for (const target of Object.values(nextVotes)) tally.set(target, (tally.get(target) ?? 0) + 1);
    const max = Math.max(...tally.values());
    const leaders = [...tally.entries()].filter(([, n]) => n === max).map(([id]) => id);
    const caught = leaders.length === 1 && leaders[0] === deal!.spyId;
    if (caught) setPhase("last");
    else settle(false, false);
  }

  function settle(tableWins: boolean, wordStolen: boolean) {
    const civilians = players.filter((p) => p.id !== deal!.spyId).map((p) => p.id);
    addLaughs(tableWins ? civilians : [deal!.spyId], wordStolen ? 2 : 1);
    playOk();
    setStolen(wordStolen);
    setNote(wordStolen ? "گیر افتاد، ولی کلمه را دزدید." : tableWins ? "جمع جاسوس را پیدا کرد." : "جاسوس در رفت.");
    setPhase("reveal");
  }

  const tally = phase === "reveal" ? counts() : null;
  const maxVotes = tally ? Math.max(...tally.values()) : 0;
  const accused = tally
    ? [...tally.entries()].filter(([, n]) => n === maxVotes && n > 0).map(([id]) => id)
    : [];
  const caught = accused.length === 1 && accused[0] === deal.spyId;

  return (
    <PartyFrame>
      <Header title="جاسوس" onBack={onExit} />

      {phase === "cover" && seat ? (
        <>
          <p className="text-sm text-muted">
            نفر {fa(cursor + 1)} از {fa(players.length)}
          </p>
          <h2 className="mt-2 text-2xl font-semibold">گوشی را بده به {seat.name}</h2>
          <p className="mt-3 text-pretty leading-normal text-muted">بقیه نگاه نکنند. فقط خودش کلمه را ببیند.</p>
          <Button className="mt-6" onClick={() => setPhase("word")}>
            کلمه‌ام را نشان بده
          </Button>
        </>
      ) : null}

      {phase === "word" && seat && hand ? (
        <>
          <p className="text-sm text-muted">{seat.name}، این کلمه فقط مال توست</p>
          <div className="paper mt-4 px-5 py-8 text-center">
            <h2 className="display text-3xl">{hand.word}</h2>
          </div>
          <p className="mt-4 text-pretty leading-normal text-muted">خوب به خاطر بسپار. بعد صفحه را بپوشان.</p>
          <Button
            className="mt-6"
            onClick={() => {
              if (cursor + 1 >= players.length) {
                setPhase("talk");
                return;
              }
              setCursor((n) => n + 1);
              setPhase("cover");
            }}
          >
            پوشاندم
          </Button>
        </>
      ) : null}

      {phase === "talk" && speaker ? (
        <>
          <p className="text-sm text-muted">گوشی وسط میز بماند. دور {fa(talkRound)} از ۲</p>
          <h2 className="mt-2 text-2xl font-semibold">نوبت {speaker.name}</h2>
          <p className="mt-3 text-pretty leading-normal text-muted">یک کلمه بگو. نه جمله، نه اشاره به حروف.</p>
          <Button
            className="mt-6"
            onClick={() => {
              if (spoken + 1 >= players.length * 2) {
                setCursor(0);
                setPick(null);
                setPhase("voteCover");
                return;
              }
              setSpoken((n) => n + 1);
            }}
          >
            گفته شد
          </Button>
        </>
      ) : null}

      {phase === "voteCover" && seat ? (
        <>
          <p className="text-sm text-muted">رأی مخفی</p>
          <h2 className="mt-2 text-2xl font-semibold">گوشی را بده به {seat.name}</h2>
          <Button className="mt-6" onClick={() => setPhase("votePick")}>
            انتخاب‌ها را نشان بده
          </Button>
        </>
      ) : null}

      {phase === "votePick" && seat ? (
        <>
          <h2 className="text-2xl font-semibold">{seat.name}، جاسوس کیست؟</h2>
          <div className="mt-4 flex flex-col gap-2">
            {players
              .filter((player) => player.id !== seat.id)
              .map((player) => (
                <Choice key={player.id} selected={pick === player.id} onClick={() => setPick(player.id)}>
                  {player.name}
                </Choice>
              ))}
          </div>
          <Button
            className="mt-4"
            disabled={!pick}
            onClick={() => {
              if (!pick) return;
              const next = { ...votes, [seat.id]: pick };
              setVotes(next);
              setPick(null);
              if (cursor + 1 >= players.length) {
                closeVote(next);
                return;
              }
              setCursor((n) => n + 1);
              setPhase("voteCover");
            }}
          >
            ثبت رأی و پوشاندن
          </Button>
        </>
      ) : null}

      {phase === "last" ? (
        <>
          <h2 className="text-2xl font-semibold">{players.find((p) => p.id === deal.spyId)?.name}، لو رفتی!</h2>
          <p className="mt-3 text-muted">آخرین فرصت: کلمهٔ جمع را بلند حدس بزن.</p>
          <div className="mt-6 flex flex-col gap-2">
            <Button onClick={() => settle(false, true)}>درست گفت</Button>
            <Button variant="secondary" onClick={() => settle(true, false)}>نتوانست</Button>
          </div>
        </>
      ) : null}

      {phase === "reveal" && tally ? (
        <>
          <p className="text-sm text-muted">نتیجه</p>
          <h2 className="mt-2 text-2xl font-semibold">{stolen ? "جاسوس کلمه را دزدید" : caught ? "جمع برنده شد" : "جاسوس در رفت"}</h2>
          <dl className="mt-5 flex flex-col gap-3 text-pretty leading-normal">
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
              <dt className="text-muted">کلمهٔ جمع</dt>
              <dd className="font-medium">{deal.pair.civil}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
              <dt className="text-muted">کلمهٔ جاسوس</dt>
              <dd className="font-medium">{deal.pair.spy}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
              <dt className="text-muted">جاسوس</dt>
              <dd className="font-medium">{players.find((p) => p.id === deal.spyId)?.name}</dd>
            </div>
          </dl>
          <ul className="mt-4 flex flex-col gap-2">
            {players.map((player) => (
              <li key={player.id} className="flex items-center justify-between text-sm">
                <span>{player.name}</span>
                <span className="tabular-nums text-muted">{fa(tally.get(player.id) ?? 0)} رأی</span>
              </li>
            ))}
          </ul>
          <Note>{note}</Note>
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={onReplay}>یک دست دیگر</Button>
            <Button variant="secondary" onClick={onExit}>
              برگشت سر میز
            </Button>
          </div>
        </>
      ) : null}
    </PartyFrame>
  );
}
