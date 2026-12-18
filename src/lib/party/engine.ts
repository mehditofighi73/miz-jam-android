import { TWISTS } from "@/lib/party/content";
import { shuffle } from "@/lib/party/draw";
import type { Card, Player } from "@/lib/party/types";

export type Dealt = Card & { twist?: string };

/** Puts a real player's name into a card and sometimes adds a double-points twist. */
export function deal(card: Card, players: Player[], meId: string, chance = 0): Dealt {
  const other = shuffle(players.filter((p) => p.id !== meId))[0]?.name ?? "بغل‌دستی";
  const fill = (s: string) => s.split("{x}").join(other);
  const twist = Math.random() < chance ? shuffle(TWISTS)[0] : undefined;
  return { ...card, text: fill(card.text), twist: twist ? fill(twist) : undefined };
}
