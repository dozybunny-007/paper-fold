import { AiTeacherConfigCard } from '../components/AiTeacherConfigCard'
import { diagnoseFoldPhoto, loadVlmConfig, validateFoldPhoto, type FoldCheckContext, type FoldDiagnosisResult } from '../utils/vlmClient'
import { quietMode } from '../components/PaperArt'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CompletionCard } from '../components/CompletionCard'
import { OrigamiCanvas } from '../components/OrigamiCanvas'
import { PhaseBar } from '../components/PhaseBar'
import { PrintableManual } from '../components/PrintableManual'
import {
  AlertIcon, ArrowLeftIcon, ArrowRightIcon, Cube3DIcon, DownloadIcon, QuestionCircleIcon,
  MicIcon, MountainFoldIcon, PauseIcon, PlayIcon, PrinterIcon, ReplayIcon, ResetViewIcon,
  TurtleIcon, ValleyFoldIcon, VolumeIcon,
} from '../components/Icons'
import { computeStateAtStep, exportToFOLD, interpolateFoldStep } from '../geometry/engine'
import type { Tutorial } from '../geometry/types'
import { useSpeech } from '../hooks/useSpeech'
import { fetchGuidance, type GuidanceRequest } from '../utils/api'
import { getTutorialProgress, saveTutorialProgress, type TutorialProgress } from '../utils/storage'

const secondaryButton = 'disney-btn-glass px-3 text-base sm:text-lg [&>svg]:shrink-0'
const primaryButton = 'disney-btn-primary px-3 text-base sm:text-lg [&>svg]:shrink-0'
const outlinedButton = 'disney-btn-glass px-3 text-base sm:text-lg [&>svg]:shrink-0'
const stepTag = 'inline-flex items-center gap-1.5 rounded-full bg-[#FFFBF7] px-2.5 py-1 text-xs'

function newRecord(tutorialId: string): TutorialProgress {
  const now = new Date().toISOString()
  return {
    tutorialId, currentStep: 0, completed: false, completedAt: null,
    startedAt: now, updatedAt: now, elapsedSeconds: 0, helpCount: 0, replayCount: 0,
  }
}

export interface WorkbenchPageProps {
  tutorial: Tutorial
  onHome: () => void
  onBackToPrepare?: () => void
  initialStep?: number
  onStepChange?: (stepIndex: number) => void
  paperColorMode?: 'bicolor' | 'monochrome'
}

type HelpTopic = Exclude<GuidanceRequest['feedbackType'], 'wrong_fold'>

function foldingWords(text: string) {
  return text
    .replaceAll('谷折', '往前折')
    .replaceAll('山折', '往后折')
    .replaceAll('从标记点所在的一侧起折', '从有圆点的那一边开始折')
    .replaceAll('纵向中线', '从上到下的中间线')
    .replaceAll('目标位置', '圆点标的位置')
    .replaceAll('最上层', '最上面一层')
    .replaceAll('最下层', '最下面一层')
}

const voiceHelp = '语音小帮手：双手拿纸不方便点屏幕时，打开麦克风直接说“下一步”、“重播”、“慢一点”或“没看懂”，就能控制哦！'

export function WorkbenchPage(props: WorkbenchPageProps) {
  const { tutorial, onHome, onBackToPrepare, paperColorMode } = props
  if (tutorial.actions.length > 0) return <StepWorkbench {...props} />
  return (
    <main className="min-h-screen disney-page-bg px-5 py-8 text-[#3E3354]">
      <div className="mx-auto max-w-5xl space-y-4">
        <button className={secondaryButton} onClick={onBackToPrepare ?? onHome}><ArrowLeftIcon />返回</button>
        <h1 className="disney-title text-2xl font-semibold">{tutorial.title}</h1>
        {tutorial.attribution && <p>{tutorial.attribution}</p>}
        <OrigamiCanvas tutorial={tutorial} stepIndex={0} progress={1} isCompleted
          paperColorMode={paperColorMode} className="paper-stage bg-[radial-gradient(ellipse,#f9fbff,#e6effa_75%,#eee7fb)]" />
      </div>
    </main>
  )
}

