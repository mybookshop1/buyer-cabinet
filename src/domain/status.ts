/**
 * Модель статусов «глазами покупателя».
 *
 * Три независимых измерения:
 *  1. Обработка заявки (ProcessingStage) — что делает торговая компания.
 *  2. Оплата (PaymentStatus) — отдельная дорожка, не смешивается с обработкой.
 *  3. Действие покупателя (BuyerAction) — флаг «от вас нужно…» поверх любого шага.
 *
 * Плюс статус каждой позиции (ItemStage): одна позиция может ждать подбора,
 * пока остальные уже оплачены и едут.
 */
import { computeTotals, formatRub, isPriced, plural, prettyRange } from './money'
import type { Order, OrderItem } from './types'

export type ProcessingStage = 'received' | 'matching' | 'invoiced' | 'assembling' | 'shipping'
export type PaymentStatus = 'not_invoiced' | 'awaiting' | 'paid'
export type BuyerAction = 'none' | 'pay' | 'decide' | 'inspect'
export type ItemStage = 'matching' | 'needs_decision' | 'removed' | 'matched' | 'assembling' | 'shipped' | 'awaiting_supplier'
export type StepState = 'done' | 'partial' | 'current' | 'attention' | 'upcoming'
export type Tone = 'neutral' | 'info' | 'ok' | 'warn'
export type DecisionChoice = 'wait' | 'drop' | null

/** Демо-состояния: в реальной системе вместо них приходит фактический статус заявки. */
export const SCENARIOS = [
  { id: 'received', tab: 'Получена' },
  { id: 'invoiced', tab: 'Счёт готов' },
  { id: 'decision', tab: 'Нужно решение' },
  { id: 'paid', tab: 'Оплачено' },
  { id: 'shipped', tab: 'Отгрузка' },
] as const

export type ScenarioId = (typeof SCENARIOS)[number]['id']
/** Состояние, которое соответствует учебным данным: 9 из 10 подобраны, счёт выставлен, не оплачен. */
export const DEFAULT_SCENARIO: ScenarioId = 'invoiced'

export function isScenarioId(value: unknown): value is ScenarioId {
  return SCENARIOS.some((s) => s.id === value)
}

export const STEPS: { stage: ProcessingStage; label: string }[] = [
  { stage: 'received', label: 'Получена' },
  { stage: 'matching', label: 'Подбор товаров' },
  { stage: 'invoiced', label: 'Счёт' },
  { stage: 'assembling', label: 'Сборка' },
  { stage: 'shipping', label: 'Отгрузка' },
]

export const PAYMENT_LABEL: Record<PaymentStatus, { label: string; tone: Tone }> = {
  not_invoiced: { label: 'Счёт не выставлен', tone: 'neutral' },
  awaiting: { label: 'Ожидает оплаты', tone: 'warn' },
  paid: { label: 'Оплачено', tone: 'ok' },
}

export const ITEM_LABEL: Record<ItemStage, { label: string; tone: Tone }> = {
  matching: { label: 'В подборе', tone: 'neutral' },
  needs_decision: { label: 'Нужно решение', tone: 'warn' },
  removed: { label: 'Убрана из заявки', tone: 'neutral' },
  matched: { label: 'Подобран', tone: 'info' },
  assembling: { label: 'Собираем', tone: 'info' },
  shipped: { label: 'Отгружено', tone: 'ok' },
  awaiting_supplier: { label: 'Ждём от поставщика', tone: 'info' },
}

export interface StepView {
  stage: ProcessingStage
  label: string
  state: StepState
  caption: string
}

export interface ItemView {
  item: OrderItem
  stage: ItemStage
  /** Показываем ли предложение поставщика и цену. */
  hasOffer: boolean
  /** Пояснение вместо цены, когда предложения нет. */
  pendingText: string | null
  etaText: string
}

export interface OrderView {
  scenario: ScenarioId
  processing: { label: string; tone: Tone }
  payment: { status: PaymentStatus; label: string; tone: Tone; text: string }
  headline: string
  description: string
  action: { kind: BuyerAction; text: string; tone: 'calm' | 'go' | 'attention' }
  steps: StepView[]
  items: ItemView[]
  totals: {
    visible: boolean
    pricedKopecks: number
    pricedCount: number
    pendingCount: number
    totalCount: number
    /** Почему итог ещё может измениться (или почему он окончательный). */
    note: string
    isFinal: boolean
  }
  invoiceAvailable: boolean
  decision: DecisionChoice
}

