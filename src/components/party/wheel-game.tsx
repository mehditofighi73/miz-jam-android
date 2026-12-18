import { useEffect, useRef, useState } from "react";
import { WHEEL } from "@/lib/party/content";
import { GAMES } from "@/lib/party/catalog";
import { deal, type Dealt } from "@/lib/party/engine";
import { drawCard } from "@/lib/party/draw";
import { playLand, playOk, playTick } from "@/lib/party/audio";
import { fa } from "@/lib/party/format";
import { useParty } from "@/lib/party/store";
import { pointerIndex, spinDestination, wedgePath } from "@/lib/party/wheel";
import { Button } from "@/components/ui/button";
import { Header, Note, PartyFrame, Rule } from "@/components/party/chrome";

const rule = GAMES.find((g) => g.id === "wheel")!.rule;

export function WheelGame({ onExit }: { onExit: () => void }) {
  const players = useParty((s) => s.players);
  const addLaughs = useParty((s) => s.addLaughs);
  const wheelRef = useRef<SVGGElement>(null);
  const spinning = useRef(false);
  const rotationRef = useRef(0);
  const rafRef = useRef(0);
  const [rotation, setRotation] = useState(0);
  const [busy, setBusy] = useState(false);
  const [landed, setLanded] = useState<number | null>(null);
  const [prompt, setPrompt] = useState<Dealt | null>(null);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (spinning.current) return;
    wheelRef.current?.setAttribute("transform", `rotate(${rotation} 50 50)`);
    rotationRef.current = rotation;
  }, [rotation]);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const n = players.length;
  const seg = n > 0 ? 360 / n : 360;

  function spin() {
    if (spinning.current || n < 2 || landed !== null) return;
    const index = Math.floor(Math.random() * n);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const turns = reduce ? 1 : 5 + Math.floor(Math.random() * 2);
    const from = rotationRef.current;
    const dest = spinDestination(from, index, n, turns);
    const duration = reduce ? 280 : 4800;
    const t0 = performance.now();
    let lastIdx = pointerIndex(from, n);
    spinning.current = true;
    setBusy(true);
    setNote("");

    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const eased = 1 - (1 - t) ** 4;
      const rot = from + (dest - from) * eased;
      wheelRef.current?.setAttribute("transform", `rotate(${rot} 50 50)`);
      const idx = pointerIndex(rot, n);
      if (idx !== lastIdx) {
        lastIdx = idx;
        playTick();
      }
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
        return;
      }
      spinning.current = false;
      rotationRef.current = dest;
      setRotation(dest);
      setLanded(index);
      setPrompt(deal(drawCard("wheel", WHEEL), players, players[index]!.id, 0.3));
      setBusy(false);
      playLand();
    };
    rafRef.current = requestAnimationFrame(step);
  }

  function finish(award: boolean) {
    if (landed === null) return;
    const player = players[landed];
    if (award && player) {
      addLaughs([player.id], prompt?.twist ? 2 : 1);
      setNote(`امتیاز خنده برای ${player.name} ثبت شد.`);
      playOk();
    } else {
      setNote("این دور بدون امتیاز رد شد.");
    }
    setLanded(null);
    setPrompt(null);
  }

  const winner = landed !== null ? players[landed] : null;

  return (
    <PartyFrame>
      <Header title="چرخ میز" onBack={onExit} />
      <Rule>{rule}</Rule>
      <div className={`relative mx-auto aspect-square w-full overflow-hidden ${winner ? "max-w-40" : "max-w-xs"}`}>
        <svg
          className="absolute top-0 left-1/2 z-10 -translate-x-1/2"
          width="22"
          height="16"
          viewBox="0 0 22 16"
          aria-hidden
        >
          <path d="M11 16 L0 0 H22 Z" fill="var(--color-accent)" />
        </svg>
        <svg viewBox="0 0 100 100" className="h-full w-full" role="img" aria-label="چرخ اسم‌ها">
          <g ref={wheelRef}>
            {players.map((player, i) => {
              const start = i * seg - seg / 2;
              const active = landed === i;
              const tone = i % 3;
              const fill = active
                ? "var(--color-paper)"
                : tone === 0
                  ? "var(--color-surface-2)"
                  : tone === 1
                    ? "var(--color-accent)"
                    : "var(--color-pop)";
              const ink = active
                ? "var(--color-paper-fg)"
                : tone === 0
                  ? "var(--color-fg)"
                  : tone === 1
                    ? "var(--color-accent-fg)"
                    : "var(--color-pop-fg)";
              const arc = ((2 * Math.PI * 31) / n) * 0.78;
              return (
                <g key={player.id}>
                  <path
                    d={wedgePath(start, start + seg)}
                    fill={fill}
                    stroke="var(--color-bg)"
                    strokeWidth={0.7}
                  />
                  <g transform={`rotate(${i * seg} 50 50)`}>
                    <text
                      x="50"
                      y="20"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fill={ink}
                      fontSize={n > 6 ? 3.3 : 4}
                      fontWeight={700}
                      fontFamily="Vazirmatn, sans-serif"
                      textLength={player.name.length > 6 ? arc : undefined}
                      lengthAdjust={player.name.length > 6 ? "spacing" : undefined}
                    >
                      {player.name}
                    </text>
                  </g>
                </g>
              );
            })}
          </g>
          <circle cx="50" cy="50" r="13" fill="var(--color-bg)" stroke="var(--color-accent)" strokeWidth={1.2} />
          <circle cx="50" cy="50" r="4" fill="var(--color-accent)" />
        </svg>
      </div>

      {winner && prompt ? (
        <section className="paper mt-6 p-5" data-winner={winner.name}>
          <p className="text-sm font-medium text-paper-muted">زیر نشانه</p>
          <h2 className="display mt-1 text-3xl">{winner.name}</h2>
          <p className="mt-4 text-pretty text-lg leading-normal">{prompt.text}</p>
          {prompt.twist ? <p className="mt-3 font-semibold text-pop">ورق غافلگیری، دو امتیاز: {prompt.twist}</p> : null}
          <div className="mt-5 flex flex-col gap-2">
            <Button onClick={() => finish(true)}>انجام شد</Button>
            <Button variant="secondary" onClick={() => finish(false)}>
              این دور رد شود
            </Button>
          </div>
        </section>
      ) : (
        <div className="mt-6">
          <Button onClick={spin} disabled={busy || n < 2}>
            {busy ? "چرخ می‌چرخد" : "بچرخان"}
          </Button>
          <p className="mt-3 text-sm text-muted">{fa(n)} نفر دور میز</p>
        </div>
      )}
      <Note>{note}</Note>
    </PartyFrame>
  );
}
