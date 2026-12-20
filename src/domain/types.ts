/** Данные заявки в том виде, в каком их отдаёт учётная система (см. src/data/order.json). */

export type SourceItemStatus = 'matched' | 'pending'

export interface OrderItem {
  id: number
  /** Наименование так, как его написал покупатель в заявке. */
  clientName: string
  /** Подобранный товар поставщика; null — подбор ещё не завершён. */
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  /** Все деньги храним в копейках (целые числа), чтобы не ловить ошибки округления. */
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  status: SourceItemStatus
}

export interface Payer {
  name: string
  inn: string
  kpp: string
  address: string
  email: string
  isFictional: boolean
  note: string
}

export interface Invoice {
  number: string
  filename: string
  url: string
  isTraining: boolean
  note: string
}

export interface Order {
  number: string
  paymentStatus: 'unpaid' | 'paid'
  processedCount: number
  totalCount: number
  currency: 'RUB'
  totalKopecks: number
  payer: Payer
  invoice: Invoice
  items: OrderItem[]
  processingNote: string
}
