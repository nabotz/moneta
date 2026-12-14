// Display-only formats. The signed Demo message and the receipt keep the exact amount, price and UTC time.
export function displaySkrAmount(amount: string) {
  const value = Number(amount)
  return Number.isFinite(value)
    ? `≈ ${value.toLocaleString('en-US', { maximumFractionDigits: 2 })} SKR`
    : `${amount} SKR`
}

export function displaySkrPrice(priceUsd: number) {
  return Number.isFinite(priceUsd) && priceUsd > 0 ? `1 SKR = $${priceUsd.toPrecision(2)}` : ''
}

export function displaySkrTime(updatedAt: string) {
  const date = new Date(updatedAt)
  return Number.isNaN(date.getTime())
    ? ''
    : `Price at ${date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
}