/** «2-3 рабочих дня после оплаты» → 3 (верхняя граница срока, в днях). */
export function etaMaxDays(eta: string | null): number | null {
  if (!eta) return null
  const nums = eta.match(/\d+/g)?.map(Number) ?? []
  return nums.length ? Math.max(...nums) : null
}

/** [1,2,3,4,5,6,7] → «1–7»; [8,9] → «8–9»; [10] → «10»; [1,3] → «1, 3». */
export function formatIds(ids: number[]): string {
  const sorted = [...ids].sort((a, b) => a - b)
  const parts: string[] = []
  for (let i = 0; i < sorted.length; i++) {
    let j = i
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++
    parts.push(j - i >= 1 ? `${sorted[i]}–${sorted[j]}` : String(sorted[i]))
    i = j
  }
  return parts.join(', ')
}

function positionsWord(ids: number[]): string {
  return ids.length === 1 ? `позицию ${formatIds(ids)}` : `позиции ${formatIds(ids)}`
}

function positionsNominative(ids: number[], one: string, many: string): string {
  return ids.length === 1 ? `Позиция ${formatIds(ids)} ${one}` : `Позиции ${formatIds(ids)} ${many}`
}

/** Группы подобранных позиций по сроку отгрузки, от быстрой к медленной. */
export function shippingWaves(items: OrderItem[]) {
  const byEta = new Map<string, number[]>()
  for (const item of items.filter(isPriced)) {
    const key = item.shippingEta ?? ''
    byEta.set(key, [...(byEta.get(key) ?? []), item.id])
  }
  return [...byEta.entries()]
    .map(([eta, ids]) => ({ eta, ids, maxDays: etaMaxDays(eta) ?? Infinity }))
    .sort((a, b) => a.maxDays - b.maxDays)
}

function etaSpan(items: OrderItem[]): string {
  const days = items.filter(isPriced).flatMap((i) => i.shippingEta?.match(/\d+/g)?.map(Number) ?? [])
  if (!days.length) return 'срок после подбора'
  return `${Math.min(...days)}–${Math.max(...days)} раб. дней`
}

