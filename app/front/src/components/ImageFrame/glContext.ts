import { RenderBounds } from './canvasWorker'
import { AifBackground } from './constant'
import { FRAGMENT_SHADER_SOURCE, VERTEX_SHADER_SOURCE } from './glsl'

export interface GlContext {
  gl: WebGL2RenderingContext
  program: WebGLProgram

  positionAttribLocation: number
  textureAttribLocation: number
  fgColorAttribLocation: number
  bgColorAttribLocation: number

  positionBuffer: WebGLBuffer
  indexBuffer: WebGLBuffer
  textureBuffer: WebGLBuffer
  foregroundBuffer: WebGLBuffer
  backgroundBuffer: WebGLBuffer
  texture: WebGLTexture

  array?: {
    columns: number
    lines: number

    positions: Float32Array
    index: Uint16Array
    texture: Float32Array

    foregroundUint8: Uint8Array
    foregroundDataView: DataView
    backgroundUint8: Uint8Array
    backgroundDataView: DataView
  }

  pixelSize?: {
    width: number
    height: number
  }
}

const interpolate = (i: number, max: number): number => {
  return -1.0 + 2.0 * (i / max)
}

const buildShader = (gl: WebGLRenderingContext, type: number, source: string): WebGLShader => {
  const sh = gl.createShader(type)
  if (sh == null) {
    throw new Error('An error occurred compiling the shader: ')
  }
  gl.shaderSource(sh, source)
  gl.compileShader(sh)
  if (!(gl.getShaderParameter(sh, gl.COMPILE_STATUS) as GLboolean)) {
    throw new Error(`An error occurred compiling the shader: ${gl.getShaderInfoLog(sh) ?? '(getShaderInfoLog = null)'
      }`)
  }
  return sh
}

const getAttribLocation = (gl: WebGLRenderingContext, program: WebGLProgram, name: string): number => {
  const location = gl.getAttribLocation(program, name)
  gl.enableVertexAttribArray(location)
  return location
}

const loadTexture = (gl: WebGLRenderingContext, onTextureUpdate: () => void, url?: string): WebGLTexture => {
  const texture = gl.createTexture() as WebGLTexture
  gl.bindTexture(gl.TEXTURE_2D, texture)

  const level = 0
  const internalFormat = gl.RGBA
  const srcFormat = gl.RGBA
  const srcType = gl.UNSIGNED_BYTE

  const bindPlaceholder = (): void => {
    // Because images have to be download over the internet
    // they might take a moment until they are ready.
    // Until then put a single pixel in the texture so we can
    // use it immediately. When the image has finished downloading
    // we'll update the texture with the contents of the image.
    const width = 1
    const height = 1
    const border = 0
    const pixel = new Uint8Array([0, 0, 0, 255]) // opaque black
    gl.texImage2D(gl.TEXTURE_2D, level, internalFormat, width, height, border, srcFormat, srcType, pixel)
  }

  const bindImage = (image: HTMLImageElement): void => {
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texImage2D(gl.TEXTURE_2D, level, internalFormat, srcFormat, srcType, image)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    onTextureUpdate()
  }

  if (url == null) {
    const image = document.getElementById('aifTexture') as HTMLImageElement

    if (image.complete) {
      bindImage(image)
    } else {
      bindPlaceholder()
      image.onload = () => bindImage(image)
    }
  } else {
    const image = new Image()

    bindPlaceholder()
    image.onload = () => bindImage(image)
    image.src = url
  }

  return texture
}

const initGlContext = (canvas: HTMLCanvasElement, onTextureUpdate: () => void): GlContext => {
  const gl = canvas.getContext('webgl2', { antialias: false })
  if (gl == null) {
    throw new Error('Unable to initialize WebGL. Your browser may not support it.')
  }

  const program = gl.createProgram()
  if (program == null) {
    throw new Error('Unable to initialize WebGL. Your browser may not support it.')
  }

  gl.attachShader(program, buildShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SOURCE))
  gl.attachShader(program, buildShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SOURCE))
  gl.linkProgram(program)
  gl.useProgram(program)

  const positionAttribLocation = getAttribLocation(gl, program, 'a')
  const textureAttribLocation = getAttribLocation(gl, program, 'b')
  const fgColorAttribLocation = getAttribLocation(gl, program, 'c')
  const bgColorAttribLocation = getAttribLocation(gl, program, 'd')

  const positionBuffer = gl.createBuffer() as WebGLBuffer
  const indexBuffer = gl.createBuffer() as WebGLBuffer
  const textureBuffer = gl.createBuffer() as WebGLBuffer
  const foregroundBuffer = gl.createBuffer() as WebGLBuffer
  const backgroundBuffer = gl.createBuffer() as WebGLBuffer

  const texture = loadTexture(gl, onTextureUpdate)

  return {
    gl,
    program,
    positionAttribLocation,
    textureAttribLocation,
    fgColorAttribLocation,
    bgColorAttribLocation,
    positionBuffer,
    indexBuffer,
    textureBuffer,
    foregroundBuffer,
    backgroundBuffer,
    texture
  }
}

