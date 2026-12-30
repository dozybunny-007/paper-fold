import { type CSSProperties, useCallback, useEffect, useMemo, lazy, Suspense, useRef, useState } from 'react'
import { loadVlmConfig } from '../utils/vlmClient'
import { LearnedGalleryModal } from '../components/LearnedGalleryModal'
import { TutorialThumb } from '../components/TutorialThumb'
import type { Tutorial } from '../geometry/types'
import { clearAllProgress, getAllTutorialProgress, resetTutorialProgress } from '../utils/storage'

import { PaperBrand, quietMode, shouldIntroduce } from '../components/PaperArt'

const OrigamiCanvas = lazy(() => import('../components/OrigamiCanvas'))

interface HomePageProps {
  tutorials: Tutorial[] | null
  onOpen: (tutorial: Tutorial) => void
  onImport: () => void
}

const difficultyLabels = { 入门: '轻松上手', 进阶: '小小高手', 挑战: '折纸达人' }
export const categoryLabels: Record<string, string> = {
  入门基础:'入门基础', 动物折纸:'动物折纸', 玩具与飞行:'玩具与飞行', 鲜花自然:'鲜花自然', 盒子与小物:'盒子与小物',
}
const searchAliases: Record<string, string> = {
  玩具与飞行: '会飞 飞行器',
  入门: '简单 初学',
  进阶: '中等',
  挑战: '较难',
}
const filters = { '': '全部', 还没学: '还没学', ...categoryLabels }
const textAction = 'min-h-11 px-2 text-sm text-[#685c80] hover:text-[#3E3354] hover:underline'

const featuredLabels: Record<string, string> = {
  'mihai-crane': '千纸鹤',
  'mihai-paper-plane':'纸飞机',
  'mihai-viking-longship':'小帆船',
  'mihai-puppy':'小狗狗',
  'mihai-house':'小红房',
}

function PaperColors({ paper }: Pick<Tutorial, 'paper'>) {
  return (
    <span aria-hidden="true" className="inline-flex -space-x-1">
      {[paper.frontColor, paper.backColor].map((color, i) => (
        <span
          key={i}
          className="size-3.5 rounded-full border border-black/10"
          style={{ backgroundColor: color }}
        />
      ))}
    </span>
  )
}

