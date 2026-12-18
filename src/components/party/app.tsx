import { useEffect, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ChevronDown, ChevronUp, X } from "lucide-react";
import { GAMES, type GameInfo } from "@/lib/party/catalog";
import { unlockAudio } from "@/lib/party/audio";
import { fa } from "@/lib/party/format";
import { THEMES, useParty } from "@/lib/party/store";
import type { Screen } from "@/lib/party/types";
import { Button } from "@/components/ui/button";
import { Cup } from "@/components/party/cup";
import { Header, PartyFrame, Standings, SoundToggle, ThemeToggle } from "@/components/party/chrome";
import { CourtGame } from "@/components/party/court-game";
import { FuseGame } from "@/components/party/fuse-game";
import { SmuggleGame } from "@/components/party/smuggle-game";
import { WaveGame } from "@/components/party/wave-game";
import { EitherGame } from "@/components/party/either-game";
import { LikelyGame } from "@/components/party/likely-game";
import { SpyGame } from "@/components/party/spy-game";
import { TabooGame } from "@/components/party/taboo-game";
import { TruthGame } from "@/components/party/truth-game";
import { WheelGame } from "@/components/party/wheel-game";

const SAMPLES = ["سارا", "کیان", "نیلوفر", "آرمین"];

export function PartyApp() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const hydrated = useParty((s) => s.hydrated);
  const theme = useParty((s) => s.theme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEMES.find((t) => t.id === theme)?.bg ?? "#0d1433");
  }, [theme]);

  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  useEffect(() => {
    let live = true;
    void useParty.persist.rehydrate().finally(() => {
      if (live) useParty.setState({ hydrated: true });
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <main>
      {screen === "welcome" ? <Welcome hydrated={hydrated} onGo={setScreen} /> : null}
      {screen === "guests" ? <Guests onGo={setScreen} /> : null}
      {screen === "table" ? <Table onGo={setScreen} /> : null}
      {screen === "cup" ? <Cup onExit={() => setScreen("table")} /> : null}
      {screen === "wheel" ? <WheelGame onExit={() => setScreen("table")} /> : null}
      {screen === "truth" ? <TruthGame onExit={() => setScreen("table")} /> : null}
      {screen === "either" ? <EitherGame onExit={() => setScreen("table")} /> : null}
      {screen === "spy" ? <SpyGame onExit={() => setScreen("table")} /> : null}
      {screen === "taboo" ? <TabooGame onExit={() => setScreen("table")} /> : null}
      {screen === "wave" ? <WaveGame onExit={() => setScreen("table")} /> : null}
      {screen === "smuggle" ? <SmuggleGame onExit={() => setScreen("table")} /> : null}
      {screen === "court" ? <CourtGame onExit={() => setScreen("table")} /> : null}
      {screen === "fuse" ? <FuseGame onExit={() => setScreen("table")} /> : null}
      {screen === "likely" ? <LikelyGame onExit={() => setScreen("table")} /> : null}
    </main>
  );
}

function Welcome({ hydrated, onGo }: { hydrated: boolean; onGo: (screen: Screen) => void }) {
  const players = useParty((s) => s.players);
  const ready = hydrated && players.length >= 2;

  return (
    <PartyFrame>
      <div className="mb-6 flex items-center justify-between">
        <p className="text-sm font-medium text-accent">دور یک میز</p>
        <div className="flex">
          <ThemeToggle />
          <SoundToggle />
        </div>
      </div>
      <TableMark names={players.map((player) => player.name)} />
      <h1 className="display mt-6 text-3xl">میز جام</h1>
      <p className="mt-3 max-w-md text-pretty text-lg leading-normal text-muted">
        یک گوشی وسط جمع. نوبت که شد، بده دست نفر بعد. خنده این‌جا امتیاز دارد.
      </p>
      <div className="mt-8 flex flex-col gap-2">
        {!hydrated ? <div className="h-14" /> : null}
        {ready ? (
          <>
            <Button size="xl" onClick={() => onGo("table")}>
              برگرد سر میز
            </Button>
            <Button size="xl" variant="secondary" onClick={() => onGo("guests")}>
              ویرایش جمع
            </Button>
          </>
        ) : hydrated ? (
          <Button size="xl" onClick={() => onGo("guests")}>
            شروع دورهمی
          </Button>
        ) : null}
      </div>
      <ul className="mt-8 flex flex-col gap-2">
        {GAMES.map((game) => (
          <GameTile key={game.id} game={game} hint={game.blurb} />
        ))}
      </ul>
    </PartyFrame>
  );
}

function Guests({ onGo }: { onGo: (screen: Screen) => void }) {
  const players = useParty((s) => s.players);
  const addPlayer = useParty((s) => s.addPlayer);
  const removePlayer = useParty((s) => s.removePlayer);
  const movePlayer = useParty((s) => s.movePlayer);
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  function submit() {
    const message = addPlayer(name);
    if (message) {
      setError(message);
      return;
    }
    setName("");
    setError("");
  }

  function fillSamples() {
    for (const sample of SAMPLES) {
      if (useParty.getState().players.length >= 4) break;
      useParty.getState().addPlayer(sample);
    }
    setError("");
  }

  return (
    <PartyFrame>
      <Header title="جمع" onBack={() => onGo(players.length >= 2 ? "table" : "welcome")} />
      <p className="text-pretty leading-normal text-muted">
        اسم‌ها را به ترتیب نشستن بنویسید. نوبت بازی‌ها همین ترتیب را دنبال می‌کند. از دو تا هشت نفر.
      </p>
      <form
        className="mt-5 flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <label className="text-sm font-medium" htmlFor="guest-name">
          اسم
        </label>
        <input
          id="guest-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={12}
          autoComplete="off"
          placeholder="مثلاً سارا"
          className="h-12 w-full rounded-md border border-border bg-surface px-4 text-base text-fg outline-none placeholder:text-subtle focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        />
        {error ? (
          <p className="text-sm text-danger" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit">نشستن سر میز</Button>
      </form>
      {players.length < 4 ? (
        <Button className="mt-2" variant="secondary" onClick={fillSamples}>
          چهار اسم نمونه
        </Button>
      ) : null}
      <ul className="mt-6 flex flex-col gap-2">
        {players.map((player, index) => (
          <li
            key={player.id}
            className="flex items-center gap-2 rounded-lg border border-border bg-surface py-2 ps-4 pe-2"
          >
            <span className="w-6 tabular-nums text-sm text-muted">{fa(index + 1)}</span>
            <span className="flex-1 truncate font-medium">{player.name}</span>
            <IconButton label="زودتر در نوبت" onClick={() => movePlayer(player.id, -1)} disabled={index === 0}>
              <ChevronUp className="size-5" />
            </IconButton>
            <IconButton
              label="دیرتر در نوبت"
              onClick={() => movePlayer(player.id, 1)}
              disabled={index === players.length - 1}
            >
              <ChevronDown className="size-5" />
            </IconButton>
            <IconButton label={`حذف ${player.name}`} onClick={() => removePlayer(player.id)}>
              <X className="size-5" />
            </IconButton>
          </li>
        ))}
      </ul>
      <Button className="mt-6" size="xl" disabled={players.length < 2} onClick={() => onGo("table")}>
        برو سر میز
      </Button>
    </PartyFrame>
  );
}

function IconButton({
  label,
  children,
  ...props
}: { label: string; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      aria-label={label}
      className="inline-flex size-11 items-center justify-center rounded-md text-fg disabled:opacity-30"
      {...props}
    >
      {children}
    </button>
  );
}

function Table({ onGo }: { onGo: (screen: Screen) => void }) {
  const players = useParty((s) => s.players);
  const resetLaughs = useParty((s) => s.resetLaughs);
  const clearPlayers = useParty((s) => s.clearPlayers);
  const [arm, setArm] = useState<"none" | "scores" | "night">("none");
  const anyScore = players.some((p) => p.laughs > 0);

  return (
    <PartyFrame>
      <Header title="میز" onBack={() => onGo("welcome")} />
      <div className="mb-6 flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-muted">امتیاز خنده</p>
          <h2 className="mt-1 text-xl font-semibold">{anyScore ? "شب تا اینجا" : "هنوز امتیازی نیست"}</h2>
        </div>
        <Button variant="secondary" size="md" onClick={() => onGo("guests")}>
          جمع
        </Button>
      </div>
      <Standings players={players} />
      <h2 className="mt-8 text-xl font-semibold">بازی امشب</h2>
      <ul className="mt-3 flex flex-col gap-2">
        {GAMES.map((game) => {
          const open = players.length >= game.min;
          return (
            <GameTile
              key={game.id}
              game={game}
              hint={open ? game.blurb : `حداقل ${fa(game.min)} نفر`}
              disabled={!open}
              onClick={() => onGo(game.id)}
            />
          );
        })}
      </ul>
      <div className="mt-8 flex flex-col gap-2">
        <Button size="xl" disabled={!anyScore} onClick={() => onGo("cup")}>
          اعلام جام امشب
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            if (arm !== "scores") {
              setArm("scores");
              return;
            }
            resetLaughs();
            setArm("none");
          }}
        >
          {arm === "scores" ? "بله، امتیازها صفر شود" : "صفر کردن امتیاز"}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            if (arm !== "night") {
              setArm("night");
              return;
            }
            clearPlayers();
            setArm("none");
            onGo("welcome");
          }}
        >
          {arm === "night" ? "بله، جمع پاک شود" : "بستن شب"}
        </Button>
      </div>
    </PartyFrame>
  );
}

