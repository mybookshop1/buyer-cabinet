import { formatRub } from '../domain/money'
import type { OrderView } from '../domain/status'
import type { Order } from '../domain/types'
import { Badge, Card, DownloadIcon, ExternalIcon } from './ui'

export function TotalCard({ view }: { view: OrderView }) {
  const t = view.totals
  const pct = t.totalCount ? Math.round((t.pricedCount / t.totalCount) * 100) : 0
  return (
    <Card className="flex flex-col gap-3.5 p-5">
      <h2 className="text-[13px] font-medium text-muted">Итог по подобранным позициям</h2>
      {t.visible ? (
        <>
          <p className="num text-4xl font-bold tracking-[-.02em]">{formatRub(t.pricedKopecks)}</p>
          <div className="flex flex-col gap-1.5">
            <div
              className="h-2 overflow-hidden rounded-full bg-ground"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={t.totalCount}
              aria-valuenow={t.pricedCount}
              aria-label="Оценено позиций"
            >
              <div className="h-full rounded-full bg-forest" style={{ width: `${pct}%` }} />
            </div>
            <div className="flex justify-between gap-2 text-[13px] text-ink-3">
              <span>
                Оценено {t.pricedCount} из {t.totalCount}
              </span>
              <span>НДС не начисляется</span>
            </div>
          </div>
          <p
            className={`rounded-[10px] border p-3 text-[13px] leading-relaxed ${
              t.isFinal ? 'border-ok-soft bg-ok-soft/60 text-ok' : 'border-dashed border-line-2 bg-panel text-ink-2'
            }`}
          >
            {t.note}
          </p>
        </>
      ) : (
        <p className="text-[15px] leading-relaxed text-ink-2">{t.note}</p>
      )}
    </Card>
  )
}

export function InvoiceCard({ order, view, href }: { order: Order; view: OrderView; href: string }) {
  return (
    <Card className="flex flex-col gap-3 p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-[15px] font-bold">Счёт и оплата</h2>
        <Badge tone={view.payment.tone}>{view.payment.label}</Badge>
      </div>
      <p className="text-sm leading-relaxed text-ink-3">{view.payment.text}</p>
      {view.invoiceAvailable && (
        <>
          <a
            href={href}
            download={`invoice-${order.invoice.number}.pdf`}
            className="flex items-center gap-3 rounded-xl border border-line p-3 text-ink transition-colors hover:border-forest hover:bg-panel"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#fdecec] text-[11px] font-bold text-[#b42318]">PDF</span>
            <span className="flex flex-1 flex-col gap-0.5">
              <span className="text-sm font-semibold">Счёт {order.invoice.number}</span>
              <span className="text-xs text-muted">Скачать · 78 КБ · учебный</span>
            </span>
            <DownloadIcon size={20} className="text-forest" />
          </a>
          <a href={href} target="_blank" rel="noopener" className="inline-flex items-center gap-1.5 self-start text-[13px] font-semibold underline-offset-2 hover:underline">
            Открыть в браузере <ExternalIcon size={14} />
          </a>
        </>
      )}
      <p className="text-xs text-muted">{order.invoice.note}</p>
    </Card>
  )
}

export function PayerCard({ order }: { order: Order }) {
  const p = order.payer
  return (
    <Card className="flex flex-col gap-2.5 p-5 text-sm">
      <h2 className="text-[15px] font-bold">Плательщик</h2>
      <p className="font-semibold">{p.name}</p>
      <dl className="grid grid-cols-[56px_1fr] gap-x-3 gap-y-1.5 text-ink-2">
        <dt className="text-muted">ИНН</dt>
        <dd className="num">{p.inn}</dd>
        <dt className="text-muted">КПП</dt>
        <dd className="num">{p.kpp}</dd>
        <dt className="text-muted">Адрес</dt>
        <dd>{p.address}</dd>
        <dt className="text-muted">Почта</dt>
        <dd className="[overflow-wrap:anywhere]">{p.email}</dd>
      </dl>
      <p className="text-xs text-muted">{p.note}</p>
    </Card>
  )
}

/** Телефон: итог и счёт всегда под рукой, пока прокручиваешь список позиций. */
export function MobileTotalBar({ view, href, file }: { view: OrderView; href: string; file: string }) {
  const t = view.totals
  return (
    <div className="fixed inset-x-0 bottom-0 z-10 px-3 pb-[max(12px,env(safe-area-inset-bottom))] xl:hidden">
      <div className="mx-auto flex max-w-[640px] items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_8px_30px_rgba(14,42,34,.22)]">
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="num text-xl font-extrabold">{t.visible ? formatRub(t.pricedKopecks) : 'Сумма уточняется'}</span>
          <span className="truncate text-xs text-muted">
            {t.visible ? (t.isFinal ? 'Итог окончательный' : `${t.pricedCount} из ${view.items.length} · итог может измениться`) : 'появится после подбора'}
          </span>
        </div>
        {view.invoiceAvailable && (
          <a href={href} download={file} className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-xl bg-forest px-4 text-sm font-extrabold text-lime">
            <DownloadIcon strokeWidth={2.2} />
            Счёт
          </a>
        )}
      </div>
    </div>
  )
}
