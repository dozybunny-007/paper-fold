// Coordinates are local to each piece of cardstock. Each polygon starts with its hinge edge.
type Face = number[]
type Piece = { name: string; letter: string; color: string; object: Face[]; glyph: Face[]; advance: number }
export const pieces: Piece[] = [
  {
    name: '纸鹤',
    letter: 'P',
    color: '#e6a420',
    advance: 76,
    object: [
      [41, 64, 64, 51, 97, 19, 76, 60],
      [35, 64, 49, 73, 21, 31, 9, 34],
      [21, 31, 10, 38, 3, 48],
      [37, 65, 60, 62, 30, 9],
      [38, 65, 48, 44, 30, 9],
      [37, 65, 50, 84, 88, 53],
      [50, 84, 88, 53, 60, 76],
      [39, 65, 72, 46, 99, 38, 55, 75],
    ],
    glyph: [
      [2, 10, 21, 29, 21, 94, 2, 106],
      [2, 10, 53, 10, 67, 28, 21, 29],
      [53, 10, 67, 28, 67, 56, 49, 47, 49, 28],
      [21, 48, 49, 48, 67, 55, 54, 66, 21, 66],
      [2, 10, 21, 29, 2, 65],
      [21, 48, 49, 48, 21, 66],
      [49, 48, 67, 55, 54, 66],
      [2, 106, 21, 94, 21, 76],
    ],
  },
  {
    name: '帆船',
    letter: 'a',
    color: '#ec7550',
    advance: 68,
    object: [
      [5, 62, 96, 62, 75, 85, 23, 85],
      [46, 12, 46, 61, 11, 61],
      [52, 23, 87, 60, 52, 60],
      [46, 12, 34, 61, 11, 61],
      [5, 62, 48, 69, 23, 85],
      [96, 62, 75, 85, 48, 69],
      [23, 85, 48, 69, 75, 85],
    ],
    glyph: [
      [43, 43, 60, 31, 60, 103, 43, 91],
      [4, 45, 16, 31, 60, 31, 43, 47, 4, 47],
      [14, 58, 43, 58, 43, 72, 1, 72],
      [1, 72, 18, 72, 18, 103, 1, 91],
      [18, 88, 43, 88, 43, 103, 18, 103],
      [43, 88, 60, 103, 43, 103],
      [43, 47, 60, 31, 60, 70],
    ],
  },
  {
    name: '风车',
    letter: 'p',
    color: '#409e82',
    advance: 69,
    object: [
      [50, 50, 19, 5, 50, 5],
      [50, 50, 50, 5, 66, 26],
      [50, 50, 95, 19, 95, 50],
      [50, 50, 95, 50, 74, 66],
      [50, 50, 81, 95, 50, 95],
      [50, 50, 50, 95, 34, 74],
      [50, 50, 5, 81, 5, 50],
      [50, 50, 5, 50, 26, 34],
    ],
    glyph: [
      [2, 31, 20, 46, 20, 116, 2, 132],
      [2, 31, 46, 31, 61, 47, 20, 47],
      [44, 47, 61, 47, 61, 85, 44, 73],
      [20, 73, 44, 73, 61, 85, 45, 90, 20, 90],
      [2, 31, 20, 46, 2, 63],
      [44, 47, 61, 47, 44, 32],
      [20, 73, 44, 73, 20, 90],
      [2, 132, 20, 116, 20, 99],
    ],
  },
  {
    name: '蝴蝶',
    letter: 'e',
    color: '#ed9066',
    advance: 70,
    object: [
      [49, 58, 5, 14, 15, 55],
      [49, 58, 5, 14, 40, 28],
      [51, 58, 95, 14, 60, 28],
      [51, 58, 95, 14, 85, 55],
      [49, 58, 15, 55, 22, 85, 40, 77],
      [51, 58, 85, 55, 78, 85, 60, 77],
      [44, 42, 55, 42, 50, 76],
    ],
    glyph: [
      [1, 46, 18, 46, 18, 103, 1, 87],
      [1, 46, 16, 31, 47, 31, 62, 46],
      [45, 46, 62, 46, 62, 73, 45, 59],
      [17, 59, 45, 59, 62, 73, 17, 73],
      [1, 87, 62, 87, 46, 103, 18, 103],
      [1, 46, 18, 46, 1, 70],
      [17, 73, 17, 59, 35, 59],
    ],
  },
  {
    name: '郁金香',
    letter: 'r',
    color: '#5398c8',
    advance: 54,
    object: [
      [47, 98, 54, 98, 54, 51, 47, 51],
      [47, 98, 13, 66, 39, 74],
      [54, 98, 87, 63, 62, 72],
      [24, 31, 50, 6, 76, 31, 50, 61],
      [19, 13, 19, 42, 40, 61, 63, 61],
      [81, 13, 81, 42, 61, 61, 38, 61],
    ],
    glyph: [
      [1, 31, 18, 46, 18, 103, 1, 103],
      [1, 31, 18, 31, 18, 47],
      [18, 47, 33, 31, 50, 31, 34, 48, 18, 64],
      [33, 31, 50, 31, 50, 49, 33, 49],
      [1, 31, 18, 47, 1, 68],
      [1, 103, 18, 86, 18, 103],
    ],
  },
  {
    name: '折纸鱼',
    letter: 'F',
    color: '#9972cb',
    advance: 68,
    object: [
      [20, 52, 62, 18, 97, 51, 62, 83],
      [29, 52, 5, 27, 5, 77],
      [29, 52, 5, 27, 20, 52],
      [20, 52, 62, 18, 50, 53],
      [50, 53, 62, 83, 20, 52],
      [76, 31, 76, 70, 97, 51],
      [43, 55, 63, 55, 33, 83],
    ],
    glyph: [
      [1, 10, 21, 29, 21, 93, 1, 106],
      [1, 10, 65, 10, 51, 29, 21, 29],
      [21, 50, 54, 50, 39, 68, 21, 68],
      [1, 10, 21, 29, 1, 62],
      [21, 50, 54, 50, 21, 68],
      [44, 10, 65, 10, 51, 29],
      [1, 106, 21, 93, 21, 70],
    ],
  },
  {
    name: '纸屋',
    letter: 'o',
    color: '#d56d98',
    advance: 69,
    object: [
      [15, 41, 85, 41, 85, 87, 15, 87],
      [15, 41, 52, 41, 52, 87, 15, 87],
      [67, 12, 78, 12, 78, 42, 67, 42],
      [3, 49, 49, 7, 96, 49],
      [49, 7, 96, 49, 72, 49],
      [38, 87, 38, 60, 55, 60, 55, 87],
      [15, 49, 52, 49, 15, 59],
    ],
    glyph: [
      [1, 47, 18, 47, 18, 103, 1, 87],
      [1, 47, 17, 31, 46, 31, 62, 47],
      [45, 47, 62, 47, 62, 87, 45, 103],
      [1, 87, 62, 87, 45, 103, 18, 103],
      [45, 47, 62, 47, 62, 68],
      [1, 47, 18, 47, 1, 72],
      [18, 87, 45, 87, 18, 103],
    ],
  },
  {
    name: '纸星',
    letter: 'l',
    color: '#db536b',
    advance: 37,
    object: [
      [50, 50, 49, 4, 63, 34],
      [50, 50, 63, 34, 96, 38, 72, 61],
      [50, 50, 72, 61, 80, 93, 49, 75],
      [50, 50, 49, 75, 17, 93, 25, 60],
      [50, 50, 25, 60, 3, 38, 36, 34],
      [50, 50, 36, 34, 49, 4],
    ],
    glyph: [
      [4, 23, 22, 7, 22, 88, 4, 103],
      [4, 103, 22, 86, 32, 103],
      [4, 23, 22, 7, 4, 50],
      [4, 103, 22, 86, 22, 103],
      [4, 50, 22, 33, 4, 64],
      [4, 103, 22, 86, 4, 79],
    ],
  },
  {
    name: '纸叶',
    letter: 'd',
    color: '#398aca',
    advance: 64,
    object: [
      [17, 78, 28, 36, 59, 15, 89, 10],
      [17, 78, 89, 10, 78, 50, 56, 74],
      [17, 78, 56, 74, 42, 83],
      [17, 78, 28, 36, 47, 50],
      [17, 78, 89, 10, 61, 44],
      [17, 78, 5, 93, 9, 95, 29, 73],
      [47, 50, 59, 15, 89, 10],
    ],
    glyph: [
      [44, 22, 62, 7, 62, 103, 44, 87],
      [1, 47, 17, 31, 44, 31, 44, 47],
      [1, 47, 18, 47, 18, 103, 1, 87],
      [1, 87, 44, 87, 62, 103, 18, 103],
      [44, 22, 62, 7, 44, 61],
      [44, 87, 62, 103, 44, 103],
      [1, 47, 18, 47, 18, 31],
    ],
  },
]
const ease = (x: number) => {
  x = Math.max(0, Math.min(1, x))
  return x * x * (3 - 2 * x)
}
const mix = (a: number, b: number, t: number) => a + (b - a) * t
type Point = [number, number, number]
function hinge(face: Face, angle: number): Point[] {
  const [x, y, x2, y2] = face,
    length = Math.hypot(x2 - x, y2 - y) || 1,
    a = (x2 - x) / length,
    b = (y2 - y) / length
  const pts: Point[] = []
  for (let k = 0; k < face.length; k += 2) {
    const dx = face[k] - x,
      dy = face[k + 1] - y,
      across = -b * dx + a * dy,
      along = a * dx + b * dy
    const q = across * Math.cos(angle),
      z = Math.abs(across) * Math.sin(angle)
    pts.push([x + along * a - q * b + z * 0.09, y + along * b + q * a - z * 0.21, z])
  }
  return pts
}
function tint(color: string, light: number) {
  const c = parseInt(color.slice(1), 16)
  const adjust = (n: number) => Math.round(light > 0 ? mix(n, 255, light) : n * (1 + light))
  return 'rgb(' + [adjust(c >> 16), adjust((c >> 8) & 255), adjust(c & 255)].join(',') + ')'
}
type Ctx = CanvasRenderingContext2D
const shade = [-0.14, -0.25, 0.12, 0.23, -0.05, 0.07, -0.18, 0.17]
export function fold(ctx: Ctx, piece: Piece, t: number, texture?: CanvasPattern | null) {
  const layers = piece.object.map((src, k) => {
    const u = ease((t - k * 0.027) / 0.8)
    const dst = piece.glyph[k]
    // Turn around the crease. Re-layout the reverse side at edge-on orientation.
    const flat = k === 0,
      side = u < 0.5,
      angle = Math.PI * (side ? u : 1 - u)
    const first = hinge(src, flat ? 0 : angle),
      second = hinge(dst, flat ? 0 : angle)
    const v = ease((t - 0.1) / 0.67)
    const pts: Point[] = Array.from({ length: Math.max(first.length, second.length) }, (_, i) => {
      const a = first[Math.min(i, first.length - 1)],
        b = second[Math.min(i, second.length - 1)]
      const lock = (1 - Math.abs(2 * v - 1)) * 0.35
      return [
        mix(mix(a[0], b[0], v), mix(50, 22, v), lock),
        mix(mix(a[1], b[1], v), 54, lock),
        mix(a[2], b[2], v),
      ]
    })
    return {
      pts,
      z: Math.max(...pts.map((p) => p[2])) + k * 0.045,
      light: shade[k % 8] + (flat ? 0 : Math.sin(angle) * (side ? 0.27 : -0.27)),
    }
  })
  for (const { pts, light, z } of layers.sort((a, b) => a.z - b.z)) {
    const path = new Path2D()
    for (const [x, y] of pts) path.lineTo(x, y)
    path.closePath()
    ctx.save()
    ctx.translate(0.25, 1.05)
    ctx.fillStyle = tint(piece.color, -0.34)
    ctx.shadowColor = 'rgba(49,35,24,.18)'
    ctx.shadowBlur = 2 + z * 0.08
    ctx.shadowOffsetY = 1.2 + z * 0.09
    ctx.fill(path)
    ctx.restore()
    const g = ctx.createLinearGradient(14, 7, 84, 98)
    g.addColorStop(0, tint(piece.color, light + 0.26))
    g.addColorStop(1, tint(piece.color, light - 0.1))
    ctx.fillStyle = g
    ctx.fill(path)
    if (texture) {
      ctx.fillStyle = texture
      ctx.fill(path)
    }
    ctx.lineWidth = 0.47
    ctx.strokeStyle = 'rgba(255,252,235,.55)'
    ctx.stroke(path)
  }
}

