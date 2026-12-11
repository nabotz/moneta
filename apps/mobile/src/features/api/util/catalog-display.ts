export function catalogDisplay<T extends { id: string; name: string; symbol: string }>(asset: T): T {
  const name = asset.name.trim()
  const symbol = asset.symbol.trim()
  return {
    ...asset,
    name:
      asset.id === 'strategy-pp-variable'
        ? 'Strategy Stretch Preferred'
        : name.replace(/\s+(?:Common Stock|Stock)$/i, '') || name,
    symbol: (symbol.replace(/\s+Stock$/i, '') || symbol).toUpperCase(),
  }
}
