import { afterEach, expect, it, vi } from 'vitest'
import { clearVlmConfig, loadVlmConfig, parseVlmDraftContent, saveVlmConfig, testVlmConnection as connect, VLM_PRESETS } from './vlmClient'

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
const draft = (movingPoint = [1,0], end = [1,1]) => JSON.stringify({actions:[{
  crease:{start:[-1,-1],end},movingPoint,targetPoint:[1,1]
}]})
it('extracts fenced JSON and reflects across a diagonal ignoring supplied target', () => {
  const result = parseVlmDraftContent('说明\n```json\n'+draft()+'\n```\n结束','model')
  expect(result.draftTutorial?.actions[0].targetPoint).toEqual([0,1])
})
it('rejects invalid coordinates and zero length creases', () => {
  expect(() => parseVlmDraftContent(draft([2,0]),'m')).toThrow(/坐标/)
  expect(() => parseVlmDraftContent(draft([1,0],[-1,-1]),'m')).toThrow(/折痕/)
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
