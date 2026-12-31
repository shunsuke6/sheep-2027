import * as T from 'three'

type ShadingEllipsoid = [mesh: T.Mesh, radiusX: number, radiusY: number, radiusZ: number]

export function createSheep() {
  const root = new T.Group()
  const head = new T.Group()
  const eyes: T.Group[] = []
  const legs: { joint: T.Group; phase: number }[] = []
  const shadingEllipsoids: ShadingEllipsoid[] = []
  root.add(head)
  head.position.set(0, 1.91, 0.39)
  const woolColor = 0xfff9ed
  const skinColor = 0xffdbad
  const featureColor = 0x492823
  const collarColor = 0xe33227

  const materials = new Map<number, T.MeshStandardMaterial>()
  function addMesh(
    parent: T.Group,
    geometry: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
  ) {
    if (!materials.has(color)) {
      materials.set(
        color,
        new T.MeshStandardMaterial({
          color,
          vertexColors: true,
          roughness: color === featureColor ? 0.33 : 0.79,
        }),
      )
    }
    const mesh = new T.Mesh(geometry, materials.get(color))
    parent.add(mesh)
    mesh.position.set(x, y, z)
    return mesh
  }
  function addEllipsoid(
    parent: T.Group,
    color: number,
    x: number,
    y: number,
    z: number,
    radiusX: number,
    radiusY = radiusX,
    radiusZ = radiusX,
    tilt = 0,
  ) {
    const detailed = radiusX > 0.49
    const ellipsoid = addMesh(
      parent,
      new T.SphereGeometry(1, detailed ? 56 : 28, detailed ? 36 : 18).scale(radiusX, radiusY, radiusZ),
      color,
      x,
      y,
      z,
    )
    ellipsoid.rotation.z = tilt
    if (radiusX > 0.115) shadingEllipsoids.push([ellipsoid, radiusX, radiusY, radiusZ])
    return ellipsoid
  }
  function addTube(parent: T.Group, color: number, points: T.Vector3Tuple[], tubeRadius: number) {
    const curve = new T.CatmullRomCurve3(points.map((coordinates) => new T.Vector3(...coordinates)))
    return addMesh(parent, new T.TubeGeometry(curve, points.length * 4, tubeRadius, 12), color, 0, 0, 0)
  }
  // Body and fleece
  addEllipsoid(root, woolColor, 0, 1, -0.32, 0.91, 0.82, 1.04)
  for (let layer = -1; layer <= 1; layer++) {
    for (let tuftIndex = 0; tuftIndex < 12; tuftIndex++) {
      const angle = ((tuftIndex + layer * 0.48) * Math.PI) / 6
      const ringScale = layer ? 0.75 : 1
      addEllipsoid(
        root,
        woolColor,
        0.72 * ringScale * Math.cos(angle),
        1 + layer * 0.402,
        -0.32 + 0.84 * ringScale * Math.sin(angle),
        0.34 + 0.035 * Math.sin(tuftIndex * 4 + layer),
      )
    }
  }
  // Tail
  addEllipsoid(root, woolColor, 0, 1.1, -1.56, 0.285)
  // Legs and hooves
  for (const side of [-1, 1]) {
    for (const legDepth of [-0.89, 0.31]) {
      const joint = new T.Group()
      joint.position.set(side * 0.49, 0.54, legDepth)
      root.add(joint)
      addEllipsoid(joint, skinColor, 0, -0.2, 0, 0.186, 0.28, 0.19)
      addEllipsoid(joint, 0x714236, 0, -0.398, 0, 0.186, 0.15, 0.197)

      // Each hind hoof lifts a quarter cycle before the front hoof on the same side.
      const phase = (side === 1 ? 0.5 : 0) + (legDepth > 0 ? 0.25 : 0)
      legs.push({ joint, phase })
    }
  }
  // Collar and ribbon
  addEllipsoid(root, collarColor, 0, 1.235, 0.21, 1, 0.239, 0.83)
  addEllipsoid(root, collarColor, 0.69, 1.17, 0.79, 0.23)
  addEllipsoid(root, collarColor, 0.84, 0.933, 0.812, 0.154, 0.358, 0.093, 0.44)
  addEllipsoid(root, collarColor, 0.61, 0.89, 0.88, 0.145, 0.3, 0.09, -0.13)
  // Bell
  addEllipsoid(root, 0xffb320, 0, 1.062, 1.04, 0.171)
  addEllipsoid(root, featureColor, 0, 1.014, 1.2, 0.03)
  // Head and fleece
  addEllipsoid(head, woolColor, 0, 0.117, -0.097, 1, 0.887, 0.824)
  for (let tuftIndex = 0; tuftIndex < 13; tuftIndex++) {
    const angle = (tuftIndex * 2 * Math.PI) / 13
    addEllipsoid(head, woolColor, 0.805 * Math.sin(angle), 0.132 + 0.685 * Math.cos(angle), -0.16, 0.32)
  }
  // Face
  addEllipsoid(head, skinColor, 0, -0.045, 0.47, 0.888, 0.675, 0.552)
  for (const side of [-1, 1]) {
    // Outer and inner ear
    addEllipsoid(head, skinColor, side * 1.108, -0.106, 0.118, 0.41, 0.171, 0.179, -side * 0.412)
    addEllipsoid(head, 0xff9a82, side * 1.158, -0.127, 0.244, 0.28, 0.095, 0.058, -side * 0.412)
    // Spiral horn
    const hornPoints: T.Vector3Tuple[] = []
    for (let step = 0; step <= 72; step++) {
      const progress = step / 72
      const angle = -2.84 + progress * 9
      const radius = 0.457 - 0.401 * progress
      hornPoints.push([
        side * (1.02 + radius * Math.cos(angle)),
        0.431 - radius * Math.sin(angle),
        0.097 + 0.48 * progress,
      ])
    }
    addTube(head, 0xf09a45, hornPoints, 0.132)
    addEllipsoid(head, 0xf09a45, ...hornPoints[hornPoints.length - 1], 0.132)
    // Eye and highlight
    const eye = new T.Group()
    head.add(eye)
    eyes.push(eye)
    eye.position.set(side * 0.396, -0.054, 0.97)
    addEllipsoid(eye, featureColor, 0, 0, 0, 0.078, 0.096, 0.056)
    addEllipsoid(eye, 0xffffff, -0.017, 0.034, 0.051, 0.019)
    // Cheek
    const cheek = addEllipsoid(head, 0xff9078, side * 0.573, -0.21, 0.867, 0.135, 0.074, 0.024)
    cheek.rotation.y = side * 0.51
    cheek.rotation.x = 0.19
    // Mouth
    addTube(
      head,
      featureColor,
      [
        [0, -0.21, 1.011],
        [side * 0.065, -0.254, 0.999],
        [side * 0.125, -0.215, 0.999],
      ],
      0.014,
    )
    addEllipsoid(head, featureColor, side * 0.125, -0.215, 0.999, 0.014)
    // Forehead tufts
    addEllipsoid(head, woolColor, side * 0.625, 0.49, 0.47, 0.285)
    addEllipsoid(head, woolColor, side * 0.353, 0.59, 0.648, 0.317)
    addEllipsoid(head, woolColor, side * 0.32, 0.831, 0.19, 0.324)
  }
  addEllipsoid(head, woolColor, 0, 0.537, 0.72, 0.297, 0.286, 0.285)
  addEllipsoid(head, woolColor, 0, 0.856, 0.24, 0.33)
  // Nose
  addEllipsoid(head, featureColor, 0, -0.159, 1.022, 0.063, 0.043, 0.032)
  addTube(
    head,
    featureColor,
    [
      [0, -0.16, 1.025],
      [0, -0.21, 1.011],
    ],
    0.014,
  )
  bakeShading(root, shadingEllipsoids)
  return { root, head, eyes, legs }
}

