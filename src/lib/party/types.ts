export type Player = {
  id: string;
  name: string;
  laughs: number;
};

export type Screen = "welcome" | "guests" | "table" | "cup" | GameId;

export type GameId = "wheel" | "truth" | "either" | "spy" | "taboo" | "likely" | "wave" | "smuggle" | "court" | "fuse";

export type Card = {
  id: string;
  text: string;
};

export type EitherCard = {
  id: string;
  left: string;
  right: string;
};

export type SpyPair = {
  id: string;
  civil: string;
  spy: string;
};

export type TabooCard = {
  id: string;
  word: string;
  banned: string[];
};