function GameTile({
  game,
  hint,
  disabled,
  onClick,
}: {
  game: GameInfo;
  hint: string;
  disabled?: boolean;
  onClick?: () => void;
}) {
  const body = (
    <>
      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-fg">
        <game.icon className="size-5" aria-hidden />
      </span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 font-medium">
          {game.title}
          <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs font-normal text-muted">از {fa(game.min)} نفر</span>
        </span>
        <span className="mt-1 block text-sm leading-normal text-muted">{hint}</span>
      </span>
    </>
  );
  const className =
    "flex w-full items-start gap-3 rounded-lg border border-border bg-surface p-4 text-start disabled:opacity-40";
  if (!onClick) return <li className={className}>{body}</li>;
  return (
    <li>
      <button type="button" className={className} disabled={disabled} onClick={onClick}>
        {body}
      </button>
    </li>
  );
}

function TableMark({ names }: { names: string[] }) {
  const count = Math.max(names.length, 5);
  const seats = Array.from({ length: count }, (_, index) => names[index] ?? "");
  return (
    <svg viewBox="0 0 120 120" className="mx-auto size-40" role="img" aria-label="میز گرد">
      <circle cx="60" cy="60" r="34" fill="var(--color-surface)" stroke="var(--color-border)" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="16" fill="var(--color-accent)" />
      <circle cx="60" cy="60" r="6" fill="var(--color-bg)" />
      {seats.map((name, index) => {
        const angle = (index / count) * Math.PI * 2 - Math.PI / 2;
        const x = 60 + Math.cos(angle) * 48;
        const y = 60 + Math.sin(angle) * 48;
        const filled = name.length > 0;
        return (
          <g key={`${index}-${name}`}>
            <circle
              cx={x}
              cy={y}
              r="8"
              fill={filled ? "var(--color-paper)" : "var(--color-surface-2)"}
              stroke="var(--color-border)"
              strokeWidth="1"
            />
            {filled ? (
              <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--color-paper-fg)"
                fontSize="7"
                fontWeight="700"
                fontFamily="Vazirmatn, sans-serif"
              >
                {name.slice(0, 1)}
              </text>
            ) : null}
          </g>
        );
      })}
    </svg>
  );
}
