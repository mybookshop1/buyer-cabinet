import type { DecisionChoice, OrderView, StepState, StepView } from '../domain/status'
import { Badge, CheckIcon, DownloadIcon } from './ui'

const DOT: Record<StepState, string> = {
  done: 'bg-lime text-forest border-lime',
  partial: 'bg-forest-3 text-lime border-lime',
  current: 'bg-forest text-lime border-lime',
  attention: 'bg-amber text-amber-deep border-amber',
  upcoming: 'bg-forest text-mist border-forest-line',
}
const TITLE: Record<StepState, string> = {
  done: 'text-white',
  partial: 'text-white',
  current: 'text-lime',
  attention: 'text-amber',
  upcoming: 'text-mist',
}
const SR: Record<StepState, string> = {
  done: 'пройден',
  partial: 'идёт частично',
  current: 'текущий шаг',
  attention: 'нужно ваше решение',
  upcoming: 'впереди',
}

function Step({ step, index, last }: { step: StepView; index: number; last: boolean }) {
  const filled = step.state === 'done' || step.state === 'partial'
  return (
    <li aria-current={step.state === 'current' ? 'step' : undefined} className="flex gap-3 sm:flex-col sm:gap-2.5">
      <div className="flex flex-col items-center sm:flex-row sm:gap-2">
        <span className={`flex size-7 shrink-0 items-center justify-center rounded-full border-2 text-[13px] font-extrabold ${DOT[step.state]}`}>
          {filled ? <CheckIcon size={14} strokeWidth={3} /> : step.state === 'attention' ? '!' : index + 1}
        </span>
        {!last && <span className={`min-h-4 w-0.5 flex-1 sm:h-0.5 sm:min-h-0 sm:w-auto ${filled ? 'bg-lime' : 'bg-forest-line'}`} />}
      </div>
      <div className="flex flex-col gap-0.5 pb-4 sm:pb-0">
        <span className={`text-sm font-bold ${TITLE[step.state]}`}>
          {step.label}
          <span className="sr-only"> — {SR[step.state]}</span>
        </span>
        <span className="text-[13px] text-mist">{step.caption}</span>
      </div>
    </li>
  )
}

const PANEL = {
  calm: { box: 'bg-forest-2 text-white', label: 'text-mist', btn: 'bg-lime text-forest hover:bg-[#c7ef5f]' },
  go: { box: 'bg-lime text-forest', label: 'text-lime-ink', btn: 'bg-forest text-lime hover:bg-forest-2' },
  attention: { box: 'bg-amber text-amber-deep', label: 'text-amber-deep/80', btn: 'bg-forest text-amber hover:bg-forest-2' },
}

interface Props {
  view: OrderView
  invoiceUrl: string
  invoiceFile: string
  onDecide: (choice: Exclude<DecisionChoice, null>) => void
}

export function StatusHero({ view, invoiceUrl, invoiceFile, onDecide }: Props) {
  const p = PANEL[view.action.tone]
  return (
    <section aria-labelledby="status-title" className="flex flex-col gap-7 rounded-3xl bg-forest p-5 text-white sm:p-7">
      <div className="flex flex-wrap justify-between gap-6">
        <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-2.5">
          <Badge tone={view.processing.tone} className="self-start">
            Сейчас
          </Badge>
          <h2 id="status-title" className="text-2xl font-extrabold leading-tight tracking-[-.015em] sm:text-[28px]">
            {view.headline}
          </h2>
          <p className="max-w-[640px] text-base leading-relaxed text-mist-2">{view.description}</p>
        </div>

        <div className={`flex flex-[1_1_280px] flex-col gap-3 rounded-2xl p-[18px] ${p.box}`} aria-live="polite">
          <span className={`text-xs font-bold uppercase tracking-[.06em] ${p.label}`}>Что нужно от вас</span>
          <p className="text-base font-bold leading-snug">{view.action.text}</p>

          {view.action.kind === 'decide' && (
            <div className="flex flex-col gap-2">
              {(
                [
                  ['wait', 'Подождать подбора'],
                  ['drop', 'Убрать позицию из заявки'],
                ] as const
              ).map(([id, label]) => {
                const on = view.decision === id
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => onDecide(id)}
                    className={`min-h-11 cursor-pointer rounded-xl border-[1.5px] border-forest text-sm font-bold transition-colors ${
                      on ? 'bg-forest text-amber' : 'bg-[#fff6de] text-forest hover:bg-white'
                    }`}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          )}

          {view.invoiceAvailable && (
            <a
              href={invoiceUrl}
              download={invoiceFile}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-[15px] font-extrabold transition-colors ${p.btn}`}
            >
              <DownloadIcon strokeWidth={2.2} />
              Скачать счёт PDF
            </a>
          )}
        </div>
      </div>

      <ol aria-label="Этапы обработки заявки" className="grid grid-cols-1 sm:grid-cols-5 sm:gap-2">
        {view.steps.map((s, i) => (
          <Step key={s.stage} step={s} index={i} last={i === view.steps.length - 1} />
        ))}
      </ol>
    </section>
  )
}
