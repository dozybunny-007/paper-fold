import { useRef, useState } from 'react'
import { AiTeacherConfigCard } from '../components/AiTeacherConfigCard'
import { ArrowLeftIcon } from '../components/Icons'
import type { Tutorial } from '../geometry/types'

export function ImportPage({ onHome, onPlay }: {
  onHome: () => void
  onPlay: (tutorial: Tutorial) => void
}) {
  const request = useRef(0)
  const [error, setError] = useState('')
  const [model, setModel] = useState<Tutorial | null>(null)
  async function select(file?: File) {
    if (!file) return
    const id = ++request.current
    setModel(null)
    setError('')
    try {
      if (!/\.(fold|json)$/i.test(file.name)) throw Error('请选择 .fold 或 .json 文件。')
      const [raw, { parseFoldFileToTutorial }] = await Promise.all([file.text(), import('../geometry/foldLoader')])
      if (request.current === id) setModel(parseFoldFileToTutorial(JSON.parse(raw), file.name))
    } catch (e) {
      if (request.current === id) setError(e instanceof Error && !(e instanceof SyntaxError)
        ? e.message : '无法读取 FOLD 文件，请检查 JSON 格式。')
    }
  }

  return (
    <main className="screen-only disney-page-bg min-h-screen">
      <header className="border-b border-[#ece3f7]">
        <div className="mx-auto grid max-w-7xl grid-cols-[1fr_auto_1fr] items-center px-4 py-3 sm:px-8">
          <button className="disney-btn-glass justify-self-start px-2 text-sm" onClick={onHome}><ArrowLeftIcon />回首页</button>
          <img src="./logo.png" alt="纸间 · PaperFold" className="gallery-logo disney-logo-halo" />
        </div>
      </header>
      <div className="mx-auto max-w-3xl space-y-6 px-5 py-8">
        <h1 className="disney-title text-4xl font-bold">AI 折纸老师</h1>
        <p className="text-lg leading-relaxed">折纸卡住或折歪了？在折纸页点「折错了」，拍下你手里的纸。AI 老师会对照当前 3D 示范图帮你找原因，点「听 AI 老师说」就能听到怎么改！</p>
        <AiTeacherConfigCard />
        <details className="bygga-card space-y-4 p-5">
          <summary className="cursor-pointer font-bold">更多：导入本地 .fold 折纸文件</summary>
          <label className="block cursor-pointer rounded-2xl border-2 border-dashed border-violet-300 p-6 text-center focus-within:ring"
            onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); void select(e.dataTransfer.files[0]) }}>
            拖入或点击选择 .fold / .json 文件
            <input className="sr-only" type="file" accept=".fold,.json" onChange={e => {
              void select(e.target.files?.[0])
              e.target.value = ''
            }} />
          </label>
          {error && <p role="alert">{error}</p>}
          {model && <button className="disney-btn-magic" onClick={() => onPlay(model)}>{model.title} · 立即 3D 播放 →</button>}
        </details>
      </div>
    </main>
  )
}
