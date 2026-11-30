export function formatPrice(amount: number, currency = 'USD'): string {
  if (!Number.isFinite(amount) || amount < 0) {
    throw new RangeError(`Invalid price amount: ${amount}`);
  }

  const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency });
  return formatter.format(amount === 0 ? 0 : amount);
}
