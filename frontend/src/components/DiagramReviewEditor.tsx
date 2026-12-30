import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { reflectPointAcrossLine, validateTutorial } from '../geometry/engine'
import type { FoldAction, Point2D, Tutorial } from '../geometry/types'
import { getCustomTutorials, saveCustomTutorial } from '../utils/storage'
const OrigamiCanvas = lazy(async () => {
  const { OrigamiCanvas } = await import('./OrigamiCanvas')
  return { default: OrigamiCanvas }
})

export interface DiagramReviewEditorProps {
  initialDraft: Tutorial
  sourceImageUrl?: string | null
  stepConfidences?: number[] | null
  warnings?: string[]
  modelLabel?: string | null
  onPublish: (tutorial: Tutorial) => void
  onCancel: () => void
}

const colors = [
  { name: '雾蓝', value: '#BFD9EE' },
  { name: '浅粉', value: '#F5C8D5' },
  { name: '薄荷绿', value: '#CBE6D5' },
  { name: '奶油黄', value: '#F6E6B5' },
  { name: '淡紫', value: '#DDD2EE' },
]
const categories = ['飞行器', '动物', '自然', '器物']
const difficulties = ['入门', '进阶', '挑战'] as const
const field = 'min-h-10 w-full rounded-lg border border-[#E6E6E0] bg-white px-3 py-2 text-sm'
const button = 'min-h-10 rounded-lg border border-[#E6E6E0] bg-white px-3 py-2 text-sm font-semibold hover:brightness-95 disabled:opacity-40'
const previewOptions = [['折前', 0], ['半折', 0.5], ['折后', 1]] as const

const templates: [string, Point2D, Point2D, Point2D][] = [
  ['水平对折', [-1, 0], [1, 0], [0, 1]],
  ['垂直对折', [0, -1], [0, 1], [1, 0]],
  ['对角对折', [-1, -1], [1, 1], [-0.5, 0.5]],
]

export function createReviewStep(step: number, id: string): FoldAction {
  return {
    step, id, foldType: 'valley',
    crease: { start: [-1, 0], end: [1, 0] },
    movingPoint: [0, 1], targetPoint: [0, -1],
    shortInstruction: '沿中线对折', instruction: '沿水平折痕，把纸的上半部分折向下半部分。',
    cue: '看虚线标出的折痕。', hint: '先对齐纸边，再压平折痕。',
  }
}

function CoordinateInput({ label, value, onChange }: {
  label: string; value: number; onChange: (value: number) => void
}) {
  const [text, setText] = useState(String(value))
  useEffect(() => { setText(String(value)) }, [value])
  return <input className={field} aria-label={label} type="number" min={-1} max={1} step={0.05}
    value={text} onBlur={() => setText(String(value))} onChange={event => {
      const { value, valueAsNumber } = event.currentTarget
      setText(value)
      if (Number.isFinite(valueAsNumber) && valueAsNumber >= -1 && valueAsNumber <= 1) onChange(valueAsNumber)
    }} />
}

