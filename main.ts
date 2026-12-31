import '@fontsource/fredoka/latin-600.css'
import * as T from 'three'
import { createSheep } from './sheep'

declare global {
  interface Window {
    exportModel?: () => Promise<void>
  }
}

const canvas = document.querySelector('canvas')
if (!canvas) throw new Error('Missing canvas element')
const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
const scene = new T.Scene()
const camera = new T.OrthographicCamera()
const { root, head, eyes, legs } = createSheep()
scene.add(root, new T.HemisphereLight(0xfff9f2, 0xffdac8, 1.83))

function addLight(x: number, y: number, z: number, intensity: number) {
  const directionalLight = new T.DirectionalLight(0xffffff, intensity)
  directionalLight.position.set(x, y, z)
  scene.add(directionalLight)
}
addLight(-4, 7, 4, 2)
addLight(3, 3, -4, 2)
camera.position.set(0, 3, 10)
camera.lookAt(0, 1.51, 0)

const halfViewHeight = 1.95

function resize() {
  const { clientWidth: width, clientHeight: height } = renderer.domElement
  const halfViewWidth = (halfViewHeight * width) / height
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(width, height, false)
  Object.assign(camera, {
    left: -halfViewWidth,
    right: halfViewWidth,
    top: halfViewHeight,
    bottom: -halfViewHeight,
  })
  camera.updateProjectionMatrix()
}
resize()
window.addEventListener('resize', resize)

const shadow = new T.Mesh(
  new T.PlaneGeometry(3.5, 2.9),
  new T.ShaderMaterial({
    transparent: true,
    vertexShader:
      'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec2 v;void main(){gl_FragColor=vec4(.53,.22,.06,.32*pow(max(0.,1.-4.*dot(v-.5,v-.5)),2.));}',
  }),
)
shadow.rotation.x = -Math.PI / 2
scene.add(shadow)
const motionEnabled = !matchMedia('(prefers-reduced-motion: reduce)').matches
const headHeight = head.position.y
let rotationAngle = -0.32
let drag: { id: number; startX: number; lastX: number } | undefined
let jumpStart: number | undefined

canvas.onpointerdown = (event) => {
  if (drag) return
  canvas.setPointerCapture(event.pointerId)
  drag = { id: event.pointerId, startX: event.clientX, lastX: event.clientX }
}

canvas.onpointermove = (event) => {
  if (event.pointerId !== drag?.id) return
  rotationAngle += (event.clientX - drag.lastX) * 0.012
  drag.lastX = event.clientX
}

canvas.onpointerup = (event) => {
  if (event.pointerId !== drag?.id) return
  if (motionEnabled && Math.abs(event.clientX - drag.startX) < 5) {
    jumpStart = performance.now()
  }
}

canvas.onlostpointercapture = (event) => {
  if (event.pointerId === drag?.id) drag = undefined
}

function walk(time: number) {
  const stride = time * 0.85
  const bounce = 0.018 * (1 - Math.cos(4 * Math.PI * stride))
  for (const { joint, phase } of legs) {
    const step = (stride + 1 - phase) % 1
    const swinging = step < 0.4
    const progress = swinging ? step / 0.4 : (step - 0.4) / 0.6
    const lift = swinging ? Math.sin(Math.PI * progress) : 0
    const swing = swinging ? Math.cos(Math.PI * progress) : 2 * progress - 1
    joint.rotation.x = 0.34 * swing
    joint.position.y = 0.54 + 0.09 * lift - bounce
  }
  return bounce
}

renderer.setAnimationLoop((now) => {
  const time = motionEnabled ? now / 1000 : 0
  root.rotation.y = rotationAngle + 0.06 * Math.sin(time)
  head.rotation.z = -0.09 + 0.045 * Math.sin(time * 1.6)
  head.position.y = headHeight + 0.023 * Math.sin(2 * time)

  const blink = Math.min(1, 0.08 + Math.abs((time % 4) - 3) * 10)
  for (const eye of eyes) eye.scale.y = blink

  root.position.y = motionEnabled ? walk(time) : 0
  if (jumpStart !== undefined) {
    const progress = Math.max(0, (now - jumpStart) / 500)
    if (progress < 1) root.position.y += 0.38 * Math.sin(Math.PI * progress)
    if (progress >= 1) jumpStart = undefined
  }
  renderer.render(scene, camera)
})

if (import.meta.env.DEV) {
  window.exportModel = async () => {
    const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js')
    const model = createSheep()
    model.head.rotation.z = -0.09
    const modelBytes = await new GLTFExporter().parseAsync(model.root, { binary: true })
    if (!(modelBytes instanceof ArrayBuffer)) throw new Error('Expected a binary GLB')
    const downloadLink = document.createElement('a')
    downloadLink.href = URL.createObjectURL(new Blob([modelBytes]))
    downloadLink.download = 'hitsuji.glb'
    downloadLink.click()
    setTimeout(() => URL.revokeObjectURL(downloadLink.href), 1000)
  }
}