const offsets = pieces.map((_, i) => pieces.slice(0, i).reduce((sum, p) => sum + p.advance, 0))
const width = offsets[8] + pieces[8].advance
export const ratio = width / 132
export const duration = 4800

export function textureFor(ctx: Ctx) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 96
  const pen = tile.getContext('2d')!
  let seed = 37
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < 5800; i++) {
    const x = rand() * 96,
      y = rand() * 96
    pen.strokeStyle = i % 2 ? 'rgba(255,255,235,.24)' : 'rgba(39,27,19,.10)'
    pen.lineWidth = 0.36
    pen.beginPath()
    pen.moveTo(x, y)
    pen.lineTo(x + rand() * 3 - 1.4, y + rand() * 3 - 1.4)
    pen.stroke()
  }
  return ctx.createPattern(tile, 'repeat')
}

// Only the hinged faces in motion need new geometry. Store both end poses
// in one bounded atlas, never a sequence of animation frames.
const atlases = new WeakMap<Ctx, {canvas: HTMLCanvasElement; drawn: Set<number>}>()
function still(ctx: Ctx, i: number, t: number, texture: CanvasPattern | null) {
  let atlas = atlases.get(ctx)
  const size = 336
  if (!atlas) {
    const canvas = document.createElement('canvas')
    canvas.width = size * 6
    canvas.height = size * 3
    atlas = {canvas, drawn: new Set()}
    atlases.set(ctx, atlas)
  }
  const id = i + 9 * t
  const x = (id % 6) * size, y = Math.floor(id / 6) * size
  if (!atlas.drawn.has(id)) {
    const pen = atlas.canvas.getContext('2d')
    if (!pen) return fold(ctx, pieces[i], t, texture)
    pen.setTransform(2.24, 0, 0, 2.24, x + 20, y + 16)
    fold(pen, pieces[i], t, texture)
    atlas.drawn.add(id)
  }
  ctx.drawImage(atlas.canvas, x, y, size, size, -20 / 2.24, -16 / 2.24, 150, 150)
}

