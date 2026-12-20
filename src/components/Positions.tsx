import { formatRub } from '../domain/money'
import { ITEM_LABEL, type ItemView, type OrderView } from '../domain/status'
import { Badge, Card, HourglassIcon, MatchIcon, TruckIcon } from './ui'

function Offer({ row }: { row: ItemView }) {
  const { item } = row
  if (row.hasOffer) {
    return (
      <div className="flex items-start gap-2">
        <MatchIcon size={16} className="mt-0.5 shrink-0 text-muted" />
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="font-semibold leading-snug [overflow-wrap:anywhere]">{item.supplierName}</span>
          <span className="text-xs text-muted">Арт. {item.supplierSku}</span>
        </div>
      </div>
    )
  }
  return (
    <div className={`flex items-start gap-2 rounded-lg border border-dashed px-2.5 py-2 text-[13px] leading-snug ${row.stage === 'removed' ? 'border-line-2 text-muted' : 'border-[#d9b25e] bg-amber-tint text-amber-ink'}`}>
      <HourglassIcon size={16} className="mt-0.5 shrink-0" />
      <span>{row.pendingText}</span>
    </div>
  )
}

function isHighlighted(row: ItemView, view: OrderView) {
  return !row.hasOffer && view.scenario !== 'received' && row.stage !== 'removed'
}

export function Positions({ view }: { view: OrderView }) {
  const { pricedCount, totalCount, pendingCount } = view.totals
  const summary =
    view.scenario === 'received'
      ? `0 из ${totalCount} подобрано`
      : `${pricedCount} из ${view.items.length} подобрано` + (pendingCount ? ` · ${pendingCount} в подборе` : '')

  return (
    <Card className="min-w-0 overflow-hidden">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line px-4 py-4 sm:px-5">
        <h2 id="positions-title" className="text-lg font-bold">
          Позиции заявки
        </h2>
        <span className="text-[13px] text-muted">{summary}</span>
      </div>

      {/* Компьютер и планшет: таблица. */}
      <div className="hidden overflow-x-auto md:block">
        <table aria-labelledby="positions-title" className="w-full min-w-[680px] border-separate border-spacing-0 text-sm">
          <thead>
            <tr className="text-left text-xs font-semibold text-muted [&>th]:border-b [&>th]:border-line [&>th]:bg-panel [&>th]:px-3 [&>th]:py-2.5">
              <th scope="col" className="w-[5%]">№</th>
              <th scope="col" className="w-[43%]">Ваша позиция → предложение поставщика</th>
              <th scope="col" className="w-[9%] text-right">Кол-во</th>
              <th scope="col" className="w-[11%] text-right">Цена</th>
              <th scope="col" className="w-[12%] text-right">Сумма</th>
              <th scope="col" className="w-[20%]">Отгрузка</th>
            </tr>
          </thead>
          <tbody>
            {view.items.map((row) => {
              const { item } = row
              const label = ITEM_LABEL[row.stage]
              return (
                <tr
                  key={item.id}
                  className={`align-top [&>*]:border-b [&>*]:border-ground [&>*]:px-3 [&>*]:py-3.5 last:[&>*]:border-b-0 ${isHighlighted(row, view) ? 'bg-amber-tint' : ''}`}
                >
                  <td className="num text-muted">{item.id}</td>
                  <th scope="row" className="text-left font-normal">
                    <div className="flex flex-col gap-1.5">
                      <span className="text-[13px] leading-snug text-muted">
                        <span className="sr-only">В заявке: </span>
                        {item.clientName}
                      </span>
                      <Offer row={row} />
                    </div>
                  </th>
                  <td className="num whitespace-nowrap text-right">
                    {item.quantity} {item.unit}
                  </td>
                  <td className="num whitespace-nowrap text-right">
                    {row.hasOffer ? formatRub(item.unitPriceKopecks!) : <span className="text-muted" aria-label="цены пока нет">—</span>}
                  </td>
                  <td className="num whitespace-nowrap text-right font-semibold">
                    {row.hasOffer ? formatRub(item.lineTotalKopecks!) : <span className="font-medium text-muted">{row.stage === 'removed' ? '—' : 'не оценена'}</span>}
                  </td>
                  <td>
                    <div className="flex flex-col items-start gap-1.5">
                      <Badge tone={label.tone}>{label.label}</Badge>
                      <span className="text-xs leading-snug text-muted">{row.etaText}</span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Телефон: карточки — длинные названия переносятся, ничего не прокручивается вбок. */}
      <ul className="flex flex-col md:hidden" aria-labelledby="positions-title">
        {view.items.map((row) => {
          const { item } = row
          const label = ITEM_LABEL[row.stage]
          return (
            <li key={item.id} className={`flex flex-col gap-2 border-b border-ground px-4 py-4 last:border-b-0 ${isHighlighted(row, view) ? 'bg-amber-tint' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <span className="text-[13px] leading-snug text-muted">
                  {item.id}. В заявке: {item.clientName}
                </span>
                <Badge tone={label.tone} className="shrink-0">
                  {label.label}
                </Badge>
              </div>
              <Offer row={row} />
              <div className="num flex items-baseline justify-between gap-3 pt-1 text-sm">
                <span className="text-ink-3">
                  {item.quantity} {item.unit}
                  {row.hasOffer && <> × {formatRub(item.unitPriceKopecks!)}</>}
                </span>
                <span className={`text-base font-bold ${row.hasOffer ? '' : 'text-sm font-medium text-muted'}`}>
                  {row.hasOffer ? formatRub(item.lineTotalKopecks!) : row.stage === 'removed' ? '—' : 'не оценена'}
                </span>
              </div>
              {row.hasOffer && (
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  <TruckIcon size={16} />
                  {row.etaText}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </Card>
  )
}
