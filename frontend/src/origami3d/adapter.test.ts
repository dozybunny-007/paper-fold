import { expect, it } from 'vitest'
import { getOrigami3DStory, origami3DTutorials } from './adapter'
import source from './source.test.json'
import { order } from './steps.json'

it('十套作品都有完整的中文动作，顺序与上游一致', () => {
  expect(origami3DTutorials).toHaveLength(10)
  for (const t of origami3DTutorials) {
    const id = t.engineModelId as keyof typeof order
    const story = getOrigami3DStory(id)
    expect(getOrigami3DStory(id)).toBe(story)
    expect(story.n).toBeGreaterThan(0)
    expect(t.actions).toHaveLength(story.n)
    t.actions.forEach((a,i) => {
      expect(story.steps[i].text).toBe(source[order[id][i]])
      for (const text of [a.shortInstruction,a.instruction,a.hint,a.cue]) {
        expect(text).toMatch(/\p{Script=Han}/u)
        expect(text).not.toMatch(/[a-z]/i)
      }
    })
  }
})
