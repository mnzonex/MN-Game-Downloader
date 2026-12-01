import type { GameItem } from "../types";

export type GameFilterId =
  | "all"
  | "multiplayer"
  | "shooter"
  | "survival"
  | "open-world"
  | "rpg"
  | "racing"
  | "horror"
  | "strategy"
  | "simulation"
  | "sports"
  | "adventure"
  | "action";

export const GAME_FILTERS: ReadonlyArray<{ id: GameFilterId; label: string }> = [
  { id: "all", label: "All Games" },
  { id: "multiplayer", label: "Multiplayer" },
  { id: "shooter", label: "Shooter" },
  { id: "survival", label: "Survival" },
  { id: "open-world", label: "Open World" },
  { id: "rpg", label: "RPG" },
  { id: "racing", label: "Racing" },
  { id: "horror", label: "Horror" },
  { id: "strategy", label: "Strategy" },
  { id: "simulation", label: "Simulation" },
  { id: "sports", label: "Sports" },
  { id: "adventure", label: "Adventure" },
  { id: "action", label: "Action" },
];

export interface GameFilterMetadata {
  description?: string;
  category?: string;
  genres?: string[];
  features?: string[];
}

type FilterableGame = Pick<GameItem, "title" | "category" | "description"> & {
  genres?: string[];
  features?: string[];
};

const FILTER_PATTERNS: Record<Exclude<GameFilterId, "all">, RegExp> = {
  multiplayer: /\b(?:multiplayer|multi[-\s]?player|co[-\s]?op|cooperative|coop|pvp|pve|mmorpg|mmog|online\s+play|shared[-\s]?screen|split[-\s]?screen|lan\s+play)\b/i,
  shooter: /\b(?:shooter|shooting|fps|tps|shmup|bullet[-\s]?hell)\b|first[-\s]?person.{0,18}shooter|third[-\s]?person.{0,18}shooter|shoot['’]em\s+up/i,
  survival: /\b(?:survival|survive|survivor|survivors)\b/i,
  "open-world": /open[-\s]?world|\bsandbox\b|free[-\s]?roam/i,
  rpg: /\b(?:rpg|jrpg|crpg|mmorpg)\b|role[-\s]?playing|action[-\s]?rpg/i,
  racing: /\b(?:racing|racer|motorsport)\b|kart[-\s]?racing|car[-\s]?racing/i,
  horror: /\bhorror\b|psychological\s+horror/i,
  strategy: /\b(?:strategy|strategic|rts|4x)\b|turn[-\s]?based|tower\s+defen[cs]e/i,
  simulation: /\b(?:simulation|simulator|sim)\b|vehicle[-\s]?simulation|driving[-\s]?simulation|flight[-\s]?sim/i,
  sports: /\b(?:sports?|football|soccer|basketball|cricket|tennis|baseball|golf|rugby)\b/i,
  adventure: /\badventure\b|point[-\s]?and[-\s]?click|story[-\s]?rich/i,
  action: /\baction\b/i,
};

export function matchesGameFilter(
  game: FilterableGame,
  filter: GameFilterId,
  details?: GameFilterMetadata | null,
): boolean {
  if (filter === "all") return true;

  const searchableText = [
    game.title,
    game.category,
    ...(game.genres || []),
    ...(game.features || []),
    details?.category,
    ...(details?.genres || []),
    ...(details?.features || []),
  ]
    .filter((value): value is string => typeof value === "string" && value.trim().length > 0)
    .join(" ")
    .normalize("NFKC");

  return FILTER_PATTERNS[filter].test(searchableText);
}

export function matchesGameFilters(
  game: FilterableGame,
  selectedFilters: readonly GameFilterId[],
  details?: GameFilterMetadata | null,
): boolean {
  if (selectedFilters.length === 0 || selectedFilters.includes("all")) return true;
  // Multi-select uses union semantics: match any selected category, without
  // duplicating games that belong to more than one selected tag archive.
  return selectedFilters.some((filter) => matchesGameFilter(game, filter, details));
}
