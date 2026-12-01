import assert from "node:assert/strict";
import axios from "axios";
import {
  fetchFitGirlCategoryGames,
  fetchFitGirlPopularPage,
  searchFitGirlPage,
} from "../src/scrapers/fitgirl";

const calls: string[] = [];
const originalGet = axios.get;

function article(title: string, slug: string, tags: string[]): string {
  const tagLinks = tags.map((tag) =>
    '<a rel="tag" href="https://fitgirl-repacks.site/tag/' + tag.toLowerCase().replace(/\s+/g, '-') + '/">' + tag + '</a>'
  ).join(" ");
  return '<article class="post">' +
    '<h2 class="entry-title"><a href="https://fitgirl-repacks.site/' + slug + '/">' + title + '</a></h2>' +
    '<div class="entry-content"><img src="https://cdn.example.test/' + slug + '.jpg">' +
    '<div class="tags-links">' + tagLinks + '</div><p>Repack Size: 10 GB</p></div></article>';
}

function archive(items: string[], current: number, last: number, next?: string): string {
  const nav = '<nav class="navigation"><div class="nav-links">' +
    '<span class="page-numbers current">' + current + '</span>' +
    '<span class="page-numbers">' + last + '</span>' +
    (next ? '<a class="next page-numbers" href="' + next + '">Next</a>' : '') +
    '</div></nav>';
  return '<html><body>' + items.join("") + nav + '</body></html>';
}

const fixtures: Record<string, string> = {
  "/tag/simulation/": archive([
    article("Project Motor Racing", "project-motor-racing", ["Racing", "Simulation"]),
    article("Euro Truck Simulator 2", "euro-truck-simulator-2", ["Driving", "Open world", "Simulation"]),
  ], 1, 17, "https://fitgirl-repacks.site/tag/simulation/page/2/"),
  "/tag/racing/": archive([
    article("Project Motor Racing", "project-motor-racing", ["Racing", "Simulation"]),
    article("Forza Motorsport 6", "forza-motorsport-6", ["Cars", "Racing", "Simulation"]),
  ], 1, 29, "https://fitgirl-repacks.site/tag/racing/page/2/"),
  "/tag/simulation/page/2/": archive([
    article("Train Sim World 7", "train-sim-world-7", ["Driving", "Trains", "Simulation"]),
  ], 2, 17, "https://fitgirl-repacks.site/tag/simulation/page/3/"),
  "/tag/racing/page/2/": archive([
    article("Forza Horizon 3", "forza-horizon-3", ["Open world", "Racing"]),
    article("Hot Wheels Infinite Rush", "hot-wheels-infinite-rush", ["Cars", "Racing"]),
  ], 29, 29),
  "/page/2/": archive([
    article("A page two game", "page-two-game", ["Adventure"]),
  ], 2, 827, "https://fitgirl-repacks.site/page/3/"),
  "/tag/multiplayer-only/": archive([
    article("Naruto to Boruto: Shinobi Striker", "shinobi-striker", ["Multiplayer-only"]),
  ], 1, 1),
  "/": archive([
    article("Euro Truck Simulator 2 – v1.62.2 + Multiplayer", "euro-truck-multiplayer", ["Driving", "Simulation"]),
  ], 1, 1),
};

(axios as any).get = async (url: string) => {
  const parsed = new URL(String(url));
  calls.push(parsed.pathname + parsed.search);
  const html = fixtures[parsed.pathname];
  if (!html) throw new Error("Unexpected FitGirl URL: " + parsed.pathname);
  return { status: 200, data: html };
};

async function run() {
  try {
    const combined = await fetchFitGirlCategoryGames(["simulation", "racing"], 1);
    assert.equal(combined.games.length, 3, "overlapping tag archives must merge and deduplicate");
    assert.equal(combined.hasMore, true, "tag archives expose their next page");
    const motor = combined.games.find((game) => game.title === "Project Motor Racing");
    assert.ok(motor);
    assert.deepEqual(motor.features, ["Racing", "Simulation"]);

    const next = await fetchFitGirlCategoryGames(["simulation", "racing"], 2);
    assert.equal(next.games.length, 3, "next archive pages from both categories must be merged");
    assert.equal(next.hasMore, true, "one category having a next page keeps the combined feed alive");
    assert.ok(next.games.some((game) => game.title === "Train Sim World 7"));
    assert.ok(next.games.some((game) => game.title === "Hot Wheels Infinite Rush"));

    const multiplayer = await fetchFitGirlCategoryGames(["multiplayer"], 1);
    assert.equal(multiplayer.games.length, 2, "multiplayer-only tags are supplemented with multiplayer title search");
    assert.ok(multiplayer.games.some((game) => game.title.includes("Euro Truck Simulator 2")));
    assert.ok(multiplayer.games.some((game) => game.title.includes("Naruto")));

    const popular = await fetchFitGirlPopularPage(2);
    assert.equal(popular.games.length, 1);
    assert.equal(popular.hasMore, true, "All Games uses the actual archive next-page link");

    const searched = await searchFitGirlPage("simulator", 2);
    assert.equal(searched.games.length, 1);
    assert.equal(searched.hasMore, true);

    assert.ok(calls.includes("/tag/simulation/"));
    assert.ok(calls.includes("/tag/racing/"));
    assert.ok(calls.includes("/tag/simulation/page/2/"));
    assert.ok(calls.includes("/tag/racing/page/2/"));
    console.log("FitGirl pagination tests passed: category archive multi-select, deduplication, next-page detection, All Games and search pagination.");
  } finally {
    (axios as any).get = originalGet;
  }
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
