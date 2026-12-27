import type { TutorialProgress } from '../utils/storage'
import { ArrowLeftIcon, CheckIcon, DownloadIcon, PrinterIcon, ReplayIcon } from './Icons'

interface CompletionCardProps {
  progress: TutorialProgress
  onRestart: () => void
  onPrint: () => void
  onExport?: () => void
  onHome: () => void
}

export function CompletionCard({ progress, onRestart, onPrint, onExport, onHome }: CompletionCardProps) {
  return (
    <div className="completion-card space-y-6 text-center">
      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full star-badge relative before:absolute before:right-0 before:top-0 before:content-['✦']">
        <CheckIcon width={36} height={36} className="rounded-full bg-amber-500 p-2 text-white" />
      </div>
      <h2 className="disney-title text-3xl">太棒啦！你折好啦！</h2>
      <dl className="grid grid-cols-3 divide-x divide-[#ece3f7] rounded-2xl bg-[#fff9ef] py-4 text-sm tabular-nums">
        <div><dt className="text-[#685c80]">折了多久</dt><dd className="mt-1 font-semibold">{Math.ceil(progress.elapsedSeconds / 60)} 分钟</dd></div>
        <div><dt className="text-[#685c80]">请小帮手帮忙</dt><dd className="mt-1 font-semibold">{progress.helpCount} 次</dd></div>
        <div><dt className="text-[#685c80]">又看了几遍</dt><dd className="mt-1 font-semibold">{progress.replayCount} 次</dd></div>
      </dl>
      <div className="grid gap-2 sm:grid-cols-2">
        <button className="disney-btn-primary sm:col-span-2" onClick={onRestart}><ReplayIcon />再折一次</button>
        <button className="disney-btn-glass" onClick={onPrint}><PrinterIcon />打印 A4 说明书</button>
        {onExport && <button className="disney-btn-glass" onClick={onExport}><DownloadIcon />保存模型文件</button>}
        <button className="disney-btn-glass sm:col-span-2" onClick={onHome}><ArrowLeftIcon />再去选一个</button>
      </div>
      <p className="text-xs text-[#685c80]">学习记录只留在当前设备里，不会上传哦。</p>
    </div>
  )
}