export function DiagramReviewEditor({
  initialDraft, sourceImageUrl, stepConfidences, warnings, modelLabel, onPublish, onCancel,
}: DiagramReviewEditorProps) {
  const [draft, setDraft] = useState<Tutorial>(() => ({
    ...initialDraft, category: categories.includes(initialDraft.category ?? '') ? initialDraft.category : '器物',
    foldFrames: undefined,
  }))
  const [confidences, setConfidences] = useState(() =>
    initialDraft.actions.map((_, index) => stepConfidences?.[index]))
  const [activeStep, setActiveStep] = useState(0)
  const [previewProgress, setPreviewProgress] = useState<number>(0.5)
  const [publishError, setPublishError] = useState('')
  const action = draft.actions[activeStep]
  const results = useMemo(() => validateTutorial(draft), [draft])
  const firstInvalidStep = results.findIndex(result => !result.valid)
  const allStepsValid = results.length > 0 && firstInvalidStep === -1
  const previewBlocked = firstInvalidStep !== -1 && activeStep >= firstInvalidStep

  function updateAction(next: FoldAction) {
    setDraft(previous => ({ ...previous, actions: previous.actions.map((item, index) =>
      index === activeStep ? next : item) }))
  }

  function updatePoint(key: 'start' | 'end' | 'movingPoint', point: Point2D) {
    const crease = key === 'movingPoint' ? action.crease : { ...action.crease, [key]: point }
    const movingPoint = key === 'movingPoint' ? point : action.movingPoint
    const { start, end } = crease
    // Leave the last target in place while the crease is degenerate so validation can flag it.
    const targetPoint = start[0] === end[0] && start[1] === end[1]
      ? action.targetPoint : reflectPointAcrossLine(movingPoint, start, end)
    updateAction({ ...action, crease, movingPoint, targetPoint })
  }

  function addStep() {
    setDraft(previous => ({ ...previous, actions: [...previous.actions,
      createReviewStep(previous.actions.length + 1, crypto.randomUUID())] }))
    setConfidences(previous => [...previous, undefined])
    setActiveStep(draft.actions.length)
  }

  function deleteStep() {
    setDraft(previous => ({ ...previous, actions: previous.actions.filter((_, index) => index !== activeStep)
      .map((item, index) => ({ ...item, step: index + 1 })) }))
    setConfidences(previous => previous.filter((_, index) => index !== activeStep))
    setActiveStep(Math.max(0, Math.min(activeStep, draft.actions.length - 2)))
  }

  function publish() {
    if (!allStepsValid || !draft.title.trim()) return
    saveCustomTutorial(draft)
    if (!getCustomTutorials().some(item => item.id === draft.id && JSON.stringify(item) === JSON.stringify(draft))) {
      setPublishError('无法保存到作品库，请检查浏览器的本地存储空间或权限。')
      return
    }
    onPublish(draft)
  }

  function pointFields(label: string, key: 'start' | 'end' | 'movingPoint', point: Point2D) {
    return <fieldset className="space-y-1">
      <legend className="text-sm font-medium">{label}</legend>
      <div className="grid grid-cols-2 gap-2">
        {(['X', 'Y'] as const).map((axis, index) => <label key={axis} className="text-xs text-[#565650]">
          {axis}
          <CoordinateInput key={`${activeStep}-${action.id}-${key}-${axis}`} label={`${label} ${axis}`} value={point[index]} onChange={value =>
            updatePoint(key, index === 0 ? [value, point[1]] : [point[0], value])} />
        </label>)}
      </div>
    </fieldset>
  }

  return <div className="review-grid grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
    <section className="bygga-card min-w-0 space-y-5 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">原图与步骤微调</h2>
        <button type="button" className={button} onClick={onCancel}>返回导入</button>
      </div>
      <p className="text-sm text-[#565650]">{modelLabel || 'AI 草案'} · 请大人逐步核对</p>
      {sourceImageUrl && <img src={sourceImageUrl} alt="上传的折纸图解原图"
        className="mx-auto max-h-56 max-w-full rounded-xl object-contain" />}
      {!!warnings?.length && <ul className="list-disc space-y-1 rounded-xl bg-[#F8F0DB] py-3 pl-8 pr-3 text-sm">
        {warnings.map((warning, index) => <li key={index}>{warning}</li>)}
      </ul>}
      <label className="block space-y-1 text-sm">作品标题
        <input className={field} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} />
      </label>
      <div className="grid grid-cols-3 gap-2 text-sm">
        <label>分类<select className={field} value={draft.category}
          onChange={event => setDraft({ ...draft, category: event.target.value })}>
          {categories.map(category => <option key={category}>{category}</option>)}
        </select></label>
        <label>难度<select className={field} value={draft.difficulty}
          onChange={event => setDraft({ ...draft, difficulty: event.target.value as Tutorial['difficulty'] })}>
          {difficulties.map(difficulty => <option key={difficulty}>{difficulty}</option>)}
        </select></label>
        <label>纸张<select className={field} value={draft.paper.shape}
          onChange={event => setDraft({ ...draft, paper: { ...draft.paper, shape: event.target.value as Tutorial['paper']['shape'] } })}>
          <option value="square">正方形</option><option value="diamond">菱形</option>
        </select></label>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        {(['front', 'back'] as const).map(side => <fieldset key={side}>
          <legend className="mb-1 text-sm">{side === 'front' ? '正面颜色' : '背面颜色'}</legend>
          <div className="flex gap-2">
            {colors.map(({ name, value }) => <button key={value} type="button"
              aria-label={name} title={name} aria-pressed={draft.paper[`${side}Color`] === value}
              className="h-8 w-8 rounded-full border border-black/15 aria-pressed:ring-2 aria-pressed:ring-black aria-pressed:ring-offset-1"
              style={{ backgroundColor: value }} onClick={() => setDraft({ ...draft, paper: {
                ...draft.paper, [`${side}Color`]: value, [`${side}Name`]: name,
              } })} />)}
          </div>
        </fieldset>)}
      </div>
      <div className="space-y-2 border-t border-[#E6E6E0] pt-4">
        <div className="flex flex-wrap gap-2" aria-label="选择步骤">
          {draft.actions.map((item, index) => <button key={item.id} type="button"
            className={`${button} aria-pressed:border-black`} aria-pressed={index === activeStep}
            onClick={() => setActiveStep(index)}>
            第 {index + 1} 步 <span className={results[index]?.valid ? 'text-green-800' : 'text-red-800'}
              aria-label={results[index]?.valid ? '校验通过' : '校验未通过'}>{results[index]?.valid ? '✓' : '✕'}</span>
            {Number.isFinite(confidences[index]) && <span className="ml-1 text-[#565650]">AI {Math.round(confidences[index]! * 100)}%</span>}
          </button>)}
          <button type="button" className={button} onClick={addStep}>＋ 新增步骤</button>
        </div>
      </div>
      {action && <div key={activeStep + ':' + action.id} className="space-y-3 text-sm">
        <label className="block">简短指令<input className={field} value={action.shortInstruction}
          onChange={event => updateAction({ ...action, shortInstruction: event.target.value })} /></label>
        <label className="block">详细指令<textarea className={field} rows={2} value={action.instruction}
          onChange={event => updateAction({ ...action, instruction: event.target.value })} /></label>
        <label className="block">折向<select className={field} value={action.foldType}
          onChange={event => updateAction({ ...action, foldType: event.target.value as FoldAction['foldType'] })}>
          <option value="valley">往前折（谷折）</option><option value="mountain">往后折（山折）</option>
        </select></label>
        <div className="flex flex-wrap gap-2">
          {templates.map(([label, start, end, movingPoint]) =>
            <button type="button" key={label} className={button} onClick={() => updateAction({
              ...action, crease: { start, end }, movingPoint,
              targetPoint: reflectPointAcrossLine(movingPoint, start, end),
            })}>{label}</button>)}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {pointFields('折痕起点', 'start', action.crease.start)}
          {pointFields('折痕终点', 'end', action.crease.end)}
          {pointFields('移动点', 'movingPoint', action.movingPoint)}
        </div>
        <p className="text-[#565650]">自动计算的落点（{action.targetPoint.map(value => Number(value.toFixed(3))).join('，')}）</p>
        <button type="button" className={button} onClick={deleteStep}>删除当前步骤</button>
      </div>}
    </section>

    <section className="bygga-card min-w-0 space-y-4 p-5 sm:p-6 lg:sticky lg:top-4">
      <h2 className="text-xl font-bold">3D 预演与几何校验</h2>
      <div aria-live="polite" className={`space-y-2 rounded-xl p-3 text-sm ${allStepsValid ? 'bg-[#E6F2E9] text-green-900' : 'bg-[#FAE8E8] text-red-900'}`}>
        {allStepsValid && <p>✓ 全部 {results.length} 步通过几何校验</p>}
        {results.length ? <ul className="max-h-36 space-y-1 overflow-y-auto">
          {results.map((result, index) => <li key={index} className={result.valid ? 'text-green-900' : 'text-red-900'}>
            {result.valid ? '✓' : '✕'} 第 {index + 1} 步 · {result.valid
              ? `面积守恒，移动面 ${result.movingFaceCount}，静止面 ${result.stationaryFaceCount}`
              : result.message || '几何校验未通过'}
          </li>)}
        </ul> : <p>请至少添加一个折纸步骤。</p>}
      </div>
      {action && !previewBlocked
        ? <Suspense fallback={<p role="status" className="h-72 rounded-xl bg-[#F6F6F2] p-4">正在加载 3D 预演…</p>}>
          <OrigamiCanvas tutorial={draft} stepIndex={activeStep} progress={previewProgress} displayMode="step"
            className="w-full aspect-[4/3] overflow-hidden rounded-xl bg-[#eff4fc]" />
        </Suspense>
        : <div className="grid h-72 place-items-center rounded-xl bg-[#F6F6F2] p-4 text-center text-sm text-[#565650]">
          {previewBlocked ? `请先修正第 ${firstInvalidStep + 1} 步，恢复当前步骤的预演。` : '添加步骤后可以在这里预演。'}
        </div>}
      <div className="flex gap-2">
        {previewOptions.map(([label, progress]) => <button key={label} type="button"
          className={`${button} flex-1 aria-pressed:border-black`} aria-pressed={previewProgress === progress}
          disabled={!action || previewBlocked} onClick={() => setPreviewProgress(progress)}>{label}</button>)}
      </div>
      {publishError && <p role="alert" className="text-sm text-red-900">{publishError}</p>}
      <button type="button" disabled={!allStepsValid || !draft.title.trim()} onClick={publish}
        className="min-h-11 w-full rounded-lg bg-black px-4 py-2 font-semibold text-white disabled:opacity-40">
        确认并发布到作品库 →
      </button>
    </section>
  </div>
}
