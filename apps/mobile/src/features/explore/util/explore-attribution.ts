export function exploreNeedsAttribution({
  hasCatalogData,
  hasJarValuation,
}: {
  hasCatalogData: boolean
  hasJarValuation: boolean
}) {
  return hasCatalogData || hasJarValuation
}
