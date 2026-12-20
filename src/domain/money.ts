import type { OrderItem } from './types'

const rub = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2, minimumFractionDigits: 0 })

/** 13178600 → «131 786 ₽». Копейки показываем, только если они есть. */
export function formatRub(kopecks: number): string {
  return `${rub.format(kopecks / 100)} ₽`
}

export interface Totals {
  /** Сумма по позициям, у которых уже есть цена. */
  pricedKopecks: number
  pricedCount: number
  /** Позиции без предложения поставщика — в итог не входят. */
  pendingCount: number
  totalCount: number
}

export function isPriced(item: OrderItem): item is OrderItem & { lineTotalKopecks: number; unitPriceKopecks: number } {
  return item.status === 'matched' && item.lineTotalKopecks !== null && item.unitPriceKopecks !== null
}

export function computeTotals(items: OrderItem[], excludedIds: ReadonlySet<number> = new Set()): Totals {
  const active = items.filter((i) => !excludedIds.has(i.id))
  const priced = active.filter(isPriced)
  return {
    pricedKopecks: priced.reduce((sum, i) => sum + i.lineTotalKopecks, 0),
    pricedCount: priced.length,
    pendingCount: active.length - priced.length,
    totalCount: active.length,
  }
}

/** «2-3 рабочих дня после оплаты» → «2–3 рабочих дня после оплаты» (типографское тире в диапазоне). */
export function prettyRange(text: string): string {
  return text.replace(/(\d)\s*-\s*(\d)/g, '$1–$2')
}

/** Склонение: plural(2, ['позиция', 'позиции', 'позиций']) → «позиции». */
export function plural(n: number, forms: [string, string, string]): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}
