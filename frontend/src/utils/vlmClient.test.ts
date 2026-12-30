import { afterEach, expect, it, vi } from 'vitest'
import { clearVlmConfig, loadVlmConfig, parseFoldDiagnosis, diagnoseFoldPhoto, saveVlmConfig, testVlmConnection as connect, VLM_PRESETS } from './vlmClient'

const config = { providerId: 'zhipu', baseUrl: VLM_PRESETS[3].baseUrl, model: 'glm-4v-flash', apiKey: 'example' }
afterEach(() => { vi.unstubAllGlobals() })

it('stores only local config and tolerates corrupt JSON', () => {
  const store = new Map()
  vi.stubGlobal('localStorage', { getItem: store.get.bind(store), setItem: store.set.bind(store), removeItem: store.delete.bind(store) })
  store.set('paperfold.vlmConfig.v1', '{')
  expect(loadVlmConfig()).toBeNull()
  saveVlmConfig(config)
  expect(loadVlmConfig()).toEqual(config)
  clearVlmConfig()
  expect(store.size).toBe(0)
})
it('offers four providers and a custom endpoint', () => {
  expect(VLM_PRESETS.map(p => p.id)).toEqual(['dashscope','siliconflow','openrouter','zhipu','custom'])
  expect(VLM_PRESETS.filter(p => !p.corsReady).map(p => p.id)).toEqual(['zhipu'])
})
const context = {
  tutorialTitle: '纸飞机', stepNumber: 2, totalSteps: 7, shortInstruction: '对折',
  instruction: '左右对折', frontName: '粉', backName: '白',
}
const reply = { looksRight: false, encouragement: '加油', diagnosis: '角歪了', fixSteps: ['对齐'], suggestPreviousStep: true }
const json = JSON.stringify(reply)
it.each([json, '```json\n'+json+'\n```', '老师说'+json+'结束'])('reads diagnosis %s', content => {
  expect(parseFoldDiagnosis(content, 'm')).toEqual({ ...reply, model: 'm' })
})
it('keeps plain Chinese guidance and tolerates unexpected fields', () => {
  expect(parseFoldDiagnosis('角歪了。请对齐。', 'm')).toMatchObject({ diagnosis: '角歪了。', fixSteps: ['请对齐。'] })
  expect(parseFoldDiagnosis('{"looksRight":"false","fixSteps":[null]}', 'm')).toMatchObject({ looksRight: false, fixSteps: [] })
})
it.each([['text/plain',1,'PNG'],['image/png',0,'为空'],['image/jpeg',10485761,'10 MB']] as const)(
  'validates %s with %i bytes', async (type, size, hint) => {
    await expect(diagnoseFoldPhoto({ type, size } as File, null, context, config)).rejects.toThrow(hint)
  })
it.each([[401,'密钥'],[403,'密钥'],[402,'余额'],[429,'限流'],[504,'超时']] as const)('explains HTTP %i', async (status, hint) => {
  vi.stubGlobal('fetch', async () => new Response('',{status}))
  expect((await connect(config)).message).toContain(hint)
})
it('explains browser restrictions for Zhipu', async () => {
  vi.stubGlobal('fetch', async () => { throw new TypeError('Failed to fetch') })
  expect((await connect(config)).message).toContain('跨域')
})
it('uses the desktop proxy and limits test tokens', async () => {
  vi.stubGlobal('location',{hostname:'127.0.0.1'})
  const fetcher = vi.fn().mockResolvedValueOnce(Response.json({available:true}))
    .mockResolvedValueOnce(Response.json({choices:[{message:{content:'OK'}}]}))
  vi.stubGlobal('fetch',fetcher)
  expect((await connect(config)).ok).toBe(true)
  expect(fetcher.mock.calls[1][0]).toBe('/api/vlm/proxy')
  expect(JSON.parse(fetcher.mock.calls[1][1].body).max_tokens).toBe(16)
})

it.each([true, false])('compresses a large photo and sends reference first when available (%s)', async withReference => {
  const close = vi.fn()
  vi.stubGlobal('createImageBitmap', async () => ({ width: 2000, height: 3000, close }))
  const canvas = {
    width: 0, height: 0,
    getContext: () => ({ drawImage: vi.fn(), fillRect: vi.fn() }),
    toDataURL: vi.fn(() => 'data:image/jpeg;base64,photo'),
  }
  vi.stubGlobal('document', { createElement: () => canvas })
  const fetcher = vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: json } }] }))
  vi.stubGlobal('fetch', fetcher)
  const reference = withReference ? 'data:image/jpeg;base64,ref' : null
  const photo = { type: 'image/jpeg', size: 200 } as File
  expect(await diagnoseFoldPhoto(photo, reference, context, config)).toEqual({ ...reply, model: config.model })
  expect([canvas.width, canvas.height]).toEqual([853, 1280])
  expect(canvas.toDataURL).toHaveBeenCalledWith('image/jpeg', 0.84)
  expect(close).toHaveBeenCalledOnce()
  const { messages } = JSON.parse(fetcher.mock.calls[0][1].body)
  expect(messages[1].content).toEqual([
    { type: 'text', text: JSON.stringify(context) },
    ...(reference ? [{ type: 'image_url', image_url: { url: reference } }] : []),
    { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,photo' } },
  ])
})

it('does not upload an unreadable photo', async () => {
  const send = vi.fn()
  vi.stubGlobal('fetch', send)
  vi.stubGlobal('createImageBitmap', async () => { throw new Error('bad data') })
  const photo = { type: 'image/jpeg', size: 100 } as File
  await expect(diagnoseFoldPhoto(photo, null, context, config)).rejects.toThrow('照片无法打开')
  expect(send).not.toHaveBeenCalled()
})

it('does not process or upload a cancelled step', async () => {
  const send = vi.fn()
  vi.stubGlobal('fetch', send)
  const request = new AbortController()
  request.abort()
  const photo = { type: 'image/jpeg', size: 100 } as File
  await expect(diagnoseFoldPhoto(photo, null, context, config, request.signal)).rejects.toMatchObject({name:'AbortError'})
  expect(send).not.toHaveBeenCalled()
})
