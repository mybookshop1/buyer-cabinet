import { useEffect, useMemo, useState } from 'react'
import { DemoBar } from './components/DemoBar'
import { OrderHeader } from './components/OrderHeader'
import { Positions } from './components/Positions'
import { InvoiceCard, MobileTotalBar, PayerCard, TotalCard } from './components/Sidebar'
import { StatusHero } from './components/StatusHero'
import { invoiceHref, order } from './domain/order'
import { DEFAULT_SCENARIO, buildOrderView, isScenarioId, type DecisionChoice, type ScenarioId } from './domain/status'

/** Состояние демо хранится в адресе (?state=paid), чтобы им можно было поделиться ссылкой. */
function readScenario(): ScenarioId {
  const s = new URLSearchParams(window.location.search).get('state')
  return isScenarioId(s) ? s : DEFAULT_SCENARIO
}

export default function App() {
  const [scenario, setScenario] = useState<ScenarioId>(readScenario)
  const [decision, setDecision] = useState<DecisionChoice>(null)

  useEffect(() => {
    const url = new URL(window.location.href)
    if (scenario === DEFAULT_SCENARIO) url.searchParams.delete('state')
    else url.searchParams.set('state', scenario)
    window.history.replaceState(null, '', url)
  }, [scenario])

  const view = useMemo(() => buildOrderView(order, scenario, decision), [scenario, decision])
  const href = invoiceHref(order.invoice.url)
  const file = `invoice-${order.invoice.number}.pdf`

  return (
    <>
      <DemoBar
        value={scenario}
        onChange={(id) => {
          setScenario(id)
          setDecision(null)
        }}
      />
      <main className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 pb-32 pt-6 sm:px-6 sm:pt-7 xl:pb-16">
        <OrderHeader order={order} view={view} />
        <StatusHero view={view} invoiceUrl={href} invoiceFile={file} onDecide={setDecision} />
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
          <Positions view={view} />
          <aside className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:sticky xl:top-4 xl:grid-cols-1" aria-label="Итог, счёт и реквизиты">
            <TotalCard view={view} />
            <InvoiceCard order={order} view={view} href={href} />
            <PayerCard order={order} />
          </aside>
        </div>
        <footer className="pt-2 text-center text-xs text-muted">
          Учебный прототип. Реквизиты и счёт вымышленные и не предназначены для оплаты.
        </footer>
      </main>
      <MobileTotalBar view={view} href={href} file={file} />
    </>
  )
}