const reallocGlBuffer = (g: GlContext, columns: number, lines: number): void => {
  if (g.array?.columns === columns && g.array?.lines === lines) {
    return
  }

  const cellCount = columns * lines

  const positions = new Float32Array(cellCount * 2 * 4)
  const index = new Uint16Array(cellCount * 6)
  const texture = new Float32Array(cellCount * 2 * 4)
  const foregroundUint8 = new Uint8Array(cellCount * 4 * 4)
  const foregroundDataView = new DataView(foregroundUint8.buffer)
  const backgroundUint8 = new Uint8Array(cellCount * 4 * 4)
  const backgroundDataView = new DataView(backgroundUint8.buffer)

  g.array = {
    columns,
    lines,
    positions,
    index,
    texture,
    foregroundUint8,
    foregroundDataView,
    backgroundUint8,
    backgroundDataView
  }
}

const checkGlSizeChanged = (g: GlContext, columns: number, lines: number): boolean => (
  g.array?.columns !== columns || g.array.lines !== lines
)

const setGlBounds = (g: GlContext, renderBounds: RenderBounds): void => {
  if (g.array == null) {
    throw new Error('setGlBounds on null GlContext.array')
  }

  const { columns, lines } = g.array

  // Init the positions buffer
  const fontWidth = Math.floor((renderBounds.frameWidth - 2 * renderBounds.xOrigin) / columns + 0.5)
  const fontHeight = Math.floor((renderBounds.frameHeight - 2 * renderBounds.yOrigin) / lines + 0.5)
  const [dx, dy] = [
    2 * fontWidth / renderBounds.frameWidth,
    -2 * fontHeight / renderBounds.frameHeight
  ]

  let i = 0
  let j = 0
  let k = 0
  for (let y = 0; y < lines; y++) {
    for (let x = 0; x < columns; x++) {
      const [cx, cy] = [
        interpolate((x * fontWidth + renderBounds.xOrigin), renderBounds.frameWidth),
        -interpolate((y * fontHeight + renderBounds.yOrigin), renderBounds.frameHeight)
      ]

      // Top-left
      g.array.positions[i++] = cx
      g.array.positions[i++] = cy

      // Top-right
      g.array.positions[i++] = cx + dx
      g.array.positions[i++] = cy

      // Bottom-right
      g.array.positions[i++] = cx + dx
      g.array.positions[i++] = cy + dy

      // Bottom-left
      g.array.positions[i++] = cx
      g.array.positions[i++] = cy + dy

      g.array.index[j++] = k + 0
      g.array.index[j++] = k + 1
      g.array.index[j++] = k + 2
      g.array.index[j++] = k + 0
      g.array.index[j++] = k + 2
      g.array.index[j++] = k + 3

      k += 4
    }
  }

  g.pixelSize = {
    width: renderBounds.frameWidth,
    height: renderBounds.frameHeight
  }
}

const setGlContextChar = (g: GlContext, charCode: number, color: number, index: number): void => {
  if (g.array == null) {
    throw new Error('setGlContextChar on null GlContext.array')
  }

  const textureX = charCode % 16
  const textureY = (charCode / 16) | 0
  const textureArrayIndex = 8 * index
  g.array.texture[textureArrayIndex + 0] = textureX
  g.array.texture[textureArrayIndex + 1] = textureY
  g.array.texture[textureArrayIndex + 2] = textureX + 1
  g.array.texture[textureArrayIndex + 3] = textureY
  g.array.texture[textureArrayIndex + 4] = textureX + 1
  g.array.texture[textureArrayIndex + 5] = textureY + 1
  g.array.texture[textureArrayIndex + 6] = textureX
  g.array.texture[textureArrayIndex + 7] = textureY + 1

  try {
    for (let i = 0, colorArrayIndex = 16 * index; i < 4; i++) {
      g.array.foregroundDataView.setUint32(colorArrayIndex, color, false)
      g.array.backgroundDataView.setUint32(colorArrayIndex, AifBackground, false)
      colorArrayIndex += 4
    }
  } catch { }
}

