import { expect, it } from 'vitest'
import { getOrigami3DStory, origami3DTutorials } from './adapter'
import source from './source.test.json'
import { order, translations } from './steps.json'

it('作品库包含二十套不同的立体模型', () => {
  expect(origami3DTutorials).toHaveLength(20)
  expect(new Set(origami3DTutorials.map(t => t.engineModelId)).size).toBe(20)
})

it.each(origami3DTutorials)('$title 的中文步骤与上游一致，动画坐标均为有限数', t => {
  const id = t.engineModelId as keyof typeof order
  const story = getOrigami3DStory(id)
  expect(getOrigami3DStory(id)).toBe(story)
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
      expect(vertices.length).toBeGreaterThan(0)
      expect(vertices.every(Number.isFinite), id + ' 第' + (i + 1) + '步').toBe(true)
    }
    for (const text of [a.shortInstruction,a.instruction,a.hint,a.cue]) {
      expect(text).toMatch(/\p{Script=Han}/u)
      expect(text).not.toMatch(/[a-z]/i)
    }
  })
})
