import { TutorialThumb } from './TutorialThumb'
import { quietMode } from './PaperArt'
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { getOrigami3DStory } from '../origami3d/adapter'
import { Pages, toTable } from '../origami3d/mesh.js'
import { Studio } from '../origami3d/studio.js'
import { View, zoom } from '../origami3d/view.js'
import type { OrigamiCanvasProps } from './OrigamiCanvas'

export function Origami3DStage(props: OrigamiCanvasProps) {
  const { tutorial, className } = props
  const host = useRef<HTMLDivElement>(null)
  const latest = useRef(props)
  const [painted, setPainted] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => { latest.current = props }, [props])

  useEffect(() => {
    // Only create a WebGL context for a committed, visible stage.
    let dispose: (() => void) | undefined
    const pending = requestAnimationFrame(() => { dispose = mount() })
    return () => { cancelAnimationFrame(pending); dispose?.() }
    function mount() {
    const root = host.current!
    setFailed(false)
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      setFailed(true)
      return
    }
    renderer.setClearColor(0x000000, 0)
    const light=quietMode()
    renderer.setPixelRatio(Math.min(devicePixelRatio, light?1:1.5))
    const canvas = renderer.domElement
    canvas.className = 'absolute inset-0 size-full !mix-blend-normal'
    root.appendChild(canvas)
    const story = getOrigami3DStory(tutorial.engineModelId!)
    const view = new View(story)
    const studio = new Studio(renderer,light || props.homePreview ? 1024 : 2048)
    const {frontColor, backColor} = tutorial.paper
    const pages = new Pages(story, frontColor)
    const scene = new THREE.Scene()
    const holder = new THREE.Group()
    holder.quaternion.copy(toTable)
    holder.add(pages.mesh)
    scene.add(holder)
    const camera = new THREE.PerspectiveCamera(32, 1, .03, 90)
    const orbit = new OrbitControls(camera, canvas)
    orbit.enablePan = false
    orbit.enableZoom = !props.homePreview
    if (props.homePreview) canvas.style.touchAction = 'pan-y pinch-zoom'
    orbit.minDistance = .7
    orbit.maxDistance = 22
    orbit.autoRotateSpeed = .55

    // Queue all four passes together. Poll only while this stage is mounted.
    const gl = renderer.getContext()
    const parallel = props.homePreview && gl.getExtension('KHR_parallel_shader_compile')
    if (parallel) {
      const passes = new THREE.Scene()
      // Offscreen passes use a linear output color space, unlike the screen.
      const linear = new THREE.WebGLRenderTarget(1, 1)
      renderer.setRenderTarget(linear)
      passes.add(studio.mix)
      renderer.compile(scene, camera)
      renderer.compile(studio.none, studio.cam)
      renderer.compile(passes, studio.cam)
      renderer.setRenderTarget(null)
      linear.dispose()
      passes.clear()
      passes.add(studio.out)
      renderer.compile(passes, studio.cam)
      passes.clear()
    }
    let first = true
    let frame = 0, distance = 6, shown = -1, lastKey = '', color = ''
    let aligning = true, free = false, dirty = true, resized = true
    orbit.addEventListener('start', () => { free = true; orbit.autoRotate = false })
    // Preserve the dragged angle. OrbitControls suspends its own spin during a drag.
    orbit.addEventListener('change', () => { dirty = true })
    const observer = new ResizeObserver(() => {
      const w = root.clientWidth, h = root.clientHeight
      if (!w || !h) return
      renderer.setSize(w,h,false)
      studio.setSize(canvas.width,canvas.height)
      camera.aspect = w/h
      distance = 5.5 * Math.max(1, 1.02 / Math.min(1.4, camera.aspect)) * 1.12
      const fit = 1.1 / Math.tan(THREE.MathUtils.degToRad(camera.fov/2))
      view.fit(fit,fit/camera.aspect,distance)
      resized = dirty = true
    })
    const goal = new THREE.Spherical()
    const current = new THREE.Spherical()
    const tick = () => {
      frame = requestAnimationFrame(tick)
      if (!root.clientWidth || !root.clientHeight) return
      if (first && parallel && renderer.info.programs?.some(program =>
        !gl.getProgramParameter(program.program, parallel.COMPLETION_STATUS_KHR))) return
      const p = latest.current
      const preview = p.displayMode === 'preview' || p.isCompleted
      // Let the mesh builder yield between batches instead of blocking input
      // while tessellating all the creases of the finished model.
      if (first && preview && p.homePreview && story.n > 0 && !pages.prepare(story.n - 1, 7)) return
      if (p.deferPreview) return
      const pos = preview ? story.n : THREE.MathUtils.clamp(p.stepIndex + p.progress,0,story.n)
      const key = [preview,p.stepIndex,p.resetCameraSignal].join('/')
      const back = p.paperColorMode === 'monochrome' ? frontColor : backColor
      const reset = key !== lastKey
      if (reset) free = false
      if (reset || resized) aligning = true
      if (reset || resized || pos !== shown || color !== back) {
        if (pos !== shown) pages.update(pos)
        pages.now.uni.uBack.value.set(back)
        const v = view.at(pos,preview ? 1 : 0)
        const z = zoom(v.r)
        holder.scale.setScalar(z)
        holder.position.set(-v.c[0]*z,-v.c[2]*z,v.c[1]*z)
        const [az,el] = v.side
        goal.set(distance, THREE.MathUtils.degToRad(90-el), THREE.MathUtils.degToRad(az))
        if (shown < 0 || p.onStandardFrame) camera.position.setFromSpherical(goal)
        shown = pos
        lastKey = key
        color = back
        resized = false
        dirty = true
      }
      orbit.autoRotate = !!(preview && p.autoRotate && (p.homePreview || (!free && !aligning)))
      if (!free && !orbit.autoRotate && (!p.homePreview || !preview || aligning)) {
        current.setFromVector3(camera.position)
        const delta = goal.theta - current.theta
        const turn = Math.atan2(Math.sin(delta),Math.cos(delta))
        if (Math.abs(turn)+Math.abs(goal.phi-current.phi)+Math.abs(distance-current.radius) > .0001) {
          current.theta += turn*.18
          current.phi += (goal.phi-current.phi)*.18
          current.radius += (distance-current.radius)*.18
          camera.position.setFromSpherical(current)
          dirty = true
        } else aligning = false
      }
      orbit.update()
      if (!dirty && studio.n >= 16) return
      camera.near = Math.max(.02,(camera.position.length()-2)*.5)
      camera.updateProjectionMatrix()
      studio.render(scene, camera, pages.now, !(reset || dirty), true)
      renderer.setRenderTarget(null)
      renderer.setClearColor(0x000000, 0)
      renderer.clear()
      studio.develop(null, true)
      if (!aligning && !free && p.progress === 1) p.onStandardFrame?.(canvas)
      if (first && props.homePreview) { first = false; setPainted(true) }
      dirty = false
    }
    const lost = () => { cancelAnimationFrame(frame); setFailed(true) }
    canvas.addEventListener('webglcontextlost',lost)
    observer.observe(root)
    frame = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(frame)
      canvas.removeEventListener('webglcontextlost',lost)
      observer.disconnect()
      orbit.dispose()
      pages.dispose()
      studio.dispose()
      renderer.dispose()
      canvas.remove()
    }
    }
  }, [tutorial, props.homePreview])

  return <div ref={host} role="img" aria-label={tutorial.title+'三维折纸演示'}
    className={['relative overflow-hidden select-none', props.homePreview ? '' : 'touch-none', /\baspect-/.test(className ?? '') ? '' : 'aspect-[4/3]',className].join(' ')}>
    {props.homePreview && !painted && !failed && <TutorialThumb tutorial={tutorial} className="absolute inset-0 size-full" />}
    {failed && <div role="status" className="absolute inset-0 grid place-items-center p-4">暂时无法显示 3D 动画。请启用浏览器硬件加速后刷新，或继续阅读步骤。</div>}
  </div>
}
