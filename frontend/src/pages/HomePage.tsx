import { lazy, Suspense, useRef, useState } from 'react'
import { loadVlmConfig } from '../utils/vlmClient'
import { LearnedGalleryModal } from '../components/LearnedGalleryModal'
import { TutorialThumb } from '../components/TutorialThumb'
import type { Tutorial } from '../geometry/types'
import { clearAllProgress, getAllTutorialProgress, resetTutorialProgress } from '../utils/storage'

const OrigamiCanvas = lazy(() => import('../components/OrigamiCanvas'))

interface HomePageProps {
  tutorials: Tutorial[] | null
  onOpen: (tutorial: Tutorial) => void
  onImport: () => void
}

const difficultyLabels = { 入门: '轻松上手', 进阶: '小小高手', 挑战: '折纸达人' }
export const categoryLabels: Record<string, string> = {
  飞行器: '会飞的', 动物: '小动物', 自然: '大自然', 器物: '小物件',
}
const modelLabels: Record<string, string> = {
  yacht: '帆船', fox_head: '狐狸', tulip: '郁金香', cat: '猫咪', cup: '水杯',
}
const searchAliases: Record<string, string> = {
  飞行器: '会飞 纸飞机', 自然: '花草', 入门: '简单 初学', 进阶: '中等', 挑战: '较难',
}
const filters = { '': '全部', 还没学: '还没学', ...categoryLabels }
const textAction = 'min-h-11 px-2 text-sm text-[#586370] hover:text-[#161B22] hover:underline'

const featuredLabels: Record<string, string> = {
  yacht: '小帆船',
  fox_head: '小狐狸',
  tulip: '郁金香',
  cat: '小猫咪',
  cup: '小水杯',
}

