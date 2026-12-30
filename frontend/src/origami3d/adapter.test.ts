import { existsSync } from 'node:fs'
import { Vector3 } from 'three'
import { MODELS } from './models/index.js'
import { expect, it } from 'vitest'
import { getOrigami3DStory, origami3DTutorials } from './adapter'
import source from './source.test.json'
import { order, translations } from './steps.json'

const classics = new Set([
  'paper-plane', 'glider-jet', 'butterfly', 'puppy', 'kitty',
  'fox', 'tulip', 'flower-cup', 'gift-box', 'crown',
])

it('作品库包含三十套不同的立体模型', () => {
  for (const id of classics) {
    const tutorial = origami3DTutorials.find(t => t.engineModelId === id)
    expect(tutorial?.difficulty).toBe('入门')
    expect(tutorial?.actions.length).toBeGreaterThanOrEqual(5)
    expect(tutorial?.actions.length).toBeLessThanOrEqual(15)
  }
  expect(MODELS).toHaveLength(30)
  expect(origami3DTutorials).toHaveLength(30)
  expect(new Set(origami3DTutorials.map(t => t.engineModelId)).size).toBe(30)
})

it.each(origami3DTutorials)('$title 的中文步骤与模型一致，动画坐标均为有限数', t => {
  const id = t.engineModelId as keyof typeof order
  const story = getOrigami3DStory(id)
  expect(getOrigami3DStory(id)).toBe(story)
  expect(existsSync(new URL('../../public/' + t.thumbUrl, import.meta.url))).toBe(true)
  expect(story.n).toBeGreaterThan(0)
  expect(t.actions).toHaveLength(story.n)
  t.actions.forEach((a,i) => {
    expect(story.steps[i].text).toBe(source[order[id][i]])
    const [title, instruction] = translations[order[id][i]]
    expect(a.shortInstruction).toBe(title)
    expect(a.instruction).toBe(instruction + '。')
    const [part, step] = story.where[i]
    for (const progress of [0, 0.5, 1]) {
      const vertices = story.parts[part].sample(step, progress)
      expect(vertices.length).toBeGreaterThanOrEqual(9)
      const points = Array.from({ length: vertices.length / 3 }, (_, j) =>
        new Vector3().fromArray(vertices, 3 * j))
      // Pick a long baseline and the largest triangle on that baseline.
      const offsets = points.map(v => v.clone().sub(points[0]))
      const longest = (a: Vector3, b: Vector3) => a.lengthSq() > b.lengthSq() ? a : b
      const axis = offsets.reduce(longest)
      const normal = offsets.map(v => v.clone().cross(axis)).reduce(longest)
      expect(normal.length()).toBeGreaterThan(1e-4)
      if (classics.has(id)) {
        expect(story.parts[part].gap(step, progress)).toBeLessThan(1e-4)
        if (i === story.n - 1 && progress === 1) {
          normal.normalize()
          expect(Math.max(...offsets.map(v => Math.abs(v.dot(normal))))).toBeGreaterThan(.05)
        }
      }
      expect(vertices.every(Number.isFinite), id + ' 第' + (i + 1) + '步').toBe(true)
    }
    for (const text of [a.shortInstruction,a.instruction,a.hint,a.cue]) {
      expect(text).toMatch(/\p{Script=Han}/u)
      expect(text).not.toMatch(/[a-z]/i)
    }
  })
})
