import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Tutorial } from '../geometry/types'
import {
  clearAllProgress, deleteCustomTutorial, getAllTutorialProgress, getCustomTutorials,
  getTutorialProgress, resetTutorialProgress, saveCustomTutorial, saveTutorialProgress,
} from './storage'

beforeEach(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    get length() { return data.size },
    key: (index: number) => [...data.keys()][index] ?? null,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => { data.set(key, value) },
    removeItem: key => { data.delete(key) },
    clear: () => data.clear(),
  } satisfies Storage)
})

afterEach(() => { vi.unstubAllGlobals() })

const progress = {
  tutorialId: 'a', currentStep: 1, completed: false, completedAt: null,
  startedAt: '2026-01-01', updatedAt: '2026-01-02', elapsedSeconds: 10, helpCount: 0, replayCount: 1,
}
const tutorial: Tutorial = {
  id: 'a', title: '纸片', subtitle: '对折', difficulty: '入门', estimatedMinutes: 1,
  paper: { shape: 'square', size: 2, frontColor: '#FFFFFF', backColor: '#CCCCCC', frontName: '白', backName: '灰' },
  actions: [], finishMarks: [],
}

it('保存并读取各作品进度', () => {
  const b = { ...progress, tutorialId: 'b' }
  saveTutorialProgress(progress)
  saveTutorialProgress(b)
  expect(getTutorialProgress('a')).toEqual(progress)
  expect(getAllTutorialProgress()).toEqual({ a: progress, b })
})

it('仅重置指定作品', () => {
  saveTutorialProgress(progress)
  saveTutorialProgress({ ...progress, tutorialId: 'b' })
  resetTutorialProgress('b')
  expect(getTutorialProgress('b')).toBeNull()
  expect(getAllTutorialProgress()).toEqual({ a: progress })
})

it('清空所有进度时保留自定义作品', () => {
  saveTutorialProgress(progress)
  saveTutorialProgress({ ...progress, tutorialId: 'b' })
  saveCustomTutorial(tutorial)
  clearAllProgress()
  expect(getAllTutorialProgress()).toEqual({})
  expect(getCustomTutorials()).toEqual([tutorial])
})

it('忽略损坏的 JSON，保留正常进度', () => {
  localStorage.setItem('paperfold:v1:progress:b', '{')
  localStorage.setItem('paperfold:v1:custom-tutorials', '[')
  saveTutorialProgress(progress)
  expect(getTutorialProgress('b')).toBeNull()
  expect(getAllTutorialProgress()).toEqual({ a: progress })
  expect(getCustomTutorials()).toEqual([])
})

it('同 ID 更新作品且不重复添加', () => {
  saveCustomTutorial(tutorial)
  const updated = { ...tutorial, title: '纸船' }
  saveCustomTutorial(updated)
  expect(getCustomTutorials()).toEqual([updated])
})

it('仅删除指定作品', () => {
  saveCustomTutorial(tutorial)
  saveCustomTutorial({ ...tutorial, id: 'b' })
  deleteCustomTutorial('b')
  expect(getCustomTutorials()).toEqual([tutorial])
})
