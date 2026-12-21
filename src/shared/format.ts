const russianNumber = new Intl.NumberFormat('ru-RU');

export function formatNumber(value: number) {
  return russianNumber.format(value);
}

export function formatMoney(kopecks: number, currency: string) {
  return new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency,
    minimumFractionDigits: kopecks % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);
}
