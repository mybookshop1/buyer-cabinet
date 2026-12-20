import { SCENARIOS, type ScenarioId } from '../domain/status'

/**
 * Переключатель демо-состояний. В настоящем кабинете его нет:
 * статус приходит из учётной системы. Здесь он нужен, чтобы показать,
 * как меняется интерфейс на разных этапах.
 */
export function DemoBar({ value, onChange }: { value: ScenarioId; onChange: (id: ScenarioId) => void }) {
  return (
    <div className="bg-forest">
      <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:gap-3">
        <span id="demo-label" className="shrink-0 text-xs font-semibold uppercase tracking-[.06em] text-mist">
          Демо · состояние заявки
        </span>
        <div role="group" aria-labelledby="demo-label" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-0.5 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
          {SCENARIOS.map((s) => {
            const on = s.id === value
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(s.id)}
                className={`min-h-9 shrink-0 cursor-pointer rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${
                  on ? 'border-lime bg-lime text-forest' : 'border-forest-line text-mist-2 hover:border-mist hover:text-white'
                }`}
              >
                {s.tab}
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
