import type { DiagramImportResponse, FoldAction } from './api'
import type { Point2D } from '../geometry/types'
export interface VlmClientConfig {
  providerId: string
  baseUrl: string
  model: string
  apiKey: string
}
export const VLM_PRESETS = [
  {
    id: 'dashscope',
    name: '阿里云百炼（网页/桌面直连推荐）',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-vl-plus',
    corsReady: true,
    docsUrl: 'https://bailian.console.aliyun.com/',
  },
  {
    id: 'siliconflow',
    name: '硅基流动（网页/桌面直连）',
    baseUrl: 'https://api.siliconflow.cn/v1',
    model: 'Qwen/Qwen2.5-VL-72B-Instruct',
    corsReady: true,
    docsUrl: 'https://cloud.siliconflow.cn/',
  },
  {
    id: 'openrouter',
    name: 'OpenRouter（网页/桌面直连）',
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'google/gemini-2.0-flash-exp:free',
    corsReady: true,
    docsUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'zhipu',
    name: '智谱清言（桌面端 / 本地后端推荐）',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    model: 'glm-4v-flash',
    corsReady: false,
    docsUrl: 'https://open.bigmodel.cn/',
  },
  { id: 'custom', name: '自定义 OpenAI 兼容接口', baseUrl: '', model: '', corsReady: true },
]
const key = 'paperfold.vlmConfig.v1'
function validated(c: VlmClientConfig) {
  const { providerId, baseUrl, model, apiKey } = c
  if (![providerId, baseUrl, model, apiKey].every((v) => typeof v === 'string' && v.trim()))
    throw Error('请填写接口地址、模型名称和 API Key。')
  try {
    const url = new URL(baseUrl.trim())
    if (
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !(
        url.protocol === 'https:' ||
        (url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))
      )
    )
      throw Error()
    return { providerId, baseUrl: url.href.replace(/\/+$/, ''), model: model.trim(), apiKey: apiKey.trim() }
  } catch {
    throw Error('请输入有效的 HTTPS 接口地址或本机 HTTP 地址。')
  }
}
export function loadVlmConfig() {
  try {
    return validated(JSON.parse(localStorage.getItem(key) || 'null'))
  } catch {
    return null
  }
}
export function saveVlmConfig(c: VlmClientConfig) {
  const config = validated(c)
  localStorage.setItem(key, JSON.stringify(config))
  return config
}
export function clearVlmConfig() {
  localStorage.removeItem(key)
}
const SYSTEM_PROMPT = `
你是 PaperFold 折纸图解识别助手。按图解顺序提取 1 至 8 步，
只输出一个 JSON 对象，顶层包含 title、subtitle、difficulty（入门、进阶或挑战）、
estimatedMinutes（正整数）、paper（含 shape）和 actions。
坐标为归一化的 [x, y]，每轴范围 [-1, 1]，+X 向右，+Y 向下。
square 的四角为 (±1, ±1)，diamond 的四角为 (0, ±1) 和 (±1, 0)。
每步包含 foldType（valley 或 mountain）、crease（含 start 和 end 两个不同的点）、
movingPoint（当前纸张移动侧上的点，避开折痕）、shortInstruction、instruction、hint
和 confidence（0 到 1 的数值）。文字使用中文。targetPoint 由服务端计算。
仅提取图中可辨认的折叠动作。无法辨认时返回空 actions。
`.trim()
function label(value: unknown, fallback: string) {
  return (typeof value === 'string' && value.trim()) || fallback
}
export function parseVlmDraftContent(content: string, model: string): DiagramImportResponse {
  let data
  try {
    data = JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1))
  } catch {
    throw Error('模型未返回有效的 JSON 草案。')
  }
  if (!Array.isArray(data?.actions) || !data.actions.length || data.actions.length > 8)
    throw Error('请使用包含 1 至 8 步清晰折痕的图解。')
  const stepConfidences: number[] = []
  const actions = data.actions.map((a: any, i: number): FoldAction => {
    const step = i + 1
    function point(v: unknown): Point2D {
      if (!Array.isArray(v) || v.length !== 2 || !v.every((n) => Number.isFinite(n) && Math.abs(n) <= 1))
        throw Error('第 ' + step + ' 步坐标无效，应在 [-1, 1] 内。')
      return [v[0], v[1]]
    }
    const start = point(a?.crease?.start),
      end = point(a?.crease?.end),
      movingPoint = point(a?.movingPoint)
    const [x, y] = movingPoint,
      dx = end[0] - start[0],
      dy = end[1] - start[1]
    const norm = dx * dx + dy * dy
    if (norm < 1e-12) throw Error('第 ' + step + ' 步折痕端点重合。')
    // Subtract twice the displacement along the crease normal (-dy, dx).
    const k = (2 * (dx * (y - start[1]) - dy * (x - start[0]))) / norm
    if (Math.abs(k) * Math.sqrt(norm) < 1e-8) throw Error('第 ' + step + ' 步移动点位于折痕上。')
    stepConfidences.push(Number.isFinite(a.confidence) ? Math.max(0, Math.min(1, a.confidence)) : 0)
    const shortInstruction = label(a.shortInstruction, '沿折痕折叠')
    return {
      step,
      id: 'fold-' + step,
      foldType: a.foldType === 'mountain' ? 'mountain' : 'valley',
      crease: { start, end },
      movingPoint,
      targetPoint: [x + k * dy, y - k * dx],
      shortInstruction,
      instruction: label(a.instruction, shortInstruction),
      hint: label(a.hint, '对齐后压平折痕'),
      cue: label(a.cue, shortInstruction),
    }
  })
  return {
    accepted: true,
    mode: 'vlm_draft',
    provider: 'OpenAI 兼容接口',
    model,
    stepConfidences,
    warnings: ['请大人对照原图逐步核对折痕和方向。'],
    filename: '',
    contentType: '',
    sizeBytes: 0,
    width: null,
    height: null,
    message: '已生成折纸草案。',
    notice: '需成人校验。',
    nextSteps: ['核对步骤后发布'],
    draftTutorial: {
      id: 'vlm-draft',
      title: label(data.title, '折纸作品'),
      subtitle: label(data.subtitle, '图解识别草案'),
      difficulty: ['进阶', '挑战'].includes(data.difficulty) ? data.difficulty : '入门',
      estimatedMinutes:
        Number.isSafeInteger(data.estimatedMinutes) && data.estimatedMinutes > 0
          ? data.estimatedMinutes
          : actions.length,
      paper: {
        shape: data.paper?.shape === 'diamond' ? 'diamond' : 'square',
        size: 1,
        frontColor: '#F8BBD0',
        backColor: '#C8E6C9',
        frontName: '马卡龙粉',
        backName: '马卡龙绿',
      },
      actions,
      finishMarks: [],
    },
  }
}
export async function hasDesktopProxy() {
  try {
    if (location.hostname !== '127.0.0.1') return false
    const r = await fetch('/api/vlm/proxy-status', {
      signal: AbortSignal.timeout(1500),
      cache: 'no-store',
      redirect: 'error',
    })
    return r.ok && (await r.json()).available === true
  } catch {
    return false
  }
}
const timeout = '视觉模型识别超时（45 秒），请稍后重试或换一张更清晰的图解。'
async function chat(config: VlmClientConfig, messages: unknown[], test = false) {
  const { baseUrl, apiKey, model, providerId } = validated(config)
  const proxy = await hasDesktopProxy()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 45000)
  const body = { model, messages, ...(test ? { max_tokens: 16 } : {}) }
  try {
    const r = await fetch(proxy ? '/api/vlm/proxy' : baseUrl + '/chat/completions', {
      method: 'POST',
      redirect: 'error',
      credentials: 'omit',
      headers: {
        'Content-Type': 'application/json',
        ...(!proxy ? { Authorization: 'Bearer ' + apiKey } : {}),
      },
      body: JSON.stringify(proxy ? { ...body, baseUrl, apiKey } : body),
      signal: controller.signal,
    })
    const raw = await r.text()
    if (!r.ok || /"error"\s*:/.test(raw.slice(0, 30))) {
      if (
        r.status === 402 ||
        /余额不足|额度不足|insufficient[_ ](?:quota|balance|credits)|billing|quota exceeded/i.test(raw)
      )
        throw Error('当前大模型账户余额不足或额度已用完，请充值或更换其他服务商。')
      if ([401, 403].includes(r.status)) throw Error('API Key 无效或权限不足，请检查密钥是否填写正确。')
      if (r.status === 429) throw Error('请求过于频繁或触发限流，请稍后再试。')
      if (r.status === 504) throw Error(timeout)
      throw Error('模型请求失败（HTTP ' + r.status + '），请检查接口地址、模型名称及网络。')
    }
    let content
    try {
      content = JSON.parse(raw)?.choices?.[0]?.message?.content
    } catch {}
    if (typeof content !== 'string' || !content.trim())
      throw Error('未收到有效回复，请检查模型是否兼容 Chat Completions。')
    return content
  } catch (e) {
    if (controller.signal.aborted) throw Error(timeout)
    if (e instanceof TypeError)
      throw Error(
        !proxy && (providerId === 'zhipu' || new URL(baseUrl).hostname === 'open.bigmodel.cn')
          ? '当前服务商未开放网页直连（浏览器跨域限制）。请切换到「阿里云百炼 / 硅基流动 / OpenRouter」，或使用 PaperFold 桌面客户端即可直连。'
          : '无法连接模型，请检查网络、接口地址或浏览器跨域限制。',
      )
    throw e
  } finally {
    clearTimeout(timer)
  }
}
export async function testVlmConnection(config: VlmClientConfig) {
  try {
    await chat(config, [{ role: 'user', content: '请回复 OK' }], true)
    return { ok: true, message: '连接成功，可以上传折纸图解开始 AI 识图！' }
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : '连接失败' }
  }
}
async function dimensions(file: File) {
  try {
    const bitmap = await createImageBitmap(file)
    const { width, height } = bitmap
    bitmap.close()
    return { width, height }
  } catch {
    return { width: null, height: null }
  }
}
export async function recognizeDiagramWithClientVlm(file: File, config: VlmClientConfig) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw Error('仅支持 PNG、JPEG 或 WebP 图片。')
  if (!file.size) throw Error('图片文件为空。')
  if (file.size > 10 * 1024 * 1024) throw Error('图片大小不能超过 10 MB。')
  const [url, size] = await Promise.all([
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = reader.onabort = () => reject(Error('图片读取失败。'))
      reader.readAsDataURL(file)
    }),
    dimensions(file),
  ])
  const content = await chat(config, [
    { role: 'system', content: SYSTEM_PROMPT },
    {
      role: 'user',
      content: [
        { type: 'text', text: '请识别折纸步骤。' },
        { type: 'image_url', image_url: { url } },
      ],
    },
  ])
  return {
    ...parseVlmDraftContent(content, config.model),
    ...size,
    provider: config.providerId,
    filename: file.name,
    contentType: file.type,
    sizeBytes: file.size,
  }
}
