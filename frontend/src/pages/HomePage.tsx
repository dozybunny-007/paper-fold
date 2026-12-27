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
const textAction = 'min-h-11 px-2 text-sm text-[#685c80] hover:text-[#3E3354] hover:underline'

const featuredLabels: Record<string, string> = {
  crane_3d: '千纸鹤',
  boat_3d: '立体纸船',
  airplane_3d: '纸飞机',
  fox_head: '小狐狸',
  tulip: '郁金香',
}

function PaperColors({ paper }: Pick<Tutorial, 'paper'>) {
  return <span aria-hidden="true" className="inline-flex -space-x-1">
    {[paper.frontColor, paper.backColor].map((color, i) =>
      <span key={i} className="size-3.5 rounded-full border border-black/10" style={{ backgroundColor: color }} />)}
  </span>
}

export function HomePage({ tutorials, onOpen, onImport }: HomePageProps) {
  const [configured] = useState(() => Boolean(loadVlmConfig()))
  const [records, setRecords] = useState(getAllTutorialProgress)
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const libraryRef = useRef<HTMLElement>(null)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [demoId, setDemoId] = useState('crane_3d')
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
    <main className="screen-only min-h-screen">
      <div className="disney-sky-hero pb-12">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full" viewBox="0 0 1440 680" preserveAspectRatio="none">
          <defs>
            <linearGradient id="dust"><stop stopColor="#fff" stopOpacity="0"/><stop offset=".6" stopColor="#fff"/><stop offset="1" stopColor="#ffcf76"/></linearGradient>
            <path id="wish" d="M0-14Q1-1 11 0Q1 1 0 14Q-1 1-11 0Q-1-1 0-14"/>
          </defs>
          <g fill="none" stroke="url(#dust)">
            <path d="M285 325Q870 -204 1370 197" strokeWidth="3"/>
            <path d="M290 340Q870 -195 1370 197" strokeWidth="4" strokeLinecap="round" strokeDasharray="1 13"/>
          </g>
          {[[75,120],[420,100],[640,144],[854,64],[1230,98],[1360,215],[98,560],[605,486],[1380,460]].map(([x,y],i) =>
            <use key={x} href="#wish" x={x} y={y} fill={i%2 ? '#ffce78' : 'white'} />)}
          <path fill="#FFFBF7" d="M0 635Q85 571 190 632Q300 600 456 650T800 642T1130 646Q1300 583 1440 630V681H0Z"/>
        </svg>
        <header className="relative z-10">
          <div className="mx-auto grid max-w-7xl grid-cols-[auto_1fr_auto] gap-y-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-2 px-5 py-2 sm:px-8 sm:py-3">
            <a href="#library" className="disney-btn-glass col-start-1 row-start-2 justify-self-start px-3 text-sm lg:row-start-1"
              onClick={event => { event.preventDefault(); scrollToLibrary() }}>作品库</a>
            <div className="disney-logo-halo col-span-3 row-start-1 justify-self-center lg:col-span-1 lg:col-start-2">
              <img src="./logo.png" alt="纸间 · PaperFold" className="gallery-logo" />
            </div>
            <div className="col-span-2 col-start-2 row-start-2 flex flex-wrap items-center justify-end gap-1 lg:col-span-1 lg:col-start-3 lg:row-start-1">
              <button className="disney-btn-glass px-3 text-sm" aria-haspopup="dialog" disabled={!tutorials}
                onClick={() => setGalleryOpen(true)}>★ 作品架 ({completed}/{tutorials?.length ?? 0})</button>
              <button className="disney-btn-magic px-3 text-sm" onClick={onImport}>
                {configured ? <span aria-label="已配置" className="size-2 rounded-full bg-[#56ff98]" /> : null}
                ✦ AI 识图
              </button>
              {Object.keys(records).length > 0 && <button className={textAction} onClick={clearRecords}>清空</button>}
            </div>
          </div>
        </header>

        <section className="mx-auto grid max-w-7xl gap-6 px-5 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-8">
          <div className="flex min-w-0 flex-col justify-center lg:pr-4">
            <span className="star-badge self-start text-sm">
              ✦ 梦幻 3D 折纸城堡 · 跟着星光慢慢折
            </span>
            <h1 className="home-editorial mt-5 text-[clamp(1.55rem,4vw,3rem)] leading-tight">
              把一张小方纸，折成<br />
              <span className="bg-gradient-to-r from-[#528be9] via-[#9663e3] to-[#e868a3] bg-clip-text text-[1.35em] text-transparent">童话小世界</span>
            </h1>
            <p className="mt-3 text-[#62567d] sm:text-lg">挑一个会动的小作品，像施展魔法一样一步步折出来</p>
            <div className="disney-btn-glass mt-6 max-w-md gap-3 py-3 focus-within:ring-2 focus-within:ring-violet-300">
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="shrink-0">
                <circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" strokeLinecap="round" />
              </svg>
              <input type="search" aria-label="搜折纸作品" value={query} onChange={event => search(event.target.value)}
                placeholder="搜作品，如：帆船、郁金香、小狐狸…" className="min-w-0 flex-1 bg-transparent text-sm !outline-none sm:text-base" />
            </div>
            {demos.length > 0 && <div role="group" aria-label="切换三维预览" className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-[#685c80] sm:text-sm lg:text-xs xl:text-sm">
              <span>试试看：</span>
              {demos.map(({ tutorial, label }) => (
                <button key={tutorial.id} aria-pressed={demo?.id === tutorial.id} onClick={() => setDemoId(tutorial.id)}
                  className="disney-btn-glass quick-pick min-h-9 px-3 text-sm">
                  {label}
                </button>
              ))}
            </div>}
            <p className="mt-5 text-sm text-[#685c80]">想折纸书或网上的图解？{' '}
              <button className="font-semibold text-[#3E3354] underline-offset-4 hover:underline" onClick={onImport}>试试 AI 识图 →</button>
            </p>
          </div>

          {demo && <div className="bygga-card min-w-0 p-3 sm:p-4">
            <div className="paper-stage disney-crystal-stage relative overflow-hidden rounded-3xl">
              <span aria-hidden="true" className="pointer-events-none absolute left-[10%] top-[15%] z-10 text-3xl text-amber-300">✦</span>
              <span aria-hidden="true" className="pointer-events-none absolute bottom-[16%] right-[12%] z-10 text-4xl text-white">✦</span>
              <Suspense fallback={<div className="aspect-[16/10] p-8"><TutorialThumb tutorial={demo} cardstock className="h-full w-full" /></div>}>
                <OrigamiCanvas key={demo.id} tutorial={demo} stepIndex={demo.actions.length - 1}
                  progress={1} isCompleted={true} displayMode="preview" autoRotate={true} className="aspect-[16/10] w-full" />
              </Suspense>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <div className="px-2 py-1">
                <h2 className="disney-title text-3xl">{demo.title}</h2>
                <p className="text-[#695c82]">只要 {demo.actions.length} 步 · {difficultyLabels[demo.difficulty]}</p>
              </div>
              <button className="disney-btn-primary px-7 py-3 text-xl"
                onClick={() => onOpen(demo)}>开始折纸 →</button>
            </div>
          </div>}
        </section>
      </div>

      <section id="library" ref={libraryRef} aria-labelledby="library-heading" className="scroll-mt-5">
        <div className="mx-auto max-w-7xl px-5 pb-16 pt-3 sm:px-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 id="library-heading" className="disney-title text-3xl">童话折纸珍藏馆</h2>
            <nav aria-label="作品分类" className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/85 p-1.5 shadow-md shadow-violet-100 backdrop-blur-md">
              {Object.entries(filters).map(([value, label]) => (
                <button key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}
                  className="shrink-0 rounded-full px-4 py-2 font-bold hover:bg-violet-50 aria-pressed:bg-gradient-to-r aria-pressed:from-[#689df6] aria-pressed:to-[#9874ec] aria-pressed:text-white">{label}</button>
              ))}
            </nav>
          </div>
          {!tutorials && <p role="status">正在找折纸作品…</p>}
          {visible?.length === 0 && <div className="py-5">
            <p role="status" className="text-[#685c80]">没找到这样的作品，换个词试试吧。</p>
            {isFiltering && <button className={textAction} onClick={() => { setQuery(''); setFilter('') }}>看看全部作品</button>}
          </div>}
          <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {visible?.map(tutorial => (
              <button key={tutorial.id} onClick={() => onOpen(tutorial)} className="bygga-card min-w-0 p-3 text-left transition motion-safe:hover:-translate-y-1">
                <div className="watercolor relative rounded-2xl p-5">
                  {records[tutorial.id]?.completed && <span className="star-badge absolute right-3 top-3 text-xs">★ 已学会</span>}
                  <TutorialThumb tutorial={tutorial} cardstock className="h-36 w-full sm:h-40" />
                </div>
                <div className="mx-1 mt-3 flex items-center justify-between gap-2">
                  <h3 className="disney-title text-2xl">{tutorial.title}</h3>
                  <PaperColors paper={tutorial.paper} />
                </div>
                <p className="mx-1 mb-1 mt-1 text-sm text-[#685c80]">{tutorial.actions.length} 步 · {difficultyLabels[tutorial.difficulty]}</p>
              </button>
            ))}
          </div>
        </div>
      </section>
      <footer className="mx-auto max-w-7xl px-5 pb-5 text-xs text-[#685c80] sm:px-8">
        立体折痕图来自 <a className="underline" href="https://github.com/amandaghassaei/OrigamiSimulator">OrigamiSimulator</a>（Amanda Ghassaei，MIT）。平折模型来自 <a className="underline" href="https://huggingface.co/datasets/mayaweiz/PurelandFold">PurelandFold</a>（Maya Moriya 等，<a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>），经坐标转换。
      </footer>
      {tutorials && <LearnedGalleryModal open={galleryOpen} onClose={() => setGalleryOpen(false)}
        tutorials={tutorials} progressMap={records} onOpenTutorial={replayTutorial} />}
    </main>
  )
}