function PaperColors({ paper }: Pick<Tutorial, 'paper'>) {
  return <span aria-hidden="true" className="inline-flex -space-x-1">
    {[paper.frontColor, paper.backColor].map((color, i) =>
      <span key={i} className="size-3.5 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}
  </span>
}

export function HomePage({ tutorials, onOpen, onImport }: HomePageProps) {
  const [configured] = useState(() => Boolean(loadVlmConfig()))
  const numberOf = (item: Tutorial) => `NO. ${String((tutorials?.indexOf(item) ?? 0) + 1).padStart(2, '0')}`
  const [records, setRecords] = useState(getAllTutorialProgress)
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const libraryRef = useRef<HTMLElement>(null)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [demoId, setDemoId] = useState('yacht')
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const isFiltering = terms.length > 0 || filter !== ''
  const completed = tutorials?.filter(tutorial => records[tutorial.id]?.completed).length ?? 0
  const demos = Object.entries(featuredLabels).flatMap(([id, label]) =>
    tutorials?.filter(tutorial => tutorial.id === id && tutorial.actions.length > 0)
      .map(tutorial => ({ tutorial, label })) ?? [],
  )
  const demo = (demos.find(({ tutorial }) => tutorial.id === demoId) ?? demos[0])?.tutorial
  const visible = tutorials?.filter(tutorial => {
    const category = tutorial.category ?? ''
    const searchable = [
      tutorial.title, tutorial.subtitle, category, tutorial.difficulty, modelLabels[tutorial.id],
      featuredLabels[tutorial.id], categoryLabels[category], difficultyLabels[tutorial.difficulty],
      searchAliases[category], searchAliases[tutorial.difficulty], searchAliases[tutorial.id],
    ].join(' ').toLowerCase()
    const matchesFilter = filter === '还没学' ? !records[tutorial.id] : !filter || filter === category
    return matchesFilter && terms.every(term => searchable.includes(term))
  })

  function scrollToLibrary() {
    libraryRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    })
  }

  function search(value: string) {
    setQuery(value)
    if (!query.trim() && value.trim()) scrollToLibrary()
  }

  function replayTutorial(tutorial: Tutorial) {
    resetTutorialProgress(tutorial.id)
    setRecords(getAllTutorialProgress())
    onOpen(tutorial)
  }

  function clearRecords() {
    if (!window.confirm('要清空这台设备上的所有折纸记录吗？')) return
    clearAllProgress()
    setRecords(getAllTutorialProgress())
  }

  return (
    <main className="screen-only min-h-screen bg-[#FAFAF8] text-[#161B22] [&_:focus-visible]:outline-[#161B22]">
      <header className="sticky top-0 z-20 border-b border-[#E5E9EE] bg-[#FAFAF8]/90 backdrop-blur-md">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 px-5 py-2 sm:px-8 sm:py-3">
          <a href="#library" className={`${textAction} col-start-1 row-start-2 inline-flex items-center justify-self-start lg:row-start-1`}
            onClick={event => { event.preventDefault(); scrollToLibrary() }}>作品库</a>
          <div className="col-span-3 row-start-1 justify-self-center lg:col-span-1 lg:col-start-2">
            <img src="./logo.png" alt="纸间 · PaperFold" className="gallery-logo" />
          </div>
          <div className="col-span-2 col-start-2 row-start-2 flex flex-wrap items-center justify-end gap-1 lg:col-span-1 lg:col-start-3 lg:row-start-1">
            <button className={textAction} aria-haspopup="dialog" disabled={!tutorials}
              onClick={() => setGalleryOpen(true)}>作品架 ({completed}/{tutorials?.length ?? 0})</button>
            <button className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#161B22] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2B3440] sm:text-sm" onClick={onImport}>
              {configured ? <span aria-label="已配置" className="size-2 rounded-full bg-[#2F9E77]" /> :
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M10 3 12.5 10 20 13 12.5 15.5 10 23 7.5 15.5 0 13 7.5 10ZM19 0l1.3 3.7L24 5l-3.7 1.3L19 10l-1.3-3.7L14 5l3.7-1.3Z" />
                </svg>}
              AI 识图 · 大模型
            </button>
            {Object.keys(records).length > 0 && <button className={textAction} onClick={clearRecords}>清空</button>}
          </div>
        </div>
      </header>

      <section className="mx-auto grid max-w-7xl gap-6 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
        <div className="flex min-w-0 flex-col justify-center lg:pr-4">
          <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-[#EAF2F8] px-3 py-1 text-xs font-medium text-[#355069]">
            3D 折纸工坊 · {tutorials?.length ?? 8} 套真实几何模型 · 支持 AI 识图
          </span>
          <h1 className="home-editorial mt-4 text-4xl font-bold leading-[1.18] tracking-tight text-[#161B22] sm:text-5xl sm:leading-[1.18]">
            把一张方纸，<br />折成小世界。
          </h1>
          <div className="mt-5 flex max-w-md items-center gap-3 rounded-xl border border-[#DCE3EA] bg-white px-4 py-2.5 shadow-sm transition focus-within:border-[#161B22]">
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0">
              <circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" strokeLinecap="round" />
            </svg>
            <input type="search" aria-label="搜折纸作品" value={query} onChange={event => search(event.target.value)}
              placeholder="搜作品，如：帆船、郁金香、小狐狸…" className="min-w-0 flex-1 bg-transparent text-sm !outline-none sm:text-base" />
          </div>
          {demos.length > 0 && <div role="group" aria-label="切换三维预览" className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-[#586370] sm:text-sm lg:text-xs xl:text-sm">
            <span>试试看：</span>
            {demos.map(({ tutorial, label }) => (
              <button key={tutorial.id} aria-pressed={demo?.id === tutorial.id} onClick={() => setDemoId(tutorial.id)}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-[#E2E7EC] bg-white px-3 py-1.5 text-xs transition hover:border-[#161B22] aria-pressed:border-[#161B22] aria-pressed:bg-[#161B22] aria-pressed:text-white">
                {demo?.id === tutorial.id && <span aria-hidden="true" className="size-1.5 rounded-full bg-[#E07A5F]" />}
                {label}
              </button>
            ))}
          </div>}
          <p className="mt-5 text-sm text-[#586370]">想折纸书或网上的图解？{' '}
            <button className="font-semibold text-[#161B22] underline-offset-4 hover:underline" onClick={onImport}>去连接 AI 视觉大模型识图 →</button>
          </p>
        </div>

        {demo && <div className="min-w-0">
          <div className="paper-stage overflow-hidden rounded-2xl bg-[#DCEBF4] ring-1 ring-[#C9DDEA]">
            <Suspense fallback={<div className="aspect-[16/10] p-8"><TutorialThumb tutorial={demo} cardstock className="h-full w-full" /></div>}>
              <OrigamiCanvas key={demo.id} tutorial={demo} stepIndex={demo.actions.length - 1}
                progress={1} isCompleted={true} displayMode="preview" autoRotate={true} className="aspect-[16/10] w-full" />
            </Suspense>
          </div>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex flex-wrap items-center gap-2 text-sm font-semibold">
              <span className="font-mono text-xs text-[#586370]">{numberOf(demo)}</span>
              {demo.title} <span className="font-normal text-[#586370]">· {demo.actions.length} 步</span><PaperColors paper={demo.paper} />
            </h2>
            <button className="min-h-11 rounded-xl bg-[#161B22] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#2C3542]"
              onClick={() => onOpen(demo)}>开始折纸 →</button>
          </div>
        </div>}
      </section>

      <section id="library" ref={libraryRef} aria-labelledby="library-heading" className="scroll-mt-40 lg:scroll-mt-20 border-t border-[#E5E9EE]">
        <div className="mx-auto max-w-7xl px-5 pb-16 pt-3 sm:px-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6">
            <h2 id="library-heading" className="text-xl font-bold">作品库</h2>
            <nav aria-label="作品分类" className="flex max-w-full gap-1 overflow-x-auto py-1">
              {Object.entries(filters).map(([value, label]) => (
                <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}
                  className="shrink-0 rounded-full px-4 py-2 text-sm text-[#586370] transition hover:bg-[#EAF2F8] aria-pressed:bg-[#161B22] aria-pressed:text-white">{label}</button>
              ))}
            </nav>
          </div>
          {!tutorials && <p role="status">正在找折纸作品…</p>}
          {visible?.length === 0 && <div className="py-5">
            <p role="status" className="text-[#586370]">没找到这样的作品，换个词试试吧。</p>
            {isFiltering && <button className={textAction} onClick={() => { setQuery(''); setFilter('') }}>看看全部作品</button>}
          </div>}
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible?.map(tutorial => (
              <button key={tutorial.id} onClick={() => onOpen(tutorial)} className="group min-w-0 rounded-2xl border border-[#E5E9EE] bg-white p-3 text-left shadow-[0_4px_18px_rgba(22,27,34,0.035)] transition duration-200 hover:-translate-y-0.5 hover:border-[#CDD7E1] hover:shadow-[0_12px_28px_rgba(22,27,34,0.08)]">
                <div className="relative rounded-xl bg-[#EAF2F8] p-5 transition group-hover:bg-[#E0EEF7]">
                  <span className="absolute left-3 top-3 font-mono text-xs text-[#355069]">{numberOf(tutorial)}</span>
                  {records[tutorial.id]?.completed && <span className="absolute right-3 top-2 rounded-full bg-[#D8F3E8] px-2 py-1 text-xs font-semibold text-[#17674C]">已学会 ✓</span>}
                  <TutorialThumb tutorial={tutorial} cardstock className="h-36 w-full sm:h-40" />
                </div>
                <div className="mx-1 mt-3 flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{tutorial.title}</h3>
                  <PaperColors paper={tutorial.paper} />
                </div>
                <p className="mx-1 mb-1 mt-1 text-sm text-[#586370]">{tutorial.actions.length} 步 · {difficultyLabels[tutorial.difficulty]}</p>
              </button>
            ))}
          </div>
        </div>
      </section>
      <footer className="mx-auto max-w-7xl px-5 pb-5 text-xs text-[#586370] sm:px-8">
        折纸模型来自 <a className="underline" href="https://huggingface.co/datasets/mayaweiz/PurelandFold">PurelandFold</a>（Maya Moriya 等，<a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>），经坐标转换。
      </footer>
      {tutorials && <LearnedGalleryModal open={galleryOpen} onClose={() => setGalleryOpen(false)}
        tutorials={tutorials} progressMap={records} onOpenTutorial={replayTutorial} />}
    </main>
  )
}
