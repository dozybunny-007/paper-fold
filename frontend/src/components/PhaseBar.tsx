import type { JSX } from 'react'

export type OrigamiPhase = 'select' | 'prepare' | 'fold' | 'done'

const phases = [
  ['select', '选纸'],
  ['prepare', '准备'],
  ['fold', '折纸'],
  ['done', '完成'],
] as const

export function PhaseBar({ active }: { active: OrigamiPhase }): JSX.Element {
  const activeIndex = phases.findIndex(([phase]) => phase === active)

  return (
    <ol aria-label="折纸进度" className="flex items-center justify-center gap-0.5 whitespace-nowrap text-xs sm:gap-3 sm:text-sm">
      {phases.map(([phase, label], index) => (
        <li key={phase} aria-current={phase === active ? 'step' : undefined} className="flex items-center gap-0.5 sm:gap-3">
          {index > 0 && <span aria-hidden="true" className="text-[#907ca8]">✦</span>}
          <span className={phase === active
            ? 'rounded-full bg-gradient-to-r from-blue-400 to-violet-500 px-2 py-1 font-bold text-white shadow-sm sm:px-4 sm:py-2'
            : index < activeIndex ? 'text-[#7755ac]' : 'text-[#907ca8]'}>
            {label}
          </span>
        </li>
      ))}
    </ol>
  )
}
