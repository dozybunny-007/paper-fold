import { useEffect, useRef } from 'react'
import type { Tutorial } from '../geometry/types'
import type { TutorialProgress } from '../utils/storage'
import { ReplayIcon } from './Icons'
import { TutorialThumb } from './TutorialThumb'

interface LearnedGalleryModalProps {
  open: boolean
  onBrowse: () => void
  onClose: () => void
  tutorials: Tutorial[]
  progressMap: Record<string, TutorialProgress>
  onOpenTutorial: (tutorial: Tutorial) => void
}

const dateFormat = new Intl.DateTimeFormat('zh-CN', { dateStyle: 'long' })

export function LearnedGalleryModal({
  open, onClose, onBrowse, tutorials, progressMap, onOpenTutorial,
}: LearnedGalleryModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!open || !dialog) return
    dialog.showModal()
    return () => dialog.close()
  }, [open])

  const learned = tutorials.filter(tutorial => progressMap[tutorial.id]?.completed)
  const remaining = tutorials.length - learned.length

  return (
    <dialog ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="learned-gallery-title"
      aria-describedby="learned-gallery-description"
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}
      className="rounded-3xl shadow-[0_16px_40px_rgba(0,0,0,0.045)] fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-4xl overflow-y-auto bg-[#fff9ef] text-[#3E3354] backdrop:bg-violet-950/30 backdrop:backdrop-blur-sm">
      {open && <div className="p-5 sm:p-8">
        <header className="mb-6 flex items-start justify-between gap-3">
          <div>
            <h2 id="learned-gallery-title" className="disney-title text-2xl sm:text-3xl"><span className="star-badge mr-2">★</span>我的作品</h2>
            <p id="learned-gallery-description" className="mt-2 text-[#685c80]">
              {learned.length ? `太棒啦！你已经学会了 ${learned.length} 件折纸作品！` : '折好第一件作品，它就会住进这里啦！'}
            </p>
          </div>
          <button type="button" className="disney-btn-glass shrink-0" onClick={onClose}
            aria-label="关闭作品架"><span aria-hidden="true" className="text-2xl">×</span></button>
        </header>
        {learned.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {learned.map(tutorial => {
              const completedAt = progressMap[tutorial.id].completedAt
              const hasDate = completedAt && Number.isFinite(Date.parse(completedAt))
              return (
                <article key={tutorial.id} className="bygga-card flex flex-col overflow-hidden">
                  <div className="disney-crystal-stage h-44 p-6">
                    <TutorialThumb tutorial={tutorial} className="h-full w-full drop-shadow-md" />
                  </div>
                  <div className="flex flex-1 flex-col items-start gap-2 p-4">
                    <h3 className="disney-title text-xl">{tutorial.title}</h3>
                    <p className="mb-2 text-sm text-[#685c80]">
                      {hasDate ? <time dateTime={completedAt}>{dateFormat.format(new Date(completedAt))} 学会啦</time> : '已经学会啦！'}
                    </p>
                    <button type="button" className="disney-btn-magic mt-auto"
                      onClick={() => { onClose(); onOpenTutorial(tutorial) }}><ReplayIcon />再折一次</button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
        {!learned.length && (
          <div className="bygga-card p-6 text-center">
            <img className="mx-auto h-40" src="./thumbs/crane.webp" alt="千纸鹤"/><p className="mb-4">挑一件喜欢的作品，跟着一步一步折吧！</p>
            <button type="button" className="disney-btn-primary" onClick={onBrowse}>去挑作品</button>
          </div>
        )}
        {remaining > 0 && <p className="bygga-card mt-5 px-4 py-3 text-center text-sm font-semibold text-[#3E3354]">还有 {remaining} 件作品等你来折！</p>}
      </div>}
    </dialog>
  )
}