function StepWorkbench({ tutorial, onHome, onBackToPrepare, initialStep, onStepChange, paperColorMode = 'bicolor' }: WorkbenchPageProps) {
  const total = tutorial.actions.length
  const routeStep = initialStep !== undefined && Number.isInteger(initialStep) &&
    initialStep >= 0 && initialStep < total ? initialStep : undefined
  const [record, setRecord] = useState(() => {
    const saved = getTutorialProgress(tutorial.id) ?? newRecord(tutorial.id)
    return routeStep === undefined || routeStep === saved.currentStep
      ? saved
      : { ...saved, currentStep: routeStep, completed: false, completedAt: null }
  })
  const latestRecord = useRef(record)
  const clock = useRef(performance.now())
  const [progress, setProgress] = useState(0)
  const playhead = useRef(0)
  const [playing, setPlaying] = useState(!record.completed && !quietMode())
  const [slow, setSlow] = useState(false)
  const [animationRun, setAnimationRun] = useState(0)
  const [cameraReset, setCameraReset] = useState(0)
  const [reference,setReference] = useState<string | null>()
  const [wrongFold, setWrongFold] = useState(false)
  useEffect(() => {
    if (!wrongFold || reference !== undefined) return
    const timer = window.setTimeout(() => setReference(null), 10000)
    return () => window.clearTimeout(timer)
  }, [wrongFold, reference])
  const [guidance, setGuidance] = useState<{ topic: HelpTopic; tips: string[] } | null>(null)
  const [showLegend, setShowLegend] = useState(false)
  const moreMenu = useRef<HTMLDetailsElement>(null)
  const [microphoneNotice, setMicrophoneNotice] = useState<string | null>(null)
  const [waiting, setWaiting] = useState(false)
  const guidanceRequest = useRef(0)
  const [forward,setForward] = useState(true)
  const stepIndex = Math.min(record.currentStep, total - 1)
  const action = tutorial.actions[stepIndex]

  useEffect(() => {
    function persistTime() {
      const now = performance.now()
      const current = latestRecord.current
      if (!current.completed) {
        const updated = {
          ...current,
          elapsedSeconds: current.elapsedSeconds + (now - clock.current) / 1000,
          updatedAt: new Date().toISOString(),
        }
        latestRecord.current = updated
        saveTutorialProgress(updated)
      }
      clock.current = now
    }

    persistTime()
    const interval = window.setInterval(persistTime, 1000)
    window.addEventListener('pagehide', persistTime)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('pagehide', persistTime)
      persistTime()
      guidanceRequest.current++
    }
  }, [])

  useEffect(() => {
    if (!playing || record.completed) return
    let frame: number
    let previous = performance.now()
    const duration = slow ? 4200 : 1800

    function animate(now: number) {
      playhead.current = Math.min(1, playhead.current + Math.max(0, now - previous) / duration)
      previous = now
      setProgress(playhead.current)
      if (playhead.current < 1) frame = requestAnimationFrame(animate)
      else setPlaying(false)
    }

    frame = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frame)
  }, [playing, slow, animationRun, record.completed])

  const updateRecord = useCallback((changes: Partial<TutorialProgress>) => {
    const now = performance.now()
    const current = latestRecord.current
    const updated = {
      ...current,
      elapsedSeconds: current.elapsedSeconds + (current.completed ? 0 : (now - clock.current) / 1000),
      ...changes,
      updatedAt: new Date().toISOString(),
    }
    clock.current = now
    latestRecord.current = updated
    saveTutorialProgress(updated)
    setRecord(updated)
  }, [])

  const clearFeedback = useCallback(() => {
    guidanceRequest.current++
    setGuidance(null)
    setWaiting(false)
    setWrongFold(false)
    setReference(undefined)
  }, [])

  const restartAnimation = useCallback((manual=true) => {
    playhead.current = 0
    setProgress(0)
    setAnimationRun(run => run + 1)
    setPlaying(manual || !quietMode())
  }, [])

  function jump(index: number) {
    if (index < 0 || index >= total) return
    clearFeedback()
    speech.stopSpeaking()
    const previousIndex = latestRecord.current.currentStep
    setForward(index > previousIndex)
    updateRecord({ currentStep: index })
    restartAnimation(false)
    if (index !== previousIndex) onStepChange?.(index)
  }

  function next() {
    if (latestRecord.current.completed) return
    const index = Math.min(latestRecord.current.currentStep, total - 1)
    if (index < total - 1) {
      jump(index + 1)
      return
    }
    clearFeedback()
    speech.stopSpeaking()
    speech.stopListening()
    setPlaying(false)
    updateRecord({ currentStep: index, completed: true, completedAt: new Date().toISOString() })
  }

  function replay() {
    updateRecord({ replayCount: latestRecord.current.replayCount + 1 })
    restartAnimation()
  }

  async function help(topic: HelpTopic) {
    const id = ++guidanceRequest.current
    const { helpCount, replayCount } = latestRecord.current
    const currentAction = tutorial.actions[Math.min(latestRecord.current.currentStep, total - 1)]
    const positions = { confused: 0.5, troubleshoot_crease: 0.18, troubleshoot_direction: 0.55 }
    const position = positions[topic]
    setPlaying(false)
    playhead.current = position
    setProgress(position)
    speech.stopSpeaking()
    if (topic === 'confused') {
      setSlow(true)
      setWrongFold(false)
    }
    updateRecord({ helpCount: helpCount + 1 })
    setGuidance(null)
    setWaiting(true)
    const response = await fetchGuidance({ tutorialId: tutorial.id, step: currentAction.step, feedbackType: topic, replayCount }, currentAction)
    if (id !== guidanceRequest.current) return

    const normalize = (value: string) => value.replace(/[\s\p{P}]/gu, '')
    const shown = [currentAction.shortInstruction, currentAction.instruction, currentAction.cue].map(normalize)
    const detail = response.tips.find(tip => !/[+-]Z/.test(tip) && !shown.includes(normalize(tip)))
    const { frontName } = tutorial.paper
    const backName = paperColorMode === 'monochrome' ? frontName : tutorial.paper.backName
    const tips = {
      confused: [
        '照着画面，按住手里没有抬起来的那一侧。',
        '看半折画面里高亮的纸片，照着它抬起你手里的同一部分。',
        detail ?? '把纸边对齐，再用手指轻轻压出折痕。',
      ],
      troubleshoot_crease: [
        '看看虚线的两头，再在你手里的纸上找找这两个地方。',
        '按住虚线的一端，沿着虚线轻轻抬起高亮的那一侧。对齐后再压实。',
      ],
      troubleshoot_direction: [
        `这张纸的正面是${frontName}，反面是${backName}。先对照定格画面，看看抬起来的纸片露出的是哪一面。`,
        currentAction.foldType === 'valley'
          ? '记住“往前折（朝自己）”。如果折反了，先摊回去，再沿着刚才的折痕往前折。'
          : '记住“往后折（朝背面）”。如果折反了，先摊回去，再沿着刚才的折痕往后折。',
      ],
    }
    setGuidance({ topic, tips: tutorial.engineModelId ? response.tips : tips[topic] })
    setWaiting(false)
  }

  const speech = useSpeech(command => {
    if (latestRecord.current.completed) return
    switch (command) {
      case 'next': next(); break
      case 'prev': jump(Math.min(latestRecord.current.currentStep, total - 1) - 1); break
      case 'replay': replay(); break
      case 'slow':
        setSlow(true)
        if (playhead.current === 1) restartAnimation()
        else setPlaying(true)
        break
      case 'confused': void help('confused'); break
    }
  })

  const { stopSpeaking } = speech
  useEffect(() => {
    if (routeStep === undefined || routeStep === latestRecord.current.currentStep) return
    clearFeedback()
    stopSpeaking()
    updateRecord({ currentStep: routeStep, completed: false, completedAt: null })
    restartAnimation(false)
  }, [routeStep, clearFeedback, stopSpeaking, updateRecord, restartAnimation])

  function toggleMicrophone() {
    const local = ['localhost', '127.0.0.1'].includes(window.location.hostname)
    if (!window.isSecureContext && !local) {
      setMicrophoneNotice('这里暂时打不开麦克风。可以先点屏幕上的大按钮继续折。')
      return
    }
    if (!speech.asrSupported) {
      setMicrophoneNotice('这里暂时听不懂你说的话。可以先点屏幕上的大按钮，也可以请大人帮忙换个浏览器。')
      return
    }
    setMicrophoneNotice(null)
    speech.toggleListening()
  }

  const voiceError = speech.speechError && /权限|未开启语音识别/.test(speech.speechError)
    ? '请大人帮忙打开麦克风，再试一次。也可以点屏幕上的大按钮继续折。'
    : speech.speechError

  const print = () => window.print()
  const completed = record.completed
  const visibleProgress = completed ? 1 : progress
  const transition = tutorial.foldFrames?.[stepIndex + 1]?.transition
  const showFoldType = !tutorial.foldFrames || transition?.kind === 'fold'
  const foldType = transition?.foldType ?? action.foldType
  const FoldIcon = foldType === 'valley' ? ValleyFoldIcon : MountainFoldIcon

  function downloadFold() {
    if (tutorial.engineModelId) return
    const base = computeStateAtStep(tutorial, completed ? total : stepIndex)
    // Match the cubic easing used by OrigamiCanvas.
    const t = progress
    const easedProgress = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
    const state = completed ? base : interpolateFoldStep(base, action, easedProgress)
    const data = exportToFOLD(state, tutorial.title)
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `${tutorial.id}.fold`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  function closeMore() {
    const menu = moreMenu.current
    if (!menu) return
    menu.open = false
    menu.querySelector('summary')?.focus()
  }

  const stepNavigation = (
    <div className="grid grid-cols-2 gap-2">
      <button className={`${secondaryButton} !min-h-[52px]`} disabled={stepIndex === 0} onClick={() => jump(stepIndex - 1)}><ArrowLeftIcon />上一步</button>
      <button className={`${primaryButton} !min-h-[52px]`} onClick={next}>
        {stepIndex === total - 1 ? <>完成作品<ArrowRightIcon /></> : <>下一步<ArrowRightIcon /></>}
      </button>
    </div>
  )

  return (
    <>
      <main className="pf-work screen-only min-h-screen disney-page-bg text-[#3E3354] [&_:focus-visible]:outline-[#3E3354]">
        <div className="mx-auto max-w-[1440px] px-4 pb-28 sm:px-7 lg:pb-8">
          <header className="sticky top-0 z-20 -mx-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border-b border-[#ece3f7] bg-[#FFFBF7]/95 px-3 py-3 backdrop-blur-md sm:-mx-7 sm:gap-4 sm:px-7">
            <div className="flex flex-wrap items-center gap-x-2 text-xs sm:text-sm">
              <button className="min-h-11 font-semibold" onClick={onBackToPrepare ?? onHome}>← 返回</button>
              <button className="min-h-11 text-[#685c80] hover:underline" onClick={onHome}>首页</button>
            </div>
            <PhaseBar active={completed ? 'done' : 'fold'} />
            <details ref={moreMenu} className="relative justify-self-end" onToggle={event => {
              if (!event.currentTarget.open) setShowLegend(false)
            }} onKeyDown={event => {
              if (event.key === 'Escape' && event.currentTarget.open) {
                event.currentTarget.open = false
                event.currentTarget.querySelector('summary')?.focus()
              }
            }}>
              <summary className={`${secondaryButton} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>
                更多 <span aria-hidden="true">▾</span>
              </summary>
              <div className="bygga-card absolute right-0 top-full mt-2 grid max-h-[75dvh] w-64 max-w-[85vw] gap-2 overflow-y-auto p-3">
                <button className={`${secondaryButton} !justify-start`} disabled={completed} aria-pressed={speech.isListening}
                  onClick={() => { toggleMicrophone(); closeMore() }}><MicIcon />语音控步 · {speech.isListening ? '关闭麦克风' : '打开麦克风'}</button>
                <button className={`${secondaryButton} !justify-start`} onClick={() => { setCameraReset(value => value + 1); closeMore() }}><ResetViewIcon />摆正纸张</button>
                <button className={`${secondaryButton} !justify-start`} onClick={() => { closeMore(); print() }}><PrinterIcon />打印说明书</button>
                {!tutorial.engineModelId && <button className={`${secondaryButton} !justify-start`} onClick={() => { downloadFold(); closeMore() }}><DownloadIcon />保存模型文件（家长/老师）</button>}
                <button className={`${secondaryButton} !justify-start`} aria-expanded={showLegend} aria-controls="paper-legend"
                  onClick={() => setShowLegend(value => !value)}><QuestionCircleIcon />正反纸色说明</button>
                <div id="paper-legend" hidden={!showLegend}>
                  <ul aria-label="折纸图例" className="grid gap-2 rounded-xl bg-[#FFFBF7] px-3 py-2 text-sm">
                    <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2.5 w-3 shrink-0 rounded-full border border-[#ece3f7]" style={{ backgroundColor: tutorial.paper.frontColor }} />正面：{tutorial.paper.frontName}</li>
                    <li className="flex items-center gap-1.5"><span aria-hidden="true" className="h-2.5 w-3 shrink-0 rounded-full border border-[#ece3f7]" style={{ backgroundColor: paperColorMode === 'monochrome' ? tutorial.paper.frontColor : tutorial.paper.backColor }} />反面：{paperColorMode === 'monochrome' ? tutorial.paper.frontName : tutorial.paper.backName}</li>
                    <li>高亮纸面＝要折的纸</li>
                    <li>虚线＝折痕</li>
                    <li>圆点＝折到这里</li>
                  </ul>
                </div>
              </div>
            </details>
          </header>

          <div className="work-heading"><h1>{tutorial.title}</h1><span>{completed?'完成作品':'跟着动画折'}</span></div>
          <div className="mt-4 grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(360px,1fr)]">
            <section data-complete={completed} className="canvas-panel bygga-card relative overflow-hidden" aria-label="折纸动画">
              <div className="relative">
                <OrigamiCanvas tutorial={tutorial} stepIndex={stepIndex} progress={visibleProgress}
                  onStandardFrame={wrongFold && reference === undefined && visibleProgress === 1 ? canvas => setReference(snapshot(canvas)) : undefined}
                  isCompleted={completed} resetCameraSignal={cameraReset} displayMode="step" paperColorMode={paperColorMode} className="paper-stage bg-[radial-gradient(ellipse,#f9fbff,#e6effa_75%,#eee7fb)]" />
                <button type="button" className="absolute bottom-3 right-3 disney-btn-glass px-3 text-sm font-semibold hover:bg-[#FFFBF7]"
                  onClick={() => setCameraReset(value => value + 1)}>摆正</button>
              </div>
              <div aria-live="polite" className="pointer-events-none absolute inset-x-3 top-3 z-10 flex justify-center">
                {!completed && (speech.isListening || microphoneNotice || voiceError) && (
                  <div className="bygga-card max-w-md space-y-1 px-4 py-2 text-sm leading-relaxed text-[#3E3354]">
                    {(microphoneNotice || voiceError) && <p>{microphoneNotice || voiceError}</p>}
                    {speech.isListening && <>
                      <p className="flex items-center gap-2 font-bold"><span className="h-2 w-2 rounded-full bg-gradient-to-r from-blue-400 to-violet-400 motion-safe:animate-pulse" />我在听你说</p>
                      <p>{voiceHelp}</p>
                      {speech.lastTranscript && <p>刚刚听到：“{speech.lastTranscript}”</p>}
                    </>}
                  </div>
                )}
              </div>
              {!completed && <label className="step-track"><span>拖动看细节</span>
                <input aria-label="当前步骤动画进度" type="range" min="0" max="100" value={Math.round(progress*100)}
                  onChange={e=>{setPlaying(false);playhead.current=Number(e.target.value)/100;setProgress(playhead.current)}}/>
              </label>}
              {!completed && <div className="relative mx-auto grid max-w-lg grid-cols-[1fr_1.2fr_1fr] gap-2 px-3 pb-4 pt-2">
                <button className={`${secondaryButton} !px-1 sm:!px-3`} onClick={replay}><ReplayIcon />重播</button>
                <button className={`${secondaryButton} !min-h-[52px] !px-1 !text-base sm:!px-3`} onClick={() => {
                  if (playhead.current === 1) restartAnimation()
                  else setPlaying(value => !value)
                }}>{playing ? <><PauseIcon />暂停</> : <><PlayIcon />播放</>}</button>
                <button className={`${secondaryButton} !px-1 sm:!px-3 ${slow ? '!border-[#3E3354]' : ''}`} aria-pressed={slow}
                  onClick={() => setSlow(value => !value)}><TurtleIcon />慢动作</button>
              </div>}
            </section>

            <section className="instruction-panel bygga-card p-5 sm:p-6" aria-label="跟着一步步折">
              {completed ? <CompletionCard title={tutorial.title} progress={record} onHome={onHome} onPrint={print} onExport={tutorial.engineModelId ? undefined : downloadFold} onRestart={() => {
                clearFeedback()
                updateRecord(newRecord(tutorial.id))
                if (stepIndex !== 0) onStepChange?.(0)
                setSlow(false)
                restartAnimation()
              }} /> : (
                <div className="space-y-5">
                  <input type="range" aria-label="跳到第几步" min={1} max={total} value={stepIndex + 1} className="w-full h-8 accent-[var(--brand)]" onChange={event => jump(event.currentTarget.valueAsNumber - 1)} />
                  <div role="progressbar" aria-label="折到第几步了" aria-valuemin={0} aria-valuemax={total} aria-valuenow={stepIndex + 1}
                    className="sr-only">
                    <div className="h-full rounded-full bg-gradient-to-r from-blue-400 to-violet-400 motion-safe:transition-[width]" style={{ width: `${100 * (stepIndex + 1) / total}%` }} />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                      <span>第 {stepIndex + 1} / {total} 步</span>
                      {!tutorial.engineModelId && showFoldType && <span className={stepTag}>
                        <FoldIcon width={16} height={16} />{foldType === 'valley' ? '往前折' : '往后折'}
                      </span>}
                      {Boolean(action.angleDeg && action.angleDeg < 180) && <span className={stepTag}><Cube3DIcon width={14} height={14} />立起来折</span>}
                      {action.layerScope && action.layerScope !== 'all' && <span className={stepTag}>{{
                        top: '只折最上面一层',
                        bottom: '只折最下面一层',
                        topHalf: '折上面这一整边',
                        bottomHalf: '折下面这一整边',
                      }[action.layerScope]}</span>}
                    </div>
                    <div className="mb-2 mt-3 flex flex-wrap items-center gap-2">
                      <h2 key={stepIndex} data-forward={forward} aria-live="polite" className="min-w-0 flex-1 text-3xl disney-title">{foldingWords(action.shortInstruction)}</h2>
                      <button className={`${outlinedButton} shrink-0`} disabled={!speech.ttsSupported} aria-pressed={speech.isSpeaking}
                        onClick={() => speech.isSpeaking ? speech.stopSpeaking() : speech.speak(foldingWords(action.instruction))}>
                        <VolumeIcon />{speech.isSpeaking ? '停止' : '听一听'}
                      </button>
                    </div>
                    <p className="leading-relaxed text-[#685c80]">{foldingWords(action.instruction)}</p>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button className={secondaryButton} onClick={() => void help('confused')}><QuestionCircleIcon width={17} height={17} />没看懂</button>
                    <button className={secondaryButton} aria-expanded={wrongFold} aria-controls="fold-checks"
                      onClick={() => {
                        if (!wrongFold) {
                          setPlaying(false)
                          playhead.current = 1
                          setProgress(1)
                          setCameraReset(v=>v+1)
                          setReference(undefined)
                        } else speech.stopSpeaking()
                        setWrongFold(value=>!value)
                      }}><AlertIcon width={17} height={17} />折错了</button>
                  </div>
                  <div id="fold-checks" aria-hidden={!wrongFold} className={`grid motion-safe:transition-[grid-template-rows,opacity] ${wrongFold ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                    <div className={`flex min-h-0 flex-wrap gap-2 overflow-hidden ${wrongFold ? 'visible rounded-xl bg-[#FFFBF7] p-3' : 'invisible'}`}>
                      {wrongFold && <PhotoTeacher key={stepIndex} context={{
                        tutorialTitle: tutorial.title, stepNumber: stepIndex + 1, totalSteps: total,
                        shortInstruction: action.shortInstruction, instruction: action.instruction,
                        frontName: tutorial.paper.frontName, backName: tutorial.paper.backName,
                      }} reference={reference} previous={() => jump(stepIndex - 1)}
                        speaking={speech.isSpeaking} stop={speech.stopSpeaking} speak={speech.ttsSupported ? text => speech.speak(text, 0.9) : undefined} />}
                      <button className={secondaryButton} onClick={() => void help('troubleshoot_crease')}>找不到折痕</button>
                      <button className={secondaryButton} onClick={() => void help('troubleshoot_direction')}>方向折反了</button>
                      <button className={secondaryButton} disabled={stepIndex === 0} onClick={() => jump(stepIndex - 1)}><ArrowLeftIcon width={16} height={16} />回到上一步</button>
                    </div>
                  </div>
                  <div aria-live="polite">
                    {waiting && <p>小帮手正在想办法…</p>}
                    {guidance && <div className="space-y-2 rounded-2xl bg-[#FFFBF7] p-4">
                      <h3 className="font-bold">{guidance.topic === 'confused' ? '这一步怎么折' : '折错了怎么办'}</h3>
                      <ol className="list-decimal space-y-1 pl-5">{guidance.tips.map(tip => <li key={tip}>{foldingWords(tip).replace(/^\s*\d+[.、)）]\s*/, '')}</li>)}</ol>
                      {guidance.topic === 'confused' && <div className="flex flex-wrap gap-2">
                        <button className={secondaryButton} onClick={() => { setSlow(true); replay() }}>慢慢再看一遍</button>
                        <button className={secondaryButton} disabled={!speech.ttsSupported} onClick={() => {
                          if (speech.isSpeaking) speech.stopSpeaking()
                          else speech.speak(guidance.tips.join(' '), 0.9)
                        }}>{speech.isSpeaking ? '先别读了' : '读给我听'}</button>
                      </div>}
                    </div>}
                  </div>
                  <nav aria-label="切换折纸步骤" className="hidden lg:block">
                    {stepNavigation}
                  </nav>
                </div>
              )}
            </section>
          </div>

          {tutorial.attribution && <p className="work-source">{tutorial.attribution}</p>}
          {!completed && <nav aria-label="切换折纸步骤"
            className="mobile-bottom-bar fixed inset-x-0 bottom-0 z-10 border-t border-[#ece3f7] bg-[#FFFBF7]/95 px-4 backdrop-blur-md pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
            {stepNavigation}
          </nav>}
        </div>
      </main>
      <PrintableManual tutorial={tutorial} />
    </>
  )
}

