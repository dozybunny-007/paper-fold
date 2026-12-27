import { useEffect, useRef, useState } from 'react'
import { AlertIcon, ArrowLeftIcon, CheckIcon, UploadIcon } from '../components/Icons'
import { createReviewStep, DiagramReviewEditor } from '../components/DiagramReviewEditor'
import { DiagramUploadError, fetchVlmStatus, uploadDiagram, type DiagramImportResponse, type Tutorial, type VlmStatusResponse } from '../utils/api'

const formats = 'image/png,image/jpeg,image/webp'
const sizeLabel = (bytes: number) => bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`

const friendlyMessages: Record<string, string> = {
  '仅支持 PNG、JPEG 或 WebP 图片。': '请大人帮忙选一张 PNG、JPEG 或 WebP 图片。',
  '图片大小不能超过 10 MB。': '这张图太大了，请大人帮忙选一张小一点的图（最多 10 MB）。',
  '图片文件为空。': '这张图是空的，换一张试试吧。',
  '文件头与声明的图片格式不匹配。': '这张图读不出来，换一张试试吧。',
  '图解校验失败，请检查图片后再试。': '这张图有点小问题，换一张试试吧。',
  '图片格式标记和大小已通过校验。': '图片的格式和大小都合适。',
  '当前尚未配置多模态视觉大模型密钥，未运行图片识别，也未生成折纸步骤。': '现在还不能把图片变成折纸步骤哦。',
  'V0.1 尚未配置多模态视觉大模型密钥，未运行图片识别，也未生成折纸步骤。': '现在还不能把图片变成折纸步骤哦。',
  '可先使用内置教程练习折纸。': '可以先回首页挑一个作品，跟着动画折起来！',
}

const demoDraft: Tutorial = {
  id: 'review-demo',
  title: '示例作品 · 对折纸片',
  subtitle: '沿中线把纸对折',
  category: '器物',
  difficulty: '入门',
  estimatedMinutes: 1,
  paper: {
    shape: 'square', size: 2,
    frontColor: '#BFD9EE', frontName: '雾蓝', backColor: '#F6E6B5', backName: '奶油黄',
  },
  actions: [createReviewStep(1, 'demo-fold')],
  finishMarks: [],
}

export function ImportPage({ onHome, onPlay, onPublishTutorial, customTutorials, onDeleteCustomTutorial }: {
  customTutorials: Tutorial[]
  onDeleteCustomTutorial: (id: string) => void
  onHome: () => void
  onPlay: (tutorial: Tutorial) => void
  onPublishTutorial: (tutorial: Tutorial) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const request = useRef(0)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [dragging, setDragging] = useState(false)
  const [pending, setPending] = useState(false)
  const [model, setModel] = useState<Tutorial | null>(null)
  const [isFold, setIsFold] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState<VlmStatusResponse | null | undefined>(undefined)
  const [review, setReview] = useState<{ draft: Tutorial; response?: DiagramImportResponse } | null>(null)
  const [result, setResult] = useState<DiagramImportResponse | null>(null)

  useEffect(() => {
    let active = true
    void fetchVlmStatus().then(status => { if (active) setStatus(status) })
    return () => { active = false }
  }, [])

  function openReview(draft: Tutorial, response?: DiagramImportResponse) {
    setReview({ draft: { ...draft, id: `custom-${crypto.randomUUID()}` }, response })
    window.scrollTo(0, 0)
  }

  useEffect(() => {
    if (!file) return
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  async function select(next?: File) {
    if (!next) return
    const id = ++request.current
    setPending(false)
    setPreview('')
    setResult(null)
    setModel(null)
    const fold = /\.(fold|json)$/i.test(next.name)
    setIsFold(fold)
    if (fold) {
      setFile(null)
      setError('')
      setPending(true)
      try {
        const [raw, { parseFoldFileToTutorial }] = await Promise.all([
          next.text(), import('../geometry/foldLoader'),
        ])
        if (id !== request.current) return
        const parsed = parseFoldFileToTutorial(JSON.parse(raw), next.name)
        if (id === request.current) setModel(parsed)
      } catch (error) {
        if (id === request.current) setError(error instanceof Error && !(error instanceof SyntaxError)
          ? error.message : '无法读取 FOLD 文件，请检查 JSON 格式。')
      } finally {
        if (id === request.current) setPending(false)
      }
      return
    }
    const supported = formats.split(',').includes(next.type)
    setError(supported ? '' : '请选择 .fold、.json、PNG、JPEG 或 WebP 文件。')
    setFile(supported ? next : null)
  }

  async function submit() {
    if (!file || pending) return
    const id = ++request.current
    setPending(true)
    setError('')
    setResult(null)
    try {
      const response = await uploadDiagram(file)
      if (id !== request.current) return
      setResult(response)
      if (response.mode === 'vlm_draft' && response.draftTutorial) {
        openReview(response.draftTutorial, response)
      }
    } catch (error) {
      if (id !== request.current) return
      if (status === null) {
        setError('暂时无法连接识图服务。可直接点击「手动创建 / 体验成人校验台」，或拖入 .fold 文件播放。')
        return
      }
      const message = error instanceof Error && (error instanceof DiagramUploadError || /\p{Script=Han}/u.test(error.message))
        ? friendlyMessages[error.message] ?? error.message : undefined
      setError(message ?? '暂时没能检查这张图，等一会儿再试吧。')
    } finally {
      if (id === request.current) setPending(false)
    }
  }

  return (
    <main className="screen-only min-h-screen bg-[#F6F6F2] text-[#181818] [&_:focus-visible]:outline-[#181818]">
      <div className={`mx-auto space-y-6 px-5 py-8 sm:py-12 ${review ? 'max-w-7xl' : 'max-w-3xl'}`}>
        <button className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold hover:brightness-95 disabled:opacity-40 [&>svg]:shrink-0 border-[#E6E6E0] bg-white text-[#181818]" onClick={onHome}><ArrowLeftIcon />回首页</button>
        <h1 className="text-4xl font-bold sm:text-5xl">{review ? '成人校验台' : '导入折纸文件'}</h1>
        <p className="text-sm text-[#565650]" role="status">{status === undefined ? '正在检查视觉模型状态…'
          : status === null ? '在线体验模式 · 可直接拖入 .fold 文件播放或体验成人校验台（本地运行 ./start.sh 可连接视觉大模型识图）'
            : status.configured ? `视觉模型已就绪 · ${status.model}`
              : '尚未配置视觉模型密钥（可在 backend/.env 配置智谱 glm-4v-flash）'}</p>
        {review ? <DiagramReviewEditor key={review.draft.id} initialDraft={review.draft}
          sourceImageUrl={preview} stepConfidences={review.response?.stepConfidences}
          modelLabel={review.response ? (review.response.model || review.response.provider || 'AI') + ' 草案' : '示例草案'}
          warnings={review.response || !preview ? review.response?.warnings : ['示例步骤与上传的图片无关。']}
          onCancel={() => setReview(null)} onPublish={onPublishTutorial} /> :
        <section className="bygga-card space-y-4 p-5 sm:p-7">
          <p className="flex items-start gap-2 rounded-2xl bg-[#F6F6F2] p-4 text-sm leading-relaxed text-[#181818]">
            <AlertIcon className="shrink-0" />图片上传后会先检查格式。视觉模型可用时，可生成草案供大人核对。
          </p>
          <input ref={input} type="file" accept={`${formats},.fold,.json`} className="hidden" onChange={event => {
            void select(event.currentTarget.files?.[0])
            event.currentTarget.value = ''
          }} />
          <button type="button" onClick={() => input.current?.click()}
            onDragOver={event => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={event => { event.preventDefault(); setDragging(false); void select(event.dataTransfer.files[0]) }}
            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold hover:brightness-95 disabled:opacity-40 [&>svg]:shrink-0 min-h-48 w-full flex-col border-dashed border-[#DCDCD5] !p-6 hover:border-[#6E6E68] ${dragging ? 'bg-[#E6E6E0]' : 'bg-[#F6F6F2]'}`}>
            <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-white text-[#181818]"><UploadIcon /></span>
            <span className="block font-bold">拖入 .fold 文件或图片，也可以点击选择</span>
            <span className="mt-1 block text-sm">支持 .fold 和 .json 模型，以及不超过 10 MB 的 PNG、JPEG 或 WebP 图片</span>
          </button>
          {file && <figure className="space-y-2">
            {preview && <img src={preview} alt="你选的折纸图" className="mx-auto max-h-80 max-w-full rounded-xl object-contain" />}
            <figcaption className="break-all text-sm">{file.name} · {sizeLabel(file.size)}</figcaption>
          </figure>}
          {!isFold && <button className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-semibold hover:brightness-95 disabled:opacity-40 [&>svg]:shrink-0 border-[#181818] bg-[#181818] text-white" disabled={!file || pending} onClick={() => void submit()}>
            <UploadIcon />{pending ? '正在检查…' : '检查这张图'}
          </button>}
          <div aria-live="polite">
            {isFold && pending && <p>正在读取 FOLD 文件…</p>}
            {model?.foldFrames && <div className="space-y-2 rounded-xl bg-[#F6F6F2] p-4">
              <h2 className="font-bold">{model.title}</h2>
              <p>{model.foldFrames.length} 帧 · {model.foldFrames.at(-1)?.faces.length} 个面（末帧）</p>
              {model.attribution && <p>{model.attribution}</p>}
              <button className="min-h-11 rounded-lg bg-black px-4 py-2 font-semibold text-white"
                onClick={() => onPlay(model)}>立即 3D 播放 →</button>
            </div>}
            {error && <p className="text-[#181818]">{error}</p>}
            {result && <div className="space-y-2 rounded-xl bg-[#F6F6F2] p-4">
              <h2 className="flex items-center gap-2 font-bold">{result.accepted ? <CheckIcon /> : <AlertIcon />}{result.accepted ? '这张图没问题！' : '这张图有点小问题'}</h2>
              <p>{friendlyMessages[result.message] ?? result.message}</p>
              <p>{result.contentType} · {sizeLabel(result.sizeBytes)}
                {result.width && result.height ? ` · ${result.width} × ${result.height} 像素` : ''}</p>
              <p>{friendlyMessages[result.notice] ?? result.notice}</p>
              {!!result.nextSteps?.length && <ul className="list-disc pl-5">
                {result.nextSteps.map(step => <li key={step}>{friendlyMessages[step] ?? step}</li>)}
              </ul>}
              {result.mode === 'vlm_draft' && result.draftTutorial &&
                <button type="button" className="min-h-11 rounded-lg bg-black px-4 py-2 font-semibold text-white"
                  onClick={() => openReview(result.draftTutorial!, result)}>打开成人校验台 →</button>}
            </div>}
          </div>
          <button type="button" disabled={pending} onClick={() => openReview(demoDraft)}
            className="min-h-11 w-full rounded-lg border border-[#E6E6E0] text-sm font-semibold hover:bg-[#F6F6F2] disabled:opacity-40">
            手动创建 / 体验成人校验台
          </button>
        </section>}
        {!review && customTutorials.length > 0 && <section className="bygga-card space-y-3 p-5 sm:p-7">
          <h2 className="text-xl font-bold">已发布的作品</h2>
          {customTutorials.map(item => <div key={item.id} className="flex flex-wrap items-center gap-3 border-t border-[#E6E6E0] pt-3">
            <p className="min-w-32 flex-1 break-all">{item.title} · {item.actions.length} 步</p>
            <button className="min-h-11 rounded-lg bg-black px-4 text-sm font-semibold text-white"
              onClick={() => onPlay(item)}>去折这个</button>
            <button className="min-h-11 px-2 text-sm text-red-800" onClick={() => {
              if (window.confirm(`确定删除《${item.title}》吗？删除后无法恢复。`)) onDeleteCustomTutorial(item.id)
            }}>删除</button>
          </div>)}
        </section>}
      </div>
    </main>
  )
}
