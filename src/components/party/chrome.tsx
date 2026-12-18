import type { ButtonHTMLAttributes, ReactNode } from "react";
import { ArrowRight, Crown, Palette, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fa } from "@/lib/party/format";
import { THEMES, useParty } from "@/lib/party/store";
import type { Player } from "@/lib/party/types";
import { cn } from "@/lib/utils";

export function PartyFrame({ children }: { children: ReactNode }) {
  return <div className="party-shell rise">{children}</div>;
}

export function Header({
  title,
  onBack,
}: {
  title: string;
  onBack?: () => void;
}) {
  return (
    <header className="mb-6 grid grid-cols-[auto_1fr_auto] items-center gap-3">
      <div>
        {onBack ? (
          <Button variant="ghost" size="icon" onClick={onBack} aria-label="بازگشت">
            <ArrowRight className="size-5" />
          </Button>
        ) : (
          <span className="block size-11" />
        )}
      </div>
      <h1 className="truncate text-center text-lg font-semibold">{title}</h1>
      <div className="flex">
        <ThemeToggle />
        <SoundToggle />
      </div>
    </header>
  );
}

export function SoundToggle() {
  const sound = useParty((s) => s.sound);
  const toggleSound = useParty((s) => s.toggleSound);
  const Icon = sound ? Volume2 : VolumeX;
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={sound}
      aria-label={sound ? "قطع صدا" : "وصل صدا"}
      onClick={toggleSound}
    >
      <Icon className="size-5" />
    </Button>
  );
}

export function Rule({ children }: { children: string }) {
  return (
    <details className="mb-5 rounded-lg border border-border bg-surface px-4 py-3">
      <summary className="font-medium">قانون</summary>
      <p className="mt-3 text-pretty text-sm leading-normal text-muted">{children}</p>
    </details>
  );
}

export function Paper({
  kicker,
  children,
}: {
  kicker?: string;
  children: ReactNode;
}) {
  return (
    <section className="paper mt-5 p-5">
      {kicker ? <p className="text-sm font-medium text-paper-muted">{kicker}</p> : null}
      <div className={kicker ? "mt-2" : undefined}>{children}</div>
    </section>
  );
}
export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="mt-3 min-h-6 text-pretty text-sm leading-normal text-muted" aria-live="polite">
      {children}
    </p>
  );
}

export function Choice({
  selected,
  className,
  ...props
}: { selected?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={cn(
        "flex min-h-12 w-full items-center rounded-md border px-4 text-start font-medium",
        selected
          ? "border-transparent bg-accent text-accent-fg"
          : "border-border bg-surface text-fg",
        className,
      )}
      {...props}
    />
  );
}

export function ThemeToggle() {
  const theme = useParty((s) => s.theme);
  const cycleTheme = useParty((s) => s.cycleTheme);
  const label = THEMES.find((t) => t.id === theme)?.label ?? "";
  return (
    <Button variant="ghost" size="icon" aria-label={`تم رنگی: ${label}`} onClick={cycleTheme}>
      <Palette className="size-5" />
    </Button>
  );
}

export function Standings({ players }: { players: Player[] }) {
  const ranked = [...players].sort((a, b) => b.laughs - a.laughs || a.name.localeCompare(b.name, "fa"));
  const top = ranked[0]?.laughs ?? 0;
  return (
    <ol className="flex flex-col gap-3">
      {ranked.map((p, i) => (
        <li key={p.id}>
          <div className="mb-1 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium">
              <span className="w-5 text-sm tabular-nums text-muted">{fa(i + 1)}</span>
              {p.name}
              {top > 0 && p.laughs === top ? <Crown className="size-4 text-accent" aria-label="صدرنشین" /> : null}
            </span>
            <span className="text-lg tabular-nums text-accent">{fa(p.laughs)}</span>
          </div>
          <div className="h-2 rounded-full bg-surface-2">
            <div
              className="h-full rounded-full bg-accent transition-[width] duration-700 ease-smooth"
              style={{ width: `${top ? (p.laughs / top) * 100 : 0}%` }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}
