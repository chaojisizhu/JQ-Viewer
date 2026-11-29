let mapImage: string | undefined

export function makeGlassLensMap(): string {
  if (mapImage !== undefined) return mapImage
  const width = 128
  const height = 48
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return (mapImage = '')

  const image = context.createImageData(width, height)
  const radius = 18
  const halfWidth = width / 2 - radius - 2
  const halfHeight = height / 2 - radius - 2

  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = column + 0.5 - width / 2
      const y = row + 0.5 - height / 2
      const edgeX = Math.abs(x) - halfWidth
      const edgeY = Math.abs(y) - halfHeight
      const cornerX = Math.max(edgeX, 0)
      const cornerY = Math.max(edgeY, 0)
      const cornerDistance = Math.hypot(cornerX, cornerY)
      const distance = radius - cornerDistance - Math.min(0, Math.max(edgeX, edgeY))
      const bevel = Math.max(0, Math.min(1, 1 - distance / 12))
      const bend = 119 * bevel ** 1.8
      const offset = (row * width + column) * 4
      const normalX = cornerDistance ? (Math.sign(x) * cornerX) / cornerDistance : 0
      const normalY = cornerDistance ? (Math.sign(y) * cornerY) / cornerDistance : 0

      image.data[offset] = 128 - bend * normalX
      image.data[offset + 1] = 128 - bend * normalY
      image.data[offset + 2] = 128
      image.data[offset + 3] = 255
    }
  }
  context.putImageData(image, 0, 0)
  return (mapImage = canvas.toDataURL())
}
