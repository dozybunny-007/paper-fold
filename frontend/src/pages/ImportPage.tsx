import { VLM_PRESETS, loadVlmConfig, saveVlmConfig, clearVlmConfig, testVlmConnection, recognizeDiagramWithClientVlm, hasDesktopProxy, type VlmClientConfig } from '../utils/vlmClient'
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
  const [client, setClient] = useState(loadVlmConfig)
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
      if (!client && !status?.configured) {
        setError('请点击上方「连接视觉大模型」填写密钥，或选择「手动创建 / 体验成人校验台」、拖入 .fold 文件。')
        return
      }
      const response = client ? await recognizeDiagramWithClientVlm(file, client) : await uploadDiagram(file)
      if (id !== request.current) return
      setResult(response)
      if (response.mode === 'vlm_draft' && response.draftTutorial) {
        openReview(response.draftTutorial, response)
      }
    } catch (error) {
      if (id !== request.current) return
      if (!client && status === null) {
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
    <main className="screen-only min-h-screen bg-[#FAFAF8] text-[#161B22] [&_:focus-visible]:outline-[#161B22]">
      <header className="border-b border-[#E5E9EE]">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 py-3 sm:px-8">
          <button className="bygga-btn-ghost justify-self-start !px-0" onClick={onHome}><ArrowLeftIcon />回首页</button>
          <img src="./logo.png" alt="纸间 · PaperFold" className="gallery-logo" />
        </div>
      </header>
      <div className={`mx-auto space-y-6 px-5 py-6 sm:py-8 ${review ? 'max-w-7xl' : 'max-w-3xl'}`}>
        <h1 className="home-editorial text-3xl font-bold sm:text-4xl">{review ? '成人校验台' : 'AI 识图 · 导入折纸'}</h1>
        {!review && <Connection saved={client} onChange={setClient} backend={status} />}
        {review ? <DiagramReviewEditor key={review.draft.id} initialDraft={review.draft}
          sourceImageUrl={preview} stepConfidences={review.response?.stepConfidences}
          modelLabel={review.response ? (review.response.model || review.response.provider || 'AI') + ' 草案' : '示例草案'}
          warnings={review.response || !preview ? review.response?.warnings : ['示例步骤与上传的图片无关。']}
          onCancel={() => setReview(null)} onPublish={onPublishTutorial} /> :
        <section className="bygga-card space-y-4 p-5 sm:p-7">
          <p className="flex items-start gap-2 rounded-2xl bg-[#FAFAF8] p-4 text-sm leading-relaxed text-[#161B22]">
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
            className={`flex min-h-48 w-full flex-col items-center justify-center rounded-xl border border-dashed border-[#A2BACD] p-6 text-sm transition hover:bg-[#DCEBF4] disabled:opacity-40 ${dragging ? 'bg-[#DCEBF4]' : 'bg-[#EAF2F8]/60'}`}>
            <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-white text-[#161B22]"><UploadIcon /></span>
            <span className="block font-bold">拖入 .fold 文件或图片，也可以点击选择</span>
            <span className="mt-1 block text-sm">支持 .fold 和 .json 模型，以及不超过 10 MB 的 PNG、JPEG 或 WebP 图片</span>
          </button>
          {file && <figure className="space-y-2">
            {preview && <img src={preview} alt="你选的折纸图" className="mx-auto max-h-80 max-w-full rounded-xl object-contain" />}
            <figcaption className="break-all text-sm">{file.name} · {sizeLabel(file.size)}</figcaption>
          </figure>}
          {!isFold && <button className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold hover:brightness-95 disabled:opacity-40 [&>svg]:shrink-0 border-[#161B22] bg-[#161B22] text-white" disabled={!file || pending} onClick={() => void submit()}>
            <UploadIcon />{pending ? '正在处理…' : client || status?.configured ? '开始 AI 识图并生成步骤' : '检查这张图'}
          </button>}
          <div aria-live="polite">
            {isFold && pending && <p>正在读取 FOLD 文件…</p>}
            {model?.foldFrames && <div className="space-y-2 rounded-xl bg-[#FAFAF8] p-4">
              <h2 className="font-bold">{model.title}</h2>
              <p>{model.foldFrames.length} 帧 · {model.foldFrames.at(-1)?.faces.length} 个面（末帧）</p>
              {model.attribution && <p>{model.attribution}</p>}
              <button className="min-h-11 rounded-xl bg-[#161B22] px-4 py-2 font-semibold text-white"
                onClick={() => onPlay(model)}>立即 3D 播放 →</button>
            </div>}
            {error && <p className="text-[#161B22]">{error}</p>}
            {result && <div className="space-y-2 rounded-xl bg-[#FAFAF8] p-4">
              <h2 className="flex items-center gap-2 font-bold">{result.accepted ? <CheckIcon /> : <AlertIcon />}{result.accepted ? '这张图没问题！' : '这张图有点小问题'}</h2>
              <p>{friendlyMessages[result.message] ?? result.message}</p>
              <p>{result.contentType} · {sizeLabel(result.sizeBytes)}
                {result.width && result.height ? ` · ${result.width} × ${result.height} 像素` : ''}</p>
              <p>{friendlyMessages[result.notice] ?? result.notice}</p>
              {!!result.nextSteps?.length && <ul className="list-disc pl-5">
                {result.nextSteps.map(step => <li key={step}>{friendlyMessages[step] ?? step}</li>)}
              </ul>}
              {result.mode === 'vlm_draft' && result.draftTutorial &&
                <button type="button" className="min-h-11 rounded-xl bg-[#161B22] px-4 py-2 font-semibold text-white"
                  onClick={() => openReview(result.draftTutorial!, result)}>打开成人校验台 →</button>}
            </div>}
          </div>
          <button type="button" disabled={pending} onClick={() => openReview(demoDraft)}
            className="min-h-11 w-full rounded-xl border border-[#E5E9EE] text-sm font-semibold hover:bg-[#FAFAF8] disabled:opacity-40">
            手动创建 / 体验成人校验台
          </button>
        </section>}
        {!review && customTutorials.length > 0 && <section className="bygga-card space-y-3 p-5 sm:p-7">
          <h2 className="text-xl font-bold">已发布的作品</h2>
          {customTutorials.map(item => <div key={item.id} className="flex flex-wrap items-center gap-3 border-t border-[#E5E9EE] pt-3">
            <p className="min-w-32 flex-1 break-all">{item.title} · {item.actions.length} 步</p>
            <button className="min-h-11 rounded-xl bg-[#161B22] px-4 text-sm font-semibold text-white"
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

function presetConfig(p = VLM_PRESETS[0]) {
  return { providerId: p.id, baseUrl: p.baseUrl, model: p.model, apiKey: '' }
}

function Connection({ saved, onChange, backend }: {
  saved: VlmClientConfig | null
  onChange: (value: VlmClientConfig | null) => void
  backend?: VlmStatusResponse | null
}) {
  const [expanded, setOpen] = useState<boolean>()
  const open = expanded ?? (saved === null && !backend?.configured)
  const [visible, setVisible] = useState(false)
  const [desktop, setDesktop] = useState<boolean>()
  const [form, setForm] = useState(saved ?? presetConfig())
  const [message, setMessage] = useState('')
  const [testing, setTesting] = useState(false)
  useEffect(() => { void hasDesktopProxy().then(setDesktop) }, [])
  const preset = VLM_PRESETS.find(p => p.id === form.providerId)
  const primary = 'rounded-xl bg-[#161B22] px-4 py-3 font-semibold text-white'
  function edit(next: VlmClientConfig) {
    setMessage('')
    setForm(next)
  }
  function persist(clear: boolean) {
    try {
      const next = clear ? null : saveVlmConfig(form)
      if (clear) clearVlmConfig()
      setOpen(undefined)
      onChange(next)
      setForm(next ?? presetConfig())
      setVisible(false)
      setMessage(clear ? '已清除本机密钥。' : '配置已保存。')
    } catch (e) {
      setMessage(e instanceof Error && !(e instanceof DOMException) ? e.message : '无法访问本地存储，请检查浏览器权限。')
    }
  }
  return <section className="bygga-card space-y-4 p-5 text-sm sm:p-7">
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-48 flex-1 break-all">
        <h2 className="mb-1 text-lg font-bold">视觉大模型连接</h2>
        <p role="status" className="text-[#586370]">
          {(saved || backend?.configured) && <span aria-hidden="true" className="mr-2 inline-block size-2 rounded-full bg-[#2F9E77] motion-safe:animate-pulse" />}
          {saved ? '已连接 · '+saved.model+'（本机密钥）'
          : backend?.configured ? '已连接 · '+backend.model+'（本地后端）'
          : backend === undefined ? '正在检查视觉模型状态…'
          : '尚未连接视觉大模型 · 点击配置 API Key 即可拍照/传图自动生成 3D 步骤'}</p>
      </div>
      <button className={primary} aria-expanded={open} onClick={() => { setVisible(false); setOpen(!open) }}>
        {open ? '收起配置' : saved ? '修改配置' : backend?.configured ? '自定义密钥' : '连接视觉大模型'}
      </button>
    </div>
    {open && <fieldset disabled={testing} className="min-w-0 space-y-4 border-t pt-4 [&_button]:rounded-xl [&_button]:border [&_button]:px-3 [&_button]:py-2">
      <div className="flex flex-wrap gap-2">{VLM_PRESETS.map(p =>
        <button key={p.id} title={p.name} aria-pressed={preset === p} className="!rounded-full border-[#E5E9EE] transition hover:bg-[#EAF2F8] aria-pressed:border-[#161B22] aria-pressed:bg-[#EAF2F8] aria-pressed:font-semibold"
          onClick={() => { setVisible(false); edit(presetConfig(p)) }}>{p.name.split(/[（ ]/)[0]}</button>)}</div>
      {preset?.docsUrl && <a className="underline" href={preset.docsUrl} target="_blank" rel="noreferrer">前往服务商获取 API Key ↗</a>}
      {desktop === false && preset?.corsReady === false && <p>智谱网页直连可能受跨域限制，建议使用桌面端或本地后端。</p>}
      {(['baseUrl','model','apiKey'] as const).map((field,i) => <div key={field} className="flex items-end gap-2">
        <label className="min-w-0 flex-1">{['接口地址 (Base URL)','模型名称 (Model)','API Key'][i]}
          <input className="mt-1 block w-full rounded-xl border border-[#D8DFE6] bg-[#FAFAF8] px-3.5 py-2.5 text-sm transition focus:border-[#161B22] focus:bg-white focus:!outline-none" autoComplete="off" spellCheck={false}
            type={field === 'apiKey' && !visible ? 'password' : 'text'} value={form[field]}
            onChange={e => edit({...form, ...(field === 'baseUrl' ? {apiKey:'',providerId:'custom'} : {}), [field]:e.target.value})} />
        </label>
        {field === 'apiKey' && <button onClick={() => setVisible(!visible)}>{visible ? '隐藏' : '显示'}</button>}
      </div>)}
      <p className="text-[#586370]">密钥仅保存在你当前设备的本地存储中，不会上传到 PaperFold 服务器。识图时图片和密钥会发送至所填接口，请确认地址可信。</p>
      <div className="flex flex-wrap gap-2">
        <button onClick={async () => {
          setTesting(true)
          setMessage('正在测试连接…')
          setMessage((await testVlmConnection(form)).message)
          setTesting(false)
        }}>测试连接</button>
        <button className={primary} onClick={() => persist(false)}>保存配置</button>
        {saved && <button onClick={() => persist(true)}>清除密钥</button>}
      </div>
      <p role="status">{message}</p>
    </fieldset>}
  </section>
}
