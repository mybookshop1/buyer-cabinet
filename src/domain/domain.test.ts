import { describe, expect, it } from 'vitest'
import raw from '../data/order.json'
import { computeTotals, formatRub, plural, prettyRange } from './money'
import { invoiceHref } from './order'
import { SCENARIOS, buildOrderView, formatIds, shippingWaves } from './status'
import type { Order } from './types'

const order = raw as Order

describe('деньги', () => {
  it('форматирует копейки в рубли с неразрывными пробелами', () => {
    expect(formatRub(13178600)).toBe('131 786 ₽')
    expect(formatRub(203800)).toBe('2 038 ₽')
    expect(formatRub(12345)).toBe('123,45 ₽')
  })

  it('итог по подобранным позициям совпадает с order.json и PDF-счётом: 131 786 ₽', () => {
    const t = computeTotals(order.items)
    expect(t.pricedKopecks).toBe(13178600)
    expect(t.pricedKopecks).toBe(order.totalKopecks)
    expect(t.pricedCount).toBe(order.processedCount)
    expect(t.pendingCount).toBe(order.totalCount - order.processedCount)
  })

  it('сумма строки = цена × количество для каждой подобранной позиции', () => {
    for (const i of order.items.filter((x) => x.status === 'matched')) {
      expect(i.lineTotalKopecks).toBe(i.unitPriceKopecks! * i.quantity)
    }
  })

  it('склонения и диапазоны', () => {
    expect(plural(1, ['позиция', 'позиции', 'позиций'])).toBe('позиция')
    expect(plural(2, ['позиция', 'позиции', 'позиций'])).toBe('позиции')
    expect(plural(11, ['позиция', 'позиции', 'позиций'])).toBe('позиций')
    expect(prettyRange('2-3 рабочих дня')).toBe('2–3 рабочих дня')
    expect(formatIds([1, 2, 3, 7, 8, 10])).toBe('1–3, 7–8, 10')
  })
})

describe('счёт', () => {
  it('ссылка на PDF учитывает базовый путь хостинга', () => {
    expect(invoiceHref('/materials/invoice-demo.pdf', '/')).toBe('/materials/invoice-demo.pdf')
    expect(invoiceHref('/materials/invoice-demo.pdf', './')).toBe('./materials/invoice-demo.pdf')
    expect(invoiceHref('/materials/invoice-demo.pdf', '/repo/')).toBe('/repo/materials/invoice-demo.pdf')
  })
})

describe('статусы', () => {
  it('позиции группируются по сроку отгрузки: 1–7 быстрее, 8–9 дольше', () => {
    expect(shippingWaves(order.items).map((w) => formatIds(w.ids))).toEqual(['1–7', '8–9'])
  })

  it.each(SCENARIOS.map((s) => s.id))('сценарий %s: 5 шагов, ровно один текущий', (id) => {
    const v = buildOrderView(order, id)
    expect(v.steps).toHaveLength(5)
    expect(v.steps.filter((s) => s.state === 'current')).toHaveLength(1)
  })

  it('позиция без предложения никогда не показывается с ценой', () => {
    for (const { id } of SCENARIOS) {
      const pending = buildOrderView(order, id).items.find((i) => i.item.id === 10)!
      expect(pending.hasOffer).toBe(false)
      expect(pending.pendingText).toBeTruthy()
    }
  })

  it('по умолчанию (учебные данные): счёт выставлен, ждёт оплаты, итог может измениться', () => {
    const v = buildOrderView(order, 'invoiced')
    expect(v.payment.status).toBe('awaiting')
    expect(v.action.kind).toBe('pay')
    expect(v.invoiceAvailable).toBe(true)
    expect(v.totals.pricedKopecks).toBe(13178600)
    expect(v.totals.isFinal).toBe(false)
    expect(v.totals.note).toMatch(/может измениться/)
  })

  it('до подбора счёта нет и итог скрыт', () => {
    const v = buildOrderView(order, 'received')
    expect(v.invoiceAvailable).toBe(false)
    expect(v.totals.visible).toBe(false)
    expect(v.items.every((i) => !i.hasOffer)).toBe(true)
  })

  it('решение «убрать позицию» делает итог окончательным, сумма та же', () => {
    const v = buildOrderView(order, 'decision', 'drop')
    expect(v.totals.isFinal).toBe(true)
    expect(v.totals.pricedKopecks).toBe(13178600)
    expect(v.items.find((i) => i.item.id === 10)!.stage).toBe('removed')
  })

  it('оплата — отдельная дорожка: при отгрузке обработка идёт, оплата «Оплачено»', () => {
    const v = buildOrderView(order, 'shipped')
    expect(v.payment.status).toBe('paid')
    expect(v.items.filter((i) => i.stage === 'shipped').map((i) => i.item.id)).toEqual([1, 2, 3, 4, 5, 6, 7])
    expect(v.items.filter((i) => i.stage === 'awaiting_supplier').map((i) => i.item.id)).toEqual([8, 9])
  })
})