function snapshot(source: HTMLCanvasElement) {
  try {

    if (!source?.width || !source.height) return null
    // Composite transparent WebGL pixels on white before JPEG encoding.
    const canvas = document.createElement('canvas')
    canvas.width = source.width
    canvas.height = source.height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(source, 0, 0)
    const url = canvas.toDataURL('image/jpeg', 0.85)
    return url.startsWith('data:image/') ? url : null
  } catch {
    return null
  }
}

function PhotoTeacher({ context, reference, speak, speaking, stop, previous }: {
  context: FoldCheckContext
  reference?: string | null
  speaking: boolean
  stop: () => void
  speak?: (text: string) => void
  previous: () => void
}) {
  const request = useRef<AbortController>()
  useEffect(()=>()=>request.current?.abort(),[])
  const [photo, setPhoto] = useState<File>()
  const [preview, setPreview] = useState('')
  const [config, setConfig] = useState(loadVlmConfig)
  const [result, setResult] = useState<FoldDiagnosisResult>()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    if (!photo) return
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  function select(file?: File) {
    if (!file || pending) return
    stop()
    setResult(undefined)
    setError('')
    try {
      validateFoldPhoto(file)
      setPhoto(file)
    } catch (e) {
      setPhoto(undefined)
      setError(e instanceof Error ? e.message : '请换一张照片。')
    }
  }

  async function check() {
    if (!photo || !config || pending || !reference) return
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setError('')
    setResult(undefined)
    try {
      const reply = await diagnoseFoldPhoto(photo, reference, context, config, controller.signal)
      if (!controller.signal.aborted) setResult(reply)
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : "暂时联系不上老师，请再试一次。")
    } finally {
      if (request.current === controller) setPending(false)
    }
  }

  return <section className="photo-teacher w-full min-w-0 space-y-3"
    onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); select(e.dataTransfer.files[0]) }}>
    <h3 className="disney-title text-lg font-bold">拍一拍，让 AI 老师帮你看看</h3>
    <p className="text-sm">只拍纸，避开人脸和姓名。请大人确认后再发送。</p>
    <label className="disney-btn-glass w-full cursor-pointer focus-within:ring">
      拍照 / 选照片
      <input type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" capture="environment"
        disabled={pending} onChange={e => { select(e.target.files?.[0]); e.target.value = '' }} />
    </label>
    <label className="block cursor-pointer text-center text-sm underline focus-within:ring [@media(pointer:fine)]:hidden">
      从相册选择
      <input className="sr-only" type="file" accept="image/png,image/jpeg,image/webp" disabled={pending}
        onChange={e => { select(e.target.files?.[0]); e.target.value = '' }} />
    </label>
    <div className="paper-pair">
      <figure>{reference ? <img src={reference} alt="当前步骤标准示范"/> : <p role="status">{reference === null ? '无法截图，请重新打开「折错了」。' : '正在准备示范…'}</p>}<figcaption>第 {context.stepNumber} 步示范</figcaption></figure>
      <figure>{photo && preview ? <img src={preview} alt="我的折纸照片" onError={()=>{setPhoto(undefined);setError('图片打不开，请重新拍一张。')}}/> : <p>等你拍照</p>}<figcaption>我的折纸</figcaption></figure>
    </div>
    {photo && !pending && <button className="underline" onClick={()=>{stop();setPhoto(undefined);setResult(undefined);setError('')}}>移除照片</button>}

    {!pending && <AiTeacherConfigCard compact onChange={setConfig} />}
    {photo && config && <p className="text-sm break-all">确认发送两张图和本步说明给 {new URL(config.baseUrl).host}？</p>}
    {photo && <button className="disney-btn-magic w-full" disabled={pending || !config || !reference} onClick={check}>
      {pending ? '老师正在仔细看…' : '发送给 AI 老师'}
    </button>}
    {pending && <button className="underline" onClick={()=>{request.current?.abort();setPending(false)}}>停止等待</button>}
    {error && <p role="alert">{error}</p>}
    {result && <div aria-live="polite" className="space-y-3 break-words rounded-2xl bg-white/90 p-3">
      {result.looksRight && <p className="rounded-xl bg-emerald-100 p-2 font-bold text-emerald-800">✨ 折得很棒，继续下一步吧！</p>}
      <p className="font-bold">{result.encouragement}</p>
      <p>{result.diagnosis}</p>
      <ol className="list-decimal space-y-1 pl-5">{result.fixSteps.map((step, i) => <li key={i}>{step}</li>)}</ol>
      <button className={primaryButton} disabled={!speak}
        onClick={() => speaking ? stop() : speak?.([result.encouragement, result.diagnosis, ...result.fixSteps].join(' '))}>{!speak?'此设备不支持朗读':speaking?'停止朗读':'听 AI 老师说'}</button>
      {result.suggestPreviousStep && context.stepNumber > 1 &&
        <button className={secondaryButton} onClick={previous}>← 回到上一步</button>}
    </div>}
  </section>
}
