import assert from "node:assert/strict";
import { shouldFetchNextCatalogPage, removeAlreadyLoadedCatalogGames, isNormalCatalogEnd } from "../src/services/catalogPagination";

// FitGirl's original API must keep loading even when a page contains fewer than 10 games.
assert.equal(shouldFetchNextCatalogPage("fitgirl", undefined, 4, 10), true);
assert.equal(shouldFetchNextCatalogPage("fitgirl", undefined, 1, 10), true);
assert.equal(shouldFetchNextCatalogPage("fitgirl", undefined, 0, 10), false);

// EroLabs uses offset pages of 30; continue on any non-empty page and stop on empty.
assert.equal(shouldFetchNextCatalogPage("erolabs", undefined, 30, 10), true);
assert.equal(shouldFetchNextCatalogPage("erolabs", undefined, 3, 10), true);
assert.equal(shouldFetchNextCatalogPage("erolabs", undefined, 0, 10), false);

// Sources that return explicit pagination metadata retain that exact decision.
assert.equal(shouldFetchNextCatalogPage("gog", false, 30, 10), false);
assert.equal(shouldFetchNextCatalogPage("steam", true, 1, 10), true);
assert.equal(shouldFetchNextCatalogPage("epic", undefined, 10, 10), true);
assert.equal(shouldFetchNextCatalogPage("epic", undefined, 9, 10), false);

// Repeated non-empty pages must not append duplicate cards or keep auto-loading forever.
const loaded = [{ id: "fg-one" }, { id: "fg-two" }];
const repeatedPage = [{ id: "fg-one" }, { id: "fg-two" }];
assert.deepEqual(removeAlreadyLoadedCatalogGames(repeatedPage, loaded), []);
const overlappingPage = [{ id: "fg-two" }, { id: "fg-three" }];
assert.deepEqual(removeAlreadyLoadedCatalogGames(overlappingPage, loaded), [{ id: "fg-three" }]);
const samePage = [{ id: "fg-new" }, { id: "fg-new" }];
assert.deepEqual(removeAlreadyLoadedCatalogGames(samePage, []), [{ id: "fg-new" }]);

// Only FitGirl's known empty-popular-page response is a normal end of catalog.
assert.equal(isNormalCatalogEnd("fitgirl", true, 2, "Failed to load FitGirl: FitGirl returned no game listings."), true);
assert.equal(isNormalCatalogEnd("fitgirl", false, 1, "FitGirl returned no game listings."), false);
assert.equal(isNormalCatalogEnd("erolabs", true, 5, "FitGirl returned no game listings."), false);
assert.equal(isNormalCatalogEnd("fitgirl", true, 2, "The FitGirl site layout may have changed."), false);

console.log("Catalog pagination tests passed: FitGirl/EroLabs keep loading below 10, stop on empty/duplicate pages, deduplicate overlaps, and preserve explicit provider metadata.");
