import type { TutorialProgress } from '../utils/storage'
import { ArrowLeftIcon, CheckIcon, DownloadIcon, PrinterIcon, ReplayIcon } from './Icons'

interface CompletionCardProps {
  title: string
  progress: TutorialProgress
  onRestart: () => void
  onPrint: () => void
  onExport?: () => void
  onHome: () => void
}

export function CompletionCard({
  title,
  progress,
  onRestart,
  onPrint,
  onExport,
  onHome,
}: CompletionCardProps) {
  return (
    <div className="completion-card space-y-6 text-center">
      <div className="paper-stamp" aria-hidden="true">
        <CheckIcon width={34} height={34} />
      </div>
      <div role="status">
        <h2 className="disney-title text-3xl">{title}，折好啦！</h2>
        <p className="mt-2">打开「我的作品」就能再看到它。</p>
      </div>
      <dl className="grid grid-cols-3 divide-x divide-[#ece3f7] rounded-2xl bg-[#fff9ef] py-4 text-sm tabular-nums">
        <div>
          <dt className="text-[#685c80]">折了多久</dt>
          <dd className="mt-1 font-semibold">{Math.ceil(progress.elapsedSeconds / 60)} 分钟</dd>
        </div>
        <div>
          <dt className="text-[#685c80]">请小帮手帮忙</dt>
          <dd className="mt-1 font-semibold">{progress.helpCount} 次</dd>
        </div>
        <div>
          <dt className="text-[#685c80]">又看了几遍</dt>
          <dd className="mt-1 font-semibold">{progress.replayCount} 次</dd>
        </div>
      </dl>
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="disney-btn-glass sm:col-span-2" onClick={onRestart}>
          <ReplayIcon />
          再折一次
        </button>
        <button
          className={onExport ? 'disney-btn-glass' : 'disney-btn-glass sm:col-span-2'}
          onClick={onPrint}
        >
          <PrinterIcon />
          打印 A4 说明书
        </button>
        {onExport && (
          <button className="disney-btn-glass" onClick={onExport}>
            <DownloadIcon />
            保存模型文件
          </button>
        )}
        <button className="disney-btn-primary sm:col-span-2" onClick={onHome}>
          <ArrowLeftIcon />
          回首页选作品
        </button>
      </div>
      <p className="text-xs text-[#685c80]">学习记录只留在当前设备里，不会上传哦。</p>
    </div>
  )
}
