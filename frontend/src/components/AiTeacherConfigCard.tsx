import { VLM_PRESETS, loadVlmConfig, saveVlmConfig, clearVlmConfig, testVlmConnection, hasDesktopProxy, type VlmClientConfig } from '../utils/vlmClient'
import { useEffect, useState } from 'react'

function presetConfig(p = VLM_PRESETS[0]) {
  return { providerId: p.id, baseUrl: p.baseUrl, model: p.model, apiKey: '' }
}

export function AiTeacherConfigCard({ compact = false, onChange }: {
  compact?: boolean
  onChange?: (value: VlmClientConfig | null) => void
}) {
  const [saved, setSaved] = useState(loadVlmConfig)
  const [expanded, setOpen] = useState<boolean>()
  const open = expanded ?? (saved === null)
  const [visible, setVisible] = useState(false)
  const [desktop, setDesktop] = useState<boolean>()
  const [form, setForm] = useState(saved ?? presetConfig())
  const [message, setMessage] = useState('')
  const [testing, setTesting] = useState(false)
  useEffect(() => { void hasDesktopProxy().then(setDesktop) }, [])
  const preset = VLM_PRESETS.find(p => p.id === form.providerId)
  const primary = 'disney-btn-magic'
  function edit(next: VlmClientConfig) {
    setMessage('')
    setForm(next)
  }
  function persist(clear: boolean) {
    try {
      const next = clear ? null : saveVlmConfig(form)
      if (clear) clearVlmConfig()
      setOpen(undefined)
      setSaved(next)
      onChange?.(next)
      setForm(next ?? presetConfig())
      setVisible(false)
      setMessage(clear ? '已清除本机密钥。' : '配置已保存。')
    } catch (e) {
      setMessage(e instanceof Error && !(e instanceof DOMException) ? e.message : '无法访问本地存储，请检查浏览器权限。')
    }
  }
  return <section className={compact ? "bygga-card min-w-0 space-y-2 p-3 text-sm" : "bygga-card space-y-4 p-5 text-sm sm:p-7"}>
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-48 flex-1 break-all">
        <h2 className="mb-1 text-lg font-bold">视觉大模型连接</h2>
        <p role="status" className="text-[#685c80]">
          {saved && <span aria-hidden="true" className="mr-2 inline-block size-2 rounded-full bg-[#2F9E77] motion-safe:animate-pulse" />}
          {saved ? '已配置 · '+saved.model+'（本机密钥）'
          : '请家长帮忙设置 API Key，就可以拍照问老师了。'}</p>
      </div>
      <button className={primary} aria-expanded={open} onClick={() => { setVisible(false); setOpen(!open) }}>
        {open ? '收起配置' : saved ? '修改配置' : '连接视觉大模型'}
      </button>
    </div>
    {open && <fieldset disabled={testing} className="min-w-0 space-y-4 border-t pt-4 [&_button]:rounded-full [&_button]:border [&_button]:px-3 [&_button]:py-2">
      <div className="flex flex-wrap gap-2">{VLM_PRESETS.map(p =>
        <button key={p.id} title={p.name} aria-pressed={preset === p} className="bg-violet-50 text-violet-900 !rounded-full border-[#ece3f7] transition hover:bg-[#ede8ff] aria-pressed:border-[#3E3354] aria-pressed:bg-[#ede8ff] aria-pressed:font-semibold"
          onClick={() => { setVisible(false); edit(presetConfig(p)) }}>{p.name.split(/[（ ]/)[0]}</button>)}</div>
      {preset?.docsUrl && <a className="underline" href={preset.docsUrl} target="_blank" rel="noreferrer">前往服务商获取 API Key ↗</a>}
      {desktop === false && preset?.corsReady === false && <p>智谱网页直连可能受跨域限制，建议使用桌面端。</p>}
      {(['baseUrl','model','apiKey'] as const).map((field,i) => <div key={field} className="flex items-end gap-2">
        <label className="min-w-0 flex-1">{['接口地址 (Base URL)','模型名称 (Model)','API Key'][i]}
          <input className="mt-1 block w-full rounded-xl border border-[#dfd4f4] bg-[#FFFBF7] px-3.5 py-2.5 text-sm transition focus:border-[#3E3354] focus:bg-white focus:!outline-none" autoComplete="off" spellCheck={false}
            type={field === 'apiKey' && !visible ? 'password' : 'text'} value={form[field]}
            onChange={e => edit({...form, ...(field === 'baseUrl' ? {apiKey:'',providerId:'custom'} : {}), [field]:e.target.value})} />
        </label>
        {field === 'apiKey' && <button onClick={() => setVisible(!visible)}>{visible ? '隐藏' : '显示'}</button>}
      </div>)}
      <p className="text-[#685c80]">密钥仅保存在你当前设备的本地存储中，不会上传到 PaperFold 服务器。查错时照片、示范图、步骤说明和密钥会发送至所填接口，请确认地址可信。</p>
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