export function HomePage({ tutorials, onOpen, onImport }: HomePageProps) {
  const [configured] = useState(() => Boolean(loadVlmConfig()))
  const [records, setRecords] = useState(getAllTutorialProgress)
  const [filter, setFilter] = useState('')
  const [query, setQuery] = useState('')
  const libraryRef = useRef<HTMLElement>(null)
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [demoId, setDemoId] = useState('mihai-crane')
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const isFiltering = terms.length > 0 || filter !== ''
  const completed = tutorials?.filter((tutorial) => records[tutorial.id]?.completed).length ?? 0
  const demos = useMemo(
    () =>
      Object.entries(featuredLabels).flatMap(
        ([id, label]) =>
          tutorials
            ?.filter((tutorial) => tutorial.id === id && tutorial.actions.length > 0)
            .map((tutorial) => ({ tutorial, label })) ?? [],
      ),
    [tutorials],
  )
  const demo = (demos.find(({ tutorial }) => tutorial.id === demoId) ?? demos[0])?.tutorial
  const visible = tutorials?.filter((tutorial) => {
    const category = tutorial.category ?? ''
    const searchable = [
      tutorial.actions.length + '步',
      tutorial.id,
      tutorial.title,
      tutorial.subtitle,
      category,
      tutorial.difficulty,
      featuredLabels[tutorial.id],
      categoryLabels[category],
      difficultyLabels[tutorial.difficulty],
      searchAliases[category],
      searchAliases[tutorial.difficulty],
      searchAliases[tutorial.id],
    ]
      .join(' ')
      .toLowerCase()
    const matchesFilter = filter === '还没学' ? !records[tutorial.id] : !filter || filter === category
    return matchesFilter && terms.every((term) => searchable.includes(term))
  })

  function scrollToLibrary() {
    libraryRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'start',
    })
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

  const [intro, setIntro] = useState(shouldIntroduce)
  const [stageReady, setStageReady] = useState(!intro)
  useEffect(() => {
    if (!intro) {
      setStageReady(true)
      return
    }
    // Load code and texture separately. Mount the stage during the finished wordmark hold.
    const timer = window.setTimeout(() => {
      void import('../origami3d/studio.js').then(m => m.warmPaper()).catch(() => {})
      void import('../components/OrigamiCanvas').catch(() => {})
    }, 200)
    const mount = window.setTimeout(() => setStageReady(true), 3390)
    return () => {
      window.clearTimeout(timer)
      window.clearTimeout(mount)
    }
  }, [intro])
  const finish = useCallback(() => setIntro(false), [])
  const [paused, setPaused] = useState(quietMode)
  const [spin, setSpin] = useState(() => !quietMode())
  const [trial, setTrial] = useState<number | null>(null)
  const trying = trial !== null
  const [preview, setPreview] = useState(
    () => !quietMode() || matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [searching, setSearching] = useState(false)
  const [fonts, setFonts] = useState(false)
  const [face, setFace] = useState('Fredoka')
  const [cn, setCn] = useState('Microsoft YaHei')
  const [reaction, setReaction] = useState(0)
  const start = useRef(0)
  const index = demos.findIndex((item) => item.tutorial === demo)
  const theme = demo ? { bg: demo.paper.frontColor, ink: '#24332e' } : null
  const [holding, setHolding] = useState(false)
  const cover = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  useEffect(() => {
    const watcher = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    watcher.observe(cover.current!)
    return () => watcher.disconnect()
  }, [])
  const next = useCallback(
    (offset: number) => {
      setTrial(null)
      if (demos.length) setDemoId(demos[(index + offset + demos.length) % demos.length].tutorial.id)
    },
    [index, demos],
  )
  useEffect(() => {
    if (trying || !demo || !inView || paused || holding || intro || galleryOpen || searching || fonts) return
    const handle = setTimeout(() => next(1), 6500)
    return () => clearTimeout(handle)
  }, [trying, demo?.id, inView, paused, holding, intro, galleryOpen, searching, fonts, next])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        trying ||
        !inView ||
        intro ||
        galleryOpen ||
        searching ||
        fonts ||
        e.target instanceof HTMLInputElement
      )
        return
      if (e.key === 'ArrowRight') next(1)
      if (e.key === 'ArrowLeft') next(-1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [trying, next, inView, intro, galleryOpen, searching, fonts])
  const recent = (tutorials ?? [])
    .filter((t) => records[t.id]?.completed)
    .sort((a, b) => (records[b.id].completedAt ?? '').localeCompare(records[a.id].completedAt ?? ''))
    .slice(0, 3)
  const score = (t: Tutorial) =>
    recent.reduce(
      (v, h, j) =>
        v +
        ((h.category === t.category ? 5 : 0) +
          (h.difficulty === t.difficulty ? 4 : 0) +
          1 / (1 + Math.abs(h.actions.length - t.actions.length))) /
          (j + 1),
      0,
    )
  const fresh = (tutorials ?? []).filter((t) => !records[t.id]?.completed)
  const recommended = (fresh.length ? fresh : [...(tutorials ?? [])])
    .sort((a, b) => score(b) - score(a) || a.actions.length - b.actions.length)
    .slice(0, 3)
  const results = terms.length ? visible : recommended
  return (
    <main
      className={'screen-only pf-home' + (intro ? ' introducing' : '')}
      style={
        {
          '--base': theme?.bg,
          '--ink': theme?.ink,
          '--display': face,
          fontFamily: cn + ', sans-serif',
        } as CSSProperties
      }
    >
      <div className="pf-cover" ref={cover}>
        {intro && (
          <div className="paper-curtain" onClick={finish}>
            <button>跳过开场 →</button>
          </div>
        )}
        <header className="pf-top">
          <PaperBrand
            intro={intro}
            close={finish}
            replay={() => (quietMode() ? scrollToLibrary() : setIntro(true))}
          />
          <nav>
            <button onClick={scrollToLibrary}>作品库</button>
            <button onClick={onImport}>AI 老师{configured ? ' •' : ''}</button>
            <button disabled={!tutorials} onClick={() => setGalleryOpen(true)}>
              我的作品{completed ? ' · ' + completed : ''}
            </button>
          </nav>
          <div className="pf-tools">
            <div
              className="pf-find"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setSearching(false)
              }}
            >
              <input
                type="search"
                value={query}
                aria-label="搜索作品"
                placeholder="搜索作品、类型或难度"
                onFocus={() => setSearching(true)}
                onChange={(e) => {
                  setFilter('')
                  setQuery(e.target.value)
                }}
                onKeyDown={(e) => {
                  if (e.nativeEvent.isComposing) return
                  if (e.key === 'Escape') e.currentTarget.blur()
                  if (e.key === 'Enter' && results?.length) onOpen(results[0])
                }}
              />
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="10" cy="10" r="7" />
                <path d="m15 15 6 6" />
              </svg>
              {searching && (
                <div className="pf-panel" onMouseDown={(e) => e.preventDefault()}>
                  <small>
                    {terms.length
                      ? '找到 ' + (results?.length ?? 0) + ' 件作品'
                      : recent.length
                        ? '根据「' + recent[0].title + '」推荐'
                        : '轻松上手'}
                  </small>
                  {results?.map((t) => (
                    <button key={t.id} onClick={() => onOpen(t)}>
                      <TutorialThumb tutorial={t} className="size-12" />
                      {t.title}
                      <small>
                        {t.difficulty} · {t.actions.length} 步
                      </small>
                    </button>
                  ))}
                  <button
                    onClick={(e) => {
                      e.currentTarget.blur()
                      setSearching(false)
                      scrollToLibrary()
                    }}
                  >
                    浏览作品库 ↗
                  </button>
                </div>
              )}
            </div>
            <div
              className="relative"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setFonts(false)
              }}
            >
              <button
                className="pf-round"
                aria-expanded={fonts}
                aria-label="选择字体"
                onClick={() => setFonts(!fonts)}
              >
                Aa
              </button>
              {fonts && (
                <div className="pf-panel">
                  {[
                    'Fredoka',
                    'Archivo',
                    'Fraunces',
                    'Microsoft YaHei',
                    'YouYuan',
                    'STXihei',
                    'STZhongsong',
                    'STKaiti',
                    'STXinwei',
                  ].map((name, j) => (
                    <button
                      key={name}
                      style={{ fontFamily: name }}
                      onClick={() => {
                        if (j < 3) setFace(name)
                        else setCn(name)
                        setFonts(false)
                      }}
                    >
                      {j < 3
                        ? 'Paper Fold · ' + name
                        : ['微软雅黑', '幼圆', '华文细黑', '华文中宋', '华文楷体', '华文新魏'][j - 3]}
                      {face === name || cn === name ? ' ✓' : ''}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              className="pf-round"
              aria-label={paused ? '播放轮播' : '暂停轮播'}
              onClick={() => { setPaused(!paused); setSpin(paused); if (paused) setPreview(true) }}
            >
              {paused ? '▶' : 'Ⅱ'}
            </button>
          </div>
        </header>
        {!tutorials && (
          <p className="paper-loading" role="status">
            正在准备折纸作品…
          </p>
        )}
        {demo && (
          <>
            <section className={'pf-scene' + (trying ? ' trying' : '')}>
              <div className="pf-copy">
                <div className="paper-kicker">
                  <span /> 3D 互动折纸
                </div>
                <h1>
                  把一张纸，
                  <br />
                  折成<span>你的想象</span>
                </h1>
                <p key={demo.id}>
                  跟着 3D 动画，用 {demo.actions.length} 步折出{demo.title}。
                </p>
                <div className="paper-actions">
                  <button className="pf-start" onClick={() => onOpen(demo)}>
                    开始折纸　→
                  </button>
                  <button
                    className="try-button"
                    aria-pressed={trying}
                    onClick={() => {
                      setPreview(true)
                      setTrial(trying ? null : 0)
                    }}
                  >
                    {trying ? '看成品' : '试折第一步'}
                  </button>
                </div>
              </div>
              <div
                className="pf-right"
                onPointerDown={() => setHolding(true)}
                onPointerLeave={() => setHolding(false)}
                onPointerCancel={() => setHolding(false)}
                onPointerUp={() => setHolding(false)}
              >
                <svg className="diorama" viewBox="0 0 600 540" aria-hidden="true">
                  <defs>
                    <clipPath id="scene-cut">
                      <circle cx="300" cy="265" r="234" />
                    </clipPath>
                  </defs>
                  <g clipPath="url(#scene-cut)">
                    <circle cx="300" cy="265" r="234" className="sky" />
                    <circle cx="411" cy="148" r="62" fill="#ffdc91" />
                    <path fill="#fffaf0" d="M0 390L155 294 270 419 450 316 600 374V550H0Z" />
                    <path className="hill" d="M0 319Q176 322 368 478L600 368V540H0Z" />
                    <path className="hill near" d="M120 540Q330 363 600 374V540Z" />
                  </g>
                  <path
                    fill="none"
                    stroke="#516957"
                    strokeDasharray="4 7"
                    d="M38 326Q-20 122 285 118T555 298"
                  />
                  <path
                    fill="#fffefa"
                    d="M38 177q9-25 35-24a40 40 0 0 1 76 2q26-3 35 22Z M449 244q7-17 21-16a27 27 0 0 1 52-1q21 0 25 17Z"
                  />
                  <path
                    fill="#e89548"
                    d="M190 53l6 16 14 5-14 5-6 16-5-16-15-5 15-5ZM518 310l4 11 10 4-10 4-4 11-4-11-10-4 10-4Z"
                  />
                </svg>
                {preview && inView && stageReady ? (
                  <Suspense
                    fallback={
                      <div role="status">
                        <TutorialThumb tutorial={demo} cardstock />
                        正在载入 3D 模型…
                      </div>
                    }
                  >
                    <OrigamiCanvas
                      key={demo.id}
                      tutorial={demo}
                      stepIndex={trying ? 0 : demo.actions.length - 1}
                      progress={trial ?? 1}
                      isCompleted={!trying}
                      displayMode={trying ? 'step' : 'preview'}
                      homePreview
                      deferPreview={intro}
                      autoRotate={inView && spin && !intro && !trying && !galleryOpen}
                      className="pf-stage aspect-square w-full"
                    />
                  </Suspense>
                ) : (
                  <button
                    className="pf-model"
                    key={demo.id + reaction}
                    aria-label={demo.title + '，点击互动'}
                    onPointerDown={(e) => {
                      start.current = e.clientX
                      e.currentTarget.setPointerCapture(e.pointerId)
                    }}
                    onPointerUp={(e) => {
                      const dx = e.clientX - start.current
                      if (Math.abs(dx) > 45) next(dx < 0 ? 1 : -1)
                    }}
                    onClick={() => setReaction((v) => v + 1)}
                    onPointerMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect()
                      e.currentTarget.style.setProperty(
                        '--turn',
                        ((e.clientX - r.left) / r.width - 0.5) * 23 + 'deg',
                      )
                    }}
                    onPointerLeave={(e) => e.currentTarget.style.removeProperty('--turn')}
                  >
                    <TutorialThumb tutorial={demo} className="pf-art" />
                  </button>
                )}
                <div className="paper-model-info">
                  {trying ? (
                    <label>
                      {demo.actions[0].shortInstruction}
                      <input
                        aria-label="拖动试折第一步"
                        type="range"
                        min={0}
                        max={100}
                        value={Math.round((trial ?? 0) * 100)}
                        onChange={(e) => setTrial(Number(e.target.value) / 100)}
                      />
                      <small>
                        {trial === 1 ? '第一步完成！点「开始折纸」继续学习' : '左右拖动，看看纸怎么折'}
                      </small>
                    </label>
                  ) : (
                    <>
                      <strong>{demo.title}</strong>
                      <button className="pf-switch" onClick={() => { setPreview(true); setSpin(!preview || !spin) }}>
                        {!preview ? '打开 3D 预览' : spin ? '暂停旋转' : '继续旋转'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            </section>
            <div className="pf-bottom">
              <div>
                <button className="pf-round" aria-label="上一个作品" onClick={() => next(-1)}>
                  ←
                </button>
                <span>
                  0{index + 1}　/　0{demos.length}
                </span>
                <button className="pf-round" aria-label="下一个作品" onClick={() => next(1)}>
                  →
                </button>
              </div>
              <div className="pf-strip" role="group" aria-label="精选作品">
                {demos.map(({ tutorial: t, label }) => (
                  <button
                    key={t.id}
                    aria-label={label}
                    aria-pressed={demo.id === t.id}
                    onClick={() => {
                      setTrial(null)
                      setDemoId(t.id)
                    }}
                  >
                    <TutorialThumb tutorial={t} className="pf-art" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <section id="library" ref={libraryRef} aria-labelledby="library-heading" className="scroll-mt-5">
        <div className="mx-auto max-w-7xl px-5 pb-16 pt-3 sm:px-8">
          <div className="library-line">
            <button onClick={() => window.scrollTo({ top: 0 })}>↑ 返回首页</button>
            <span>{visible?.length ?? 0} 件作品</span>
          </div>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 id="library-heading" className="disney-title text-3xl">
              作品库
            </h2>
            <input
              className="pf-lib-search"
              type="search"
              aria-label="筛选作品库"
              placeholder="搜索作品…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <nav
              aria-label="作品分类"
              className="flex max-w-full gap-1 overflow-x-auto rounded-full bg-white/85 p-1.5 shadow-md shadow-violet-100 backdrop-blur-md"
            >
              {Object.entries(filters).map(([value, label]) => (
                <button
                  key={value}
                  aria-pressed={filter === value}
                  onClick={() => setFilter(value)}
                  className="shrink-0 rounded-full px-4 py-2 font-bold hover:bg-violet-50 aria-pressed:bg-gradient-to-r aria-pressed:from-[#689df6] aria-pressed:to-[#9874ec] aria-pressed:text-white"
                >
                  {label}
                </button>
              ))}
            </nav>
          </div>
          {!tutorials && <p role="status">正在找折纸作品…</p>}
          {visible?.length === 0 && (
            <div className="py-5">
              <p role="status" className="text-[#685c80]">
                没找到这样的作品，换个词试试吧。
              </p>
              {isFiltering && (
                <button
                  className={textAction}
                  onClick={() => {
                    setQuery('')
                    setFilter('')
                  }}
                >
                  看看全部作品
                </button>
              )}
            </div>
          )}
          <div className="pf-grid grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {visible?.map((tutorial) => (
              <button
                key={tutorial.id}
                onClick={() => onOpen(tutorial)}
                style={{ backgroundColor: tutorial.paper.frontColor + '30' }}
                className="bygga-card min-w-0 p-3 text-left transition motion-safe:hover:-translate-y-1"
              >
                <div className="watercolor relative rounded-2xl p-5">
                  {records[tutorial.id]?.completed && (
                    <span className="star-badge absolute right-3 top-3 text-xs">★ 已学会</span>
                  )}
                  <TutorialThumb tutorial={tutorial} cardstock className="h-36 w-full sm:h-40" />
                </div>
                <div className="mx-1 mt-3 flex items-center justify-between gap-2">
                  <h3 className="disney-title text-2xl">{tutorial.title}</h3>
                  <PaperColors paper={tutorial.paper} />
                </div>
                <p className="mx-1 mb-1 mt-1 text-sm text-[#685c80]">
                  {tutorial.actions.length} 步 · {difficultyLabels[tutorial.difficulty]}
                  <span className="card-link">↗</span>
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>
      <footer className="mx-auto max-w-7xl px-5 pb-5 text-xs text-[#685c80] sm:px-8">
        {Object.keys(records).length > 0 && (
          <button className={textAction} onClick={clearRecords}>
            清空学习记录
          </button>
        )}{' '}
        3D 折纸引擎与模型来自{' '}
        <a className="underline" href="https://github.com/mihaistancu/origami">
          Origami in 3D (mihaistancu/origami, MIT)
        </a>
      </footer>
      {tutorials && (
        <LearnedGalleryModal
          open={galleryOpen}
          onClose={() => setGalleryOpen(false)}
          onBrowse={() => {
            setGalleryOpen(false)
            requestAnimationFrame(scrollToLibrary)
          }}
          tutorials={tutorials}
          progressMap={records}
          onOpenTutorial={replayTutorial}
        />
      )}
    </main>
  )
}
