import type { SourceId } from "../sources/registry";

/**
 * The existing FitGirl and EroLabs routes return { games } without a hasMore
 * flag. For these providers, a non-empty page may be followed by another page;
 * the first empty page is the end. Other providers keep their own metadata.
 */
export function shouldFetchNextCatalogPage(
  sourceId: SourceId,
  responseHasMore: unknown,
  pageGameCount: number,
  pageSize: number,
): boolean {
  if (typeof responseHasMore === "boolean") return responseHasMore;
  if (sourceId === "fitgirl" || sourceId === "erolabs") return pageGameCount > 0;
  return pageGameCount >= pageSize;
}

/** Prevent repeated non-empty pages from causing duplicate cards or endless auto-loading. */
export function removeAlreadyLoadedCatalogGames<T extends { id: string }>(
  pageGames: readonly T[],
  alreadyLoaded: readonly T[],
): T[] {
  const seen = new Set(alreadyLoaded.map((game) => game.id));
  return pageGames.filter((game) => {
    if (seen.has(game.id)) return false;
    seen.add(game.id);
    return true;
  });
}

/** FitGirl's existing popular route reports its empty final page as this 502. */
export function isNormalCatalogEnd(
  sourceId: SourceId,
  isAppending: boolean,
  requestedPage: number,
  errorMessage: unknown,
): boolean {
  return sourceId === "fitgirl"
    && isAppending
    && requestedPage > 1
    && /FitGirl returned no game listings/i.test(String(errorMessage || ""));
}