export function buildOrderView(order: Order, scenario: ScenarioId, decision: DecisionChoice = null): OrderView {
  const choice = scenario === 'decision' ? decision : null
  const pendingItems = order.items.filter((i) => !isPriced(i))
  const excluded = new Set(choice === 'drop' ? pendingItems.map((i) => i.id) : [])
  const totals = computeTotals(order.items, excluded)
  const waves = shippingWaves(order.items)
  const firstWave = new Set(waves[0]?.ids ?? [])
  const laterWaveIds = waves.slice(1).flatMap((w) => w.ids)

  const sum = formatRub(totals.pricedKopecks)
  const priced = `${totals.pricedCount} из ${order.items.length}`
  const pendingIds = pendingItems.map((i) => i.id)
  const pendingNames = pendingItems.map((i) => `${i.clientName} (позиция ${i.id})`).join(', ')
  const describe = (i: OrderItem) => `${i.id} (${i.clientName}, ${i.quantity} ${i.unit})`
  const pendingGen = (pendingItems.length === 1 ? 'позиции ' : 'позиций ') + pendingItems.map(describe).join(', ')
  const pendingAcc = (pendingItems.length === 1 ? 'позицию ' : 'позиции ') + pendingItems.map(describe).join(', ')
  const span = etaSpan(order.items)
  const nPos = (n: number) => `${n} ${plural(n, ['позиция', 'позиции', 'позиций'])}`

  // ---- статус каждой позиции ----
  const items: ItemView[] = order.items.map((item) => {
    const offer = isPriced(item) && scenario !== 'received'
    let stage: ItemStage
    if (!offer) {
      if (scenario === 'decision') stage = choice === 'drop' ? 'removed' : choice === 'wait' ? 'matching' : 'needs_decision'
      else stage = 'matching'
    } else if (scenario === 'paid') stage = 'assembling'
    else if (scenario === 'shipped') stage = firstWave.has(item.id) ? 'shipped' : 'awaiting_supplier'
    else stage = 'matched'

    let pendingText: string | null = null
    if (!offer) {
      if (scenario === 'received') pendingText = 'Подбираем товар у поставщиков'
      else if (stage === 'needs_decision') pendingText = 'Нет у поставщиков — нужно ваше решение. В счёт и итог не входит.'
      else if (stage === 'removed') pendingText = 'Убрана из заявки по вашему решению.'
      else pendingText = 'Ищем у поставщиков. Цена и срок появятся после подбора — сейчас в счёт и итог не входит.'
    }

    let etaText = 'Срок появится после подбора'
    if (offer && item.shippingEta) etaText = stage === 'shipped' ? 'Отгружено, в пути' : prettyRange(item.shippingEta)
    if (stage === 'removed') etaText = '—'

    return { item, stage, hasOffer: offer, pendingText, etaText }
  })

  // ---- шаги обработки ----
  const step = (states: [StepState, string][]): StepView[] =>
    STEPS.map((s, i) => ({ ...s, state: states[i][0], caption: states[i][1] }))
  const received: [StepState, string] = ['done', nPos(order.items.length)]
  const matchingStep: [StepState, string] =
    choice === 'drop'
      ? ['done', `${totals.pricedCount} из ${totals.totalCount} подобрано`]
      : totals.pendingCount > 0
        ? ['partial', `${priced} подобрано`]
        : ['done', `${priced} подобрано`]

  const waveText = waves
    .map((w) => `${positionsWord(w.ids)} — ${prettyRange(w.eta).replace(/ после оплаты$/, '')}`)
    .join(', ')

  const pendingTail = pendingIds.length
    ? choice === 'drop'
      ? ''
      : ` ${pendingIds.length === 1 ? 'Позицию' : 'Позиции'} ${formatIds(pendingIds)} продолжаем подбирать.`
    : ''

  let view: Pick<OrderView, 'processing' | 'headline' | 'description' | 'action' | 'steps'> & { payment: PaymentStatus }

  switch (scenario) {
    case 'received':
      view = {
        processing: { label: 'Подбор товаров', tone: 'info' },
        payment: 'not_invoiced',
        headline: 'Заявка получена — подбираем товары',
        description: `Менеджеры сверяют ${nPos(order.items.length)} вашей заявки с каталогами поставщиков. Когда предложение и счёт будут готовы, пришлём письмо на ${order.payer.email}.`,
        action: { kind: 'none', text: 'Сейчас ничего — мы сообщим, когда счёт будет готов', tone: 'calm' },
        steps: step([received, ['current', `0 из ${order.items.length} подобрано`], ['upcoming', 'после подбора'], ['upcoming', 'после оплаты'], ['upcoming', span]]),
      }
      break
    case 'invoiced':
      view = {
        processing: { label: 'Счёт готов', tone: 'info' },
        payment: 'awaiting',
        headline: 'Счёт готов — можно оплачивать',
        description: `Подобрали ${priced} позиций на ${sum}.` + (pendingItems.length ? ` ${pendingNames} ещё ищем — в счёт и итог не входит.` : ''),
        action: { kind: 'pay', text: `Проверьте позиции и оплатите счёт ${order.invoice.number}`, tone: 'go' },
        steps: step([received, matchingStep, ['current', 'ждёт оплаты'], ['upcoming', 'после оплаты'], ['upcoming', span]]),
      }
      break
    case 'decision': {
      const p = pendingItems[0]
      const decided = choice === 'wait' ? 'Принято: продолжаем искать и сообщим, когда найдём.' : choice === 'drop' ? `Принято: позиция ${p?.id} убрана из заявки.` : null
      view = {
        processing: { label: decided ? 'Счёт готов' : 'Нужно ваше решение', tone: decided ? 'info' : 'warn' },
        payment: 'awaiting',
        headline:
          choice === 'drop'
            ? `Позиция ${p?.id} убрана — счёт можно оплачивать`
            : choice === 'wait'
              ? `Ищем позицию ${p?.id} — счёт можно оплачивать`
              : `Нужно ваше решение по позиции ${p?.id}`,
        description:
          choice === 'drop'
            ? `В заказе ${nPos(totals.pricedCount)} на ${sum} — итог окончательный. Оплатите счёт ${order.invoice.number}.`
            : `Позиции ${p?.id} «${p?.clientName}» сейчас нет у наших поставщиков. ${choice === 'wait' ? 'Продолжаем искать и сообщим, когда найдём.' : 'Решите, ждать ли её.'} Остальные ${nPos(totals.pricedCount)} на ${sum} можно оплатить уже сейчас.`,
        action: { kind: 'decide', text: decided ?? `Решите, ждать ли позицию ${p?.id}`, tone: 'attention' },
        steps: step([received, decided ? matchingStep : ['attention', 'нужно решение'], ['current', 'ждёт оплаты'], ['upcoming', 'после оплаты'], ['upcoming', span]]),
      }
      break
    }
    case 'paid':
      view = {
        processing: { label: 'Сборка заказа', tone: 'info' },
        payment: 'paid',
        headline: 'Оплата получена — собираем заказ',
        description: `Сроки отгрузки с момента оплаты: ${waveText}.${pendingTail}`,
        action: { kind: 'none', text: 'Ничего — оплата получена, собираем заказ', tone: 'calm' },
        steps: step([received, matchingStep, ['done', 'оплачен'], ['current', `собираем ${nPos(totals.pricedCount)}`], ['upcoming', span]]),
      }
      break
    case 'shipped':
      view = {
        processing: { label: laterWaveIds.length ? 'Отгружено частично' : 'Отгружено', tone: 'ok' },
        payment: 'paid',
        headline: laterWaveIds.length ? 'Первая партия отгружена' : 'Заказ отгружен',
        description:
          `${positionsNominative(waves[0]?.ids ?? [], 'отгружена', 'отгружены')}.` +
          (laterWaveIds.length
            ? ` ${positionsWord(laterWaveIds).replace(/^п/, 'П')} ждём от поставщика — отгрузим отдельно, ${prettyRange(waves[1].eta)}.`
            : ''),
        action: { kind: 'inspect', text: 'Проверьте комплектность при приёмке', tone: 'calm' },
        steps: step([received, matchingStep, ['done', 'оплачен'], ['done', 'собрано'], ['current', laterWaveIds.length ? '1-я партия в пути' : 'в пути']]),
      }
      break
  }

  // ---- итог ----
  const isFinal = totals.pendingCount === 0
  let note: string
  if (scenario === 'received') note = `Стоимость появится, когда подберём товары. Мы пришлём письмо на ${order.payer.email}.`
  else if (choice === 'drop') note = `Позиция ${formatIds(pendingIds)} убрана из заявки — итог окончательный.`
  else if (isFinal) note = 'Все позиции подобраны — итог окончательный.'
  else if (view.payment === 'paid') note = `Итог может измениться: ${pendingAcc} выставим отдельным счётом, когда подберём.`
  else note = `Итог может измениться: стоимость ${pendingGen} добавим после подбора — обновим счёт или выставим дополнительный.`

  const pay = PAYMENT_LABEL[view.payment]
  const paymentText = {
    not_invoiced: 'Счёт сформируем после подбора товаров.',
    awaiting: `Счёт ${order.invoice.number} на ${sum} за ${nPos(totals.pricedCount)}. Отгрузка начнётся после оплаты.`,
    paid: `Оплата ${sum} по счёту ${order.invoice.number} получена.`,
  }[view.payment]

  return {
    scenario,
    processing: view.processing,
    payment: { status: view.payment, ...pay, text: paymentText },
    headline: view.headline,
    description: view.description,
    action: view.action,
    steps: view.steps,
    items,
    totals: {
      visible: scenario !== 'received',
      pricedKopecks: totals.pricedKopecks,
      pricedCount: scenario === 'received' ? 0 : totals.pricedCount,
      pendingCount: scenario === 'received' ? totals.totalCount : totals.pendingCount,
      totalCount: totals.totalCount,
      note,
      isFinal: scenario !== 'received' && (isFinal || choice === 'drop'),
    },
    invoiceAvailable: view.payment !== 'not_invoiced',
    decision: choice,
  }
}
