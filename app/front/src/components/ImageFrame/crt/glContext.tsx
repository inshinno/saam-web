import { buildShader, GlContext } from '../glContext'
import { CRT_OPTIONS } from './constant'
import { CRT_VERTEX_SHADER_SOURCE, CRT_FRAGMENT_SHADER_SOURCE } from './glsl'

export interface CRTEffectContext {
  crtProgram: WebGLProgram
  crtBlurLocation: WebGLUniformLocation
  crtCurvatureLocation: WebGLUniformLocation
  crtChromaLocation: WebGLUniformLocation
  crtScanlineWidthLocation: WebGLUniformLocation
  crtScanlineIntensityLocation: WebGLUniformLocation
  crtVignetteLocation: WebGLUniformLocation
  crtPositionLocation: number
  crtTexCoordLocation: number
  crtPositionBuffer: WebGLBuffer
  crtTexCoordBuffer: WebGLBuffer
  frameBufferTexture: WebGLTexture
  frameBuffer: WebGLFramebuffer
}

const initCrtGlContext = (mainContext: GlContext): CRTEffectContext => {
  const gl = mainContext.gl

  const crtProgram = gl.createProgram() as WebGLProgram
  gl.attachShader(crtProgram, buildShader(gl, gl.VERTEX_SHADER, CRT_VERTEX_SHADER_SOURCE))
  gl.attachShader(crtProgram, buildShader(gl, gl.FRAGMENT_SHADER, CRT_FRAGMENT_SHADER_SOURCE))
  gl.linkProgram(crtProgram)
  gl.useProgram(crtProgram)

  const crtBlurLocation = gl.getUniformLocation(crtProgram, 'u_blur') as WebGLUniformLocation
  const crtCurvatureLocation = gl.getUniformLocation(crtProgram, 'u_curvature') as WebGLUniformLocation
  const crtChromaLocation = gl.getUniformLocation(crtProgram, 'u_chroma') as WebGLUniformLocation
  const crtScanlineWidthLocation = gl.getUniformLocation(crtProgram, 'u_scanlineWidth') as WebGLUniformLocation
  const crtScanlineIntensityLocation = gl.getUniformLocation(
    crtProgram,
    'u_scanlineIntensity'
  ) as WebGLUniformLocation
  const crtVignetteLocation = gl.getUniformLocation(crtProgram, 'u_vignette') as WebGLUniformLocation

  const crtPositionLocation = gl.getAttribLocation(crtProgram, 'a_position')
  const crtPositionBuffer = gl.createBuffer() as WebGLBuffer
  gl.bindBuffer(gl.ARRAY_BUFFER, crtPositionBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(crtPositionLocation)
  gl.vertexAttribPointer(crtPositionLocation, 2, gl.FLOAT, false, 0, 0)

  const crtTexCoordLocation = gl.getAttribLocation(crtProgram, 'a_texCoord')
  const crtTexCoordBuffer = gl.createBuffer() as WebGLBuffer
  gl.bindBuffer(gl.ARRAY_BUFFER, crtTexCoordBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(crtTexCoordLocation)
  gl.vertexAttribPointer(crtTexCoordLocation, 2, gl.FLOAT, false, 0, 0)

  // Init the frame buffer
  const frameBufferTexture = gl.createTexture() as WebGLTexture
  const frameBuffer = gl.createFramebuffer() as WebGLFramebuffer

  return {
    crtProgram,
    crtBlurLocation,
    crtCurvatureLocation,
    crtChromaLocation,
    crtScanlineWidthLocation,
    crtScanlineIntensityLocation,
    crtVignetteLocation,
    crtPositionLocation,
    crtTexCoordLocation,
    crtPositionBuffer,
    crtTexCoordBuffer,
    frameBufferTexture,
    frameBuffer
  }
}

const setCrtGlBounds = (mainContext: GlContext, g: CRTEffectContext): void => {
  if (mainContext.pixelSize == null) {
    throw new Error('setCrtGlBounds on null GlContext.pixelSize')
  }

  const gl = mainContext.gl
  const { width: pixelWidth, height: pixelHeight } = mainContext.pixelSize

  gl.bindTexture(gl.TEXTURE_2D, g.frameBufferTexture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pixelWidth, pixelHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.bindFramebuffer(gl.FRAMEBUFFER, g.frameBuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, g.frameBufferTexture, 0)
}

const getCrtRenderBuffer = (g: CRTEffectContext): WebGLBuffer => g.frameBuffer

const renderCrtGlContext = (mainContext: GlContext, g: CRTEffectContext): void => {
  if (mainContext.array == null) {
    throw new Error('renderCrtGlContext on null GlContext.array')
  }
  if (mainContext.pixelSize == null) {
    throw new Error('renderCrtGlContext on null GlContext.pixelSize')
  }

  const gl = mainContext.gl
  const { width: pixelWidth, height: pixelHeight } = mainContext.pixelSize

  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.viewport(0, 0, pixelWidth, pixelHeight)
  gl.useProgram(g.crtProgram)
  gl.uniform1f(g.crtBlurLocation, CRT_OPTIONS.blur)
  gl.uniform1f(g.crtCurvatureLocation, CRT_OPTIONS.curvature)
  gl.uniform1f(g.crtChromaLocation, CRT_OPTIONS.chroma)
  gl.uniform1f(g.crtVignetteLocation, CRT_OPTIONS.vignette)
  gl.uniform1f(g.crtScanlineWidthLocation, CRT_OPTIONS.scanlineWidth)
  gl.uniform1f(g.crtScanlineIntensityLocation, CRT_OPTIONS.scanlineIntensity)
  gl.bindBuffer(gl.ARRAY_BUFFER, g.crtPositionBuffer)
  gl.vertexAttribPointer(g.crtPositionLocation, 2, gl.FLOAT, false, 0, 0)
  gl.bindBuffer(gl.ARRAY_BUFFER, g.crtTexCoordBuffer)
  gl.vertexAttribPointer(g.crtTexCoordLocation, 2, gl.FLOAT, false, 0, 0)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, g.frameBufferTexture)
  gl.drawArrays(gl.TRIANGLES, 0, 6)
}

export {
  initCrtGlContext,
  setCrtGlBounds,
  getCrtRenderBuffer,
  renderCrtGlContext
}