const renderGlContext = (g: GlContext, onBuffer: WebGLBuffer | null): void => {
  if (g.array == null) {
    throw new Error('renderGlContext on null GlContext.array')
  }
  if (g.pixelSize == null) {
    throw new Error('renderGlContext on null GlContext.pixelSize')
  }

  const { gl } = g
  gl.clearColor(
    (AifBackground >>> 24 & 0xff) / 255 * 2 - 1, (AifBackground >>> 16 & 0xff) / 255 * 2 - 1,
    (AifBackground >>> 8 & 0xff) / 255 * 2 - 1, (AifBackground >>> 0 & 0xff) / 255 * 2 - 1
  )
  gl.clearDepth(1.0)
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)

  gl.bindFramebuffer(gl.FRAMEBUFFER, onBuffer)
  gl.viewport(0, 0, g.pixelSize.width, g.pixelSize.height)

  const cellCount = g.array.columns * g.array.lines
  const oneCycleCells = 12800

  for (let i = 0; i < cellCount; i += oneCycleCells) {
    // Tell WebGL how to pull out the positions from the position
    // buffer into the vertexPosition attribute
    {
      const numComponents = 2
      const type = gl.FLOAT
      const normalize = false
      const stride = 0
      const offset = 0
      gl.bindBuffer(gl.ARRAY_BUFFER, g.positionBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, g.array.positions.slice(8 * i), gl.STATIC_DRAW)
      gl.vertexAttribPointer(g.positionAttribLocation, numComponents, type, normalize, stride, offset)
    }

    // Tell WebGL how to pull out the texture coordinates from
    // the texture coordinate buffer into the textureCoord attribute.
    {
      const numComponents = 2
      const type = gl.FLOAT
      const normalize = false
      const stride = 0
      const offset = 0
      gl.bindBuffer(gl.ARRAY_BUFFER, g.textureBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, g.array.texture.slice(8 * i), gl.DYNAMIC_DRAW)
      gl.vertexAttribPointer(g.textureAttribLocation, numComponents, type, normalize, stride, offset)
    }

    // Foreground color
    {
      const numComponents = 4
      const type = gl.UNSIGNED_BYTE
      const normalize = true
      const stride = 0
      const offset = 0
      gl.bindBuffer(gl.ARRAY_BUFFER, g.foregroundBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, g.array.foregroundUint8.slice(16 * i), gl.DYNAMIC_DRAW)
      gl.vertexAttribPointer(g.fgColorAttribLocation, numComponents, type, normalize, stride, offset)
    }

    // Background color
    {
      const numComponents = 4
      const type = gl.UNSIGNED_BYTE
      const normalize = true
      const stride = 0
      const offset = 0
      gl.bindBuffer(gl.ARRAY_BUFFER, g.backgroundBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, g.array.backgroundUint8.slice(16 * i), gl.DYNAMIC_DRAW)
      gl.vertexAttribPointer(g.bgColorAttribLocation, numComponents, type, normalize, stride, offset)
    }

    // Tell WebGL which indices to use to index the vertices
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, g.indexBuffer)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, g.array.index, gl.STATIC_DRAW)

    // Tell WebGL to use our program when drawing
    gl.useProgram(g.program)

    // Tell WebGL we want to affect texture unit 0
    gl.activeTexture(gl.TEXTURE0)

    // Bind the texture to texture unit 0
    gl.bindTexture(gl.TEXTURE_2D, g.texture)

    // Tell the shader we bound the texture to texture unit 0
    {
      const vertexCount = Math.min(oneCycleCells, cellCount - i) * 6
      const type = gl.UNSIGNED_SHORT
      const offset = 0
      gl.drawElements(gl.TRIANGLES, vertexCount, type, offset)
    }
  }
}

export {
  initGlContext,
  buildShader,
  checkGlSizeChanged,
  setGlBounds,
  reallocGlBuffer,
  setGlContextChar,
  renderGlContext
}
