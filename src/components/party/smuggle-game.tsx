import { useState } from "react";
import { SMUGGLE, STORY } from "@/lib/party/content";
import { drawCard, shuffle } from "@/lib/party/draw";
import { playOk } from "@/lib/party/audio";
import { GAMES } from "@/lib/party/catalog";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import { Button } from "@/components/ui/button";
import { Header, Paper, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "smuggle")!.rule;
type Phase = "intro" | "cover" | "word" | "story" | "judge" | "done";

export function SmuggleGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const [phase, setPhase] = useState<Phase>("intro");
  const [words, setWords] = useState<string[]>([]);
  const [opener, setOpener] = useState("");
  const [cursor, setCursor] = useState(0);
  const [spoken, setSpoken] = useState(0);
  const [slipped, setSlipped] = useState<string[]>([]);
  const n = players.length;
  const seat = players[cursor % Math.max(n, 1)];
  const speaker = players[spoken % Math.max(n, 1)];

  function start() {
    setWords(shuffle(SMUGGLE).slice(0, n).map((c) => c.text));
    setOpener(drawCard("story", STORY).text);
    setCursor(0);
    setSpoken(0);
    setSlipped([]);
    setPhase("cover");
  }

  function mark(unnoticed: boolean) {
    if (!seat) return;
    if (unnoticed) {
      addLaughs([seat.id], 2);
      playOk();
      setSlipped((s) => [...s, seat.name]);
    }
    if (cursor + 1 >= n) setPhase("done");
    else setCursor((c) => c + 1);
  }

  return (
    <PartyFrame>
      <Header title="قاچاق کلمه" onBack={onExit} />
      {phase === "intro" ? (
        <>
          <Rule>{rule}</Rule>
          <ul className="flex flex-col gap-3 leading-normal text-muted">
            <li>هر کس یک کلمهٔ نامربوط می‌گیرد.</li>
            <li>قصه‌ای جمعی ساخته می‌شود و هر نفر دو بار یک جمله اضافه می‌کند.</li>
            <li>کلمه را باید طبیعی وسط حرف جا داد، بی‌آنکه کسی شک کند.</li>
          </ul>
          <Button className="mt-6" onClick={start} disabled={n < 3}>
            پخش کلمه‌ها
          </Button>
        </>
      ) : null}
      {phase === "cover" && seat ? (
        <>
          <h2 className="text-2xl font-semibold">گوشی را بده به {seat.name}</h2>
          <p className="mt-3 text-muted">بقیه نگاه نکنند.</p>
          <Button className="mt-6" onClick={() => setPhase("word")}>
            کلمه‌ام را نشان بده
          </Button>
        </>
      ) : null}
      {phase === "word" && seat ? (
        <>
          <Paper kicker={`${seat.name}، کلمهٔ قاچاق تو`}>
            <h2 className="display py-4 text-center text-4xl">{words[cursor]}</h2>
          </Paper>
          <p className="mt-4 text-muted">دو بار در قصه جایش بده، طوری که کسی شک نکند.</p>
          <Button
            className="mt-4"
            onClick={() => {
              if (cursor + 1 >= n) {
                setCursor(0);
                setPhase("story");
              } else {
                setCursor((c) => c + 1);
                setPhase("cover");
              }
            }}
          >
            پوشاندم
          </Button>
        </>
      ) : null}
      {phase === "story" && speaker ? (
        <>
          <Paper kicker="آغاز قصه">
            <p className="text-lg leading-normal">{opener}</p>
          </Paper>
          <p className="mt-5 text-sm text-muted">گوشی وسط میز · دور {fa(Math.floor(spoken / n) + 1)} از ۲</p>
          <h2 className="mt-1 text-2xl font-semibold">نوبت {speaker.name}: یک جمله ادامه بده</h2>
          <Button
            className="mt-6"
            onClick={() => {
              if (spoken + 1 >= n * 2) {
                setCursor(0);
                setPhase("judge");
              } else setSpoken((c) => c + 1);
            }}
          >
            گفته شد
          </Button>
        </>
      ) : null}
      {phase === "judge" && seat ? (
        <>
          <p className="text-sm text-muted">لحظهٔ افشا</p>
          <h2 className="mt-1 text-2xl font-semibold">
            {seat.name}، کلمه‌ات «{words[cursor]}» بود
          </h2>
          <p className="mt-3 text-muted">اگر کسی وسط قصه شک کرد و درست گفت کلمه کدام بود، لو رفته.</p>
          <div className="mt-6 flex flex-col gap-2">
            <Button onClick={() => mark(true)}>کسی نفهمید: دو امتیاز</Button>
            <Button variant="secondary" onClick={() => mark(false)}>
              لو رفت یا نگفتم
            </Button>
          </div>
        </>
      ) : null}
      {phase === "done" ? (
        <>
          <h2 className="text-2xl font-semibold">قاچاقچی‌های موفق</h2>
          <p className="mt-3 text-lg">{slipped.join("، ") || "این بار هیچ‌کس"}</p>
          <div className="mt-6 flex flex-col gap-2">
            <Button onClick={start}>قصهٔ تازه</Button>
            <Button variant="secondary" onClick={onExit}>
              برگشت سر میز
            </Button>
          </div>
        </>
      ) : null}
    </PartyFrame>
  );
}
