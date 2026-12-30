import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { PaperMesh } from './mesh.js'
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

it('作品库包含四十五套不同的立体模型', () => {
  for (const id of classics) {
    const tutorial = origami3DTutorials.find(t => t.engineModelId === id)
    expect(tutorial?.difficulty).toBe('入门')
    expect(tutorial?.actions.length).toBeGreaterThanOrEqual(5)
    expect(tutorial?.actions.length).toBeLessThanOrEqual(15)
  }
  const categories = ['入门基础','动物折纸','玩具与飞行','鲜花自然','盒子与小物']
  for (const t of origami3DTutorials) expect(categories).toContain(t.category)
  for (const category of categories) {
    expect(origami3DTutorials.filter(t => t.category === category).length).toBeGreaterThanOrEqual(4)
  }
  expect(MODELS).toHaveLength(45)
  expect(origami3DTutorials).toHaveLength(45)
  expect(new Set(origami3DTutorials.map(t => t.engineModelId)).size).toBe(45)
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
      if (t.thumbUrl?.endsWith('.png')) {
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

it('全部缩略图可解码', () => {
  const paths = origami3DTutorials.map(t => fileURLToPath(new URL('../../public/' + t.thumbUrl, import.meta.url)))
  execFileSync(process.platform === 'win32' ? 'python' : 'python3', ['-c', `
import sys
from PIL import Image
for path in sys.argv[1:]:
    with Image.open(path) as image:
        image.load()
        assert min(image.size) > 0
`, ...paths])
})

// Sweep along X before testing segment/triangle intersections. Ignore contacts
// within one thousandth of a paper unit of a crease or a triangle edge.
function crossesMesh(p: ArrayLike<number>, indices: ArrayLike<number>) {
  const faces = []
  for (let i = 0; i < indices.length; i += 3) {
    const q = [3*indices[i], 3*indices[i+1], 3*indices[i+2]]
    const bounds = [0,1,2].flatMap(k => [
      Math.min(p[q[0]+k], p[q[1]+k], p[q[2]+k]),
      Math.max(p[q[0]+k], p[q[1]+k], p[q[2]+k]),
    ])
    faces.push({q, bounds})
  }
  function cut(a: number[], [A,B,C]: number[]) {
    const ux=p[B]-p[A], uy=p[B+1]-p[A+1], uz=p[B+2]-p[A+2]
    const vx=p[C]-p[A], vy=p[C+1]-p[A+1], vz=p[C+2]-p[A+2]
    const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx
    const nn=nx*nx+ny*ny+nz*nz
    if (nn < 1e-15) return false
    const distance = (x:number) => nx*(p[x]-p[A])+ny*(p[x+1]-p[A+1])+nz*(p[x+2]-p[A+2])
    for (let i=0; i<3; i++) {
      const x=a[i], y=a[(i+1)%3], d=distance(x), e=distance(y)
      if (d*e>=0 || Math.min(d*d,e*e)<nn*1e-6) continue
      const r=d/(d-e)
      const hx=p[x]+r*(p[y]-p[x])-p[A], hy=p[x+1]+r*(p[y+1]-p[x+1])-p[A+1]
      const hz=p[x+2]+r*(p[y+2]-p[x+2])-p[A+2]
      const s=((hy*vz-hz*vy)*nx+(hz*vx-hx*vz)*ny+(hx*vy-hy*vx)*nz)/nn
      const t=((uy*hz-uz*hy)*nx+(uz*hx-ux*hz)*ny+(ux*hy-uy*hx)*nz)/nn
      if (s>0 && t>0 && s+t<1 && Math.min(
        s/Math.hypot(vx,vy,vz), t/Math.hypot(ux,uy,uz),
        (1-s-t)/Math.hypot(ux-vx,uy-vy,uz-vz),
      )*Math.sqrt(nn) > .001) return true
    }
    return false
  }
  faces.sort((a,b) => a.bounds[0]-b.bounds[0])
  for (let i=0; i<faces.length; i++) {
    const a=faces[i], u=a.bounds
    for (let j=i+1; j<faces.length; j++) {
      const b=faces[j], v=b.bounds
      if (v[0]>=u[1]) break
      if (v[2]>u[3] || v[3]<u[2] || v[4]>u[5] || v[5]<u[4]) continue
      if (cut(a.q,b.q) || cut(b.q,a.q)) return true
    }
  }
  return false
}

const additions = MODELS.filter(m => m.thumb === 'png' && !classics.has(m.id))
it('新增二十一套', () => expect(additions).toHaveLength(21))
it.each(additions)('$id 的动画细分网格无穿插', model => {
  const story = getOrigami3DStory(model.id)
  expect(story.n).toBeGreaterThanOrEqual(3)
  expect(story.n).toBeLessThanOrEqual(15)
  const mesh = new PaperMesh(story.figure, model.color)
  try {
    for (let frame=0; frame<=story.n*4; frame++) {
      mesh.update(frame/4, false)
      const g = mesh.mesh.geometry
      const xyz = g.attributes.position.array
      expect(xyz.every(Number.isFinite)).toBe(true)
      expect(crossesMesh(xyz, g.index!.array), model.id+' 第'+frame/4+'帧').toBe(false)
    }
  } finally {
    mesh.dispose()
  }
}, 30000)