// Bake contact shadows into vertex colors so they travel with the GLB.
function bakeShading(root: T.Group, ellipsoids: ShadingEllipsoid[]) {
  root.updateMatrixWorld()
  const neighbors = ellipsoids.map(([mesh, x, y, z]) => ({
    mesh,
    center: mesh.getWorldPosition(new T.Vector3()),
    radii: new T.Vector3(x, y, z),
  }))
  const vertex = new T.Vector3()
  const direction = new T.Vector3()
  const offset = new T.Vector3()

  root.traverse((mesh) => {
    if (!(mesh instanceof T.Mesh)) return
    const { position, normal } = mesh.geometry.attributes
    const colors = new T.BufferAttribute(new Float32Array(position.count * 3), 3)

    for (let i = 0; i < position.count; i++) {
      vertex.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld)
      direction.fromBufferAttribute(normal, i).transformDirection(mesh.matrixWorld)
      let shade = 0
      for (const neighbor of neighbors) {
        if (neighbor.mesh === mesh) continue
        offset.subVectors(neighbor.center, vertex)
        if (offset.dot(direction) < 0) continue

        const distanceSquared = offset.divide(neighbor.radii).lengthSq()
        if (distanceSquared < 4) {
          shade += 0.31 * Math.exp(-3 * Math.max(0, distanceSquared - 1))
        }
      }
      shade = Math.min(0.62, shade)
      colors.setXYZ(i, 1 - shade * 0.64, 1 - shade * 0.89, 1 - shade)
    }
    mesh.geometry.setAttribute('color', colors)
  })
}
