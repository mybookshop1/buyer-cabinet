import { plural } from '../domain/money'
import type { OrderView } from '../domain/status'
import type { Order } from '../domain/types'
import { Badge } from './ui'

export function OrderHeader({ order, view }: { order: Order; view: OrderView }) {
  const n = order.items.length
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1.5">
        <nav aria-label="Хлебные крошки" className="text-[13px] text-muted">
          Мои заявки <span aria-hidden="true">/</span> Заявка №{order.number}
        </nav>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-.01em] sm:text-[32px]">Заявка №{order.number}</h1>
        <p className="text-sm text-ink-3">
          {order.payer.name} · ИНН {order.payer.inn} · {n} {plural(n, ['позиция', 'позиции', 'позиций'])}
        </p>
      </div>
      <dl className="flex flex-wrap gap-2">
        <div className="flex items-center gap-2 rounded-[10px] border border-line bg-white px-3 py-2 text-[13px]">
          <dt className="text-muted">Обработка</dt>
          <dd>
            <Badge tone={view.processing.tone}>{view.processing.label}</Badge>
          </dd>
        </div>
        <div className="flex items-center gap-2 rounded-[10px] border border-line bg-white px-3 py-2 text-[13px]">
          <dt className="text-muted">Оплата</dt>
          <dd>
            <Badge tone={view.payment.tone}>{view.payment.label}</Badge>
          </dd>
        </div>
      </dl>
    </header>
  )
}
