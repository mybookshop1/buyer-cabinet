import raw from '../data/order.json'
import type { Order } from './types'

/** Учебная заявка. В реальном кабинете вместо импорта — GET /api/orders/:number. */
export const order = raw as Order

/**
 * Путь к PDF из order.json абсолютный («/materials/invoice-demo.pdf»).
 * Приводим к BASE_URL, чтобы ссылка работала и в подпапке хостинга.
 */
export function invoiceHref(url: string, base: string = import.meta.env.BASE_URL): string {
  return base.replace(/\/?$/, '/') + url.replace(/^\//, '')
}