export function paintBrand(ctx: Ctx, ms: number, texture: CanvasPattern | null, compact = false) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height
  ctx.clearRect(0, 0, w, h)
  const align = ease((ms - 2200) / 1130)
  const zoom = mix(compact ? 1.64 : 1, 1.84, align)
  const scale = w / 1080
  const start = compact ? 5 : 9
  let running = false
  for (let i = 0; i < 9; i++) {
    const piece = pieces[i]
    const t = Math.max(0, Math.min(1, (ms - 1140 - i * 162) / 925))
    const k = compact && i >= start ? i - start : i,
      n = compact && i >= start ? 4 : start
    const x = k - (n - 1) / 2
    const arrive = ease((ms - 65 * Math.abs(i - 4) - (i % 2) * 66) / 640)
    if (arrive === 0) continue
    const arch = compact ? (i >= start ? 93 : -109) + x * x * 6 : x * x * 5.7 - 34
    const left = mix(x * (compact ? 194 : 114) - 50 * zoom, (offsets[i] - width / 2) * zoom, align)
    const top = mix(arch - 50 * zoom, -61 * zoom, align)
    ctx.save()
    ctx.translate(w / 2 + left * scale, h / 2 + (top - (1 - arrive) * 125) * scale)
    ctx.scale(zoom * scale, zoom * scale)
    ctx.translate(50, 55)
    ctx.rotate((x * 0.067 + (i % 2 ? 0.048 : -0.038)) * (1 - align) - (1 - arrive) * 0.43)
    ctx.translate(-50, -55)
    ctx.globalAlpha = arrive
    if (ms < 3330) {
      ctx.save()
      ctx.translate(50, 101 + (1 - arrive) * 125)
      ctx.scale(1, 0.115)
      const sh = ctx.createRadialGradient(0, 0, 1, 0, 0, 43)
      sh.addColorStop(0, 'rgba(55,37,22,' + 0.18 * arrive * (1 - align) + ')')
      sh.addColorStop(1, 'rgba(55,37,22,0)')
      ctx.fillStyle = sh
      ctx.fillRect(-45, -45, 90, 90)
      ctx.restore()
    }
    if (t > 0 && t < 1) running = true
    if (t === 0 || t === 1) still(ctx, i, t, texture)
    else fold(ctx, piece, t, texture)
    ctx.restore()
  }
  if (ms >= 3400) atlases.delete(ctx)
  return running
}
