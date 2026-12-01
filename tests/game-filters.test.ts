import assert from "node:assert/strict";
import { matchesGameFilter, matchesGameFilters, GAME_FILTERS } from "../src/services/gameFilters";
import type { GameItem } from "../src/types";

function game(overrides: Partial<GameItem> = {}): GameItem {
  return {
    id: "test-game",
    title: "Test Game",
    cover: "",
    size: "1 GB",
    repacker: "Test source",
    siteBadge: "STEAM",
    sourceId: "steam",
    sourceAction: "official-store",
    siteUrl: "https://example.test/game",
    category: "Action",
    description: "A test game.",
    releaseDate: "",
    screenshots: [],
    downloads: [],
    ...overrides,
  };
}

assert.equal(GAME_FILTERS[0].id, "all");
assert.ok(GAME_FILTERS.some((filter) => filter.id === "multiplayer"));
assert.ok(GAME_FILTERS.some((filter) => filter.id === "shooter"));
assert.ok(GAME_FILTERS.some((filter) => filter.id === "survival"));

const dota = game({
  title: "Dota 2",
  genres: ["Action", "Strategy"],
  features: ["Multi-player", "Online PvP", "Online Co-op"],
});
assert.equal(matchesGameFilter(dota, "multiplayer"), true, "structured store features identify multiplayer");
assert.equal(matchesGameFilter(dota, "strategy"), true);
assert.equal(matchesGameFilter(dota, "shooter"), false);

const shooter = game({
  title: "Counter-Strike 2",
  category: "Action",
  description: "A competitive first-person tactical shooter.",
  features: ["Shooter", "Online PvP", "Multi-player"],
});
assert.equal(matchesGameFilter(shooter, "shooter"), true, "explicit shooter category tags are recognized");
assert.equal(matchesGameFilter(shooter, "multiplayer"), true);

const survival = game({
  title: "Subnautica",
  category: "Adventure",
  description: "Explore an alien ocean, gather resources and survive.",
  features: ["Survival", "Crafting"],
});
assert.equal(matchesGameFilter(survival, "survival"), true);
assert.equal(matchesGameFilter(survival, "multiplayer"), false, "survival alone must not imply multiplayer");

const fitgirl = game({
  sourceId: "fitgirl",
  siteBadge: "FITGIRL",
  title: "Example Island",
  category: "Lossless Repack",
  description: "Details are loaded from the game page.",
});
assert.equal(matchesGameFilter(fitgirl, "multiplayer"), false);
assert.equal(matchesGameFilter(fitgirl, "multiplayer", {
  description: "Play online with friends using cooperative multiplayer.",
}), false, "description text alone must not create a category false-positive");
assert.equal(matchesGameFilter(fitgirl, "multiplayer", {
  features: ["Online co-op"],
}), true, "explicit FitGirl feature tags should classify multiplayer");

const genresOnly = game({
  title: "Wilderness",
  genres: ["Adventure"],
  features: ["Open World", "Survival"],
});
assert.equal(matchesGameFilter(genresOnly, "open-world"), true);
assert.equal(matchesGameFilter(genresOnly, "survival"), true);

const euroTruck = game({
  title: "Euro Truck Simulator 2",
  category: "Lossless Repack",
  description: "A long-haul driving game.",
  features: ["Driving", "Open world", "Simulation"],
});
assert.equal(matchesGameFilter(euroTruck, "simulation"), true, "explicit simulation tag must match");
assert.equal(matchesGameFilter(euroTruck, "racing"), false, "driving simulation is not automatically a racing game");

const motorRacing = game({
  title: "Project Motor Racing",
  features: ["Racing", "Simulation", "Physics-based"],
});
assert.equal(matchesGameFilter(motorRacing, "simulation"), true);
assert.equal(matchesGameFilter(motorRacing, "racing"), true);
assert.equal(matchesGameFilters(motorRacing, ["simulation", "racing"]), true);
assert.equal(matchesGameFilters(euroTruck, ["simulation", "racing"]), true, "multi-select includes any selected category");
assert.equal(matchesGameFilters(game({ title: "Unrelated Game", description: "A racing simulation experience." }), ["simulation", "racing"]), false,
  "description-only mentions must not produce false category matches");

const negative = game({
  title: "Single Player Puzzle",
  description: "A relaxing offline puzzle experience.",
  features: ["Single-player"],
});
assert.equal(matchesGameFilter(negative, "multiplayer"), false);
assert.equal(matchesGameFilter(negative, "shooter"), false);
assert.equal(matchesGameFilter(negative, "all"), true);

console.log("Game filter tests passed: explicit tags, simulation/racing, multi-select union, and description false-positive rejection.");
