import { type ImageFrameSizes } from '.'
import { type AIF, aifGetBuf } from './aif'
import { AifFallback, AifFont, AifForeground, ResizeThreshold } from './constant'
import { CRTPixelScale } from './crt/constant'
import {
  type CRTEffectContext, getCrtRenderBuffer,
  initCrtGlContext, renderCrtGlContext,
  setCrtGlBounds
} from './crt/glContext'
import {
  checkGlSizeChanged, type GlContext,
  reallocGlBuffer, renderGlContext,
  setGlBounds, setGlContextChar
} from './glContext'

export interface RenderBounds {
  xOrigin: number
  yOrigin: number
  frameWidth: number
  frameHeight: number
}

const calcRenderBounds = (
  columns: number, lines: number, fontWidth: number, fontHeight: number,
  viewportRatio: number, upscaleFactor: number, fitCover: boolean
): RenderBounds => {
  const [frameW, frameH] = [
    columns * fontWidth * upscaleFactor,
    lines * fontHeight * upscaleFactor
  ]
  const frameRatio = frameW / frameH

  const xOrigin = ((viewportRatio < frameRatio) === fitCover)
    ? ((viewportRatio - frameRatio) / 2 * frameH) | 0
    : 0
  const yOrigin = ((viewportRatio > frameRatio) === fitCover)
    ? ((1 / viewportRatio - 1 / frameRatio) / 2 * frameW) | 0
    : 0

  const frameWidth = frameW + 2 * xOrigin
  const frameHeight = frameH + 2 * yOrigin

  const maxSize = 4096
  const priorSize = Math.max(frameWidth, frameHeight)
  const downscaleFactor = priorSize > maxSize
    ? Math.pow(0.5, Math.ceil(Math.log2(priorSize / maxSize)))
    : 1

  return {
    xOrigin: xOrigin * downscaleFactor,
    yOrigin: yOrigin * downscaleFactor,
    frameWidth: frameWidth * downscaleFactor,
    frameHeight: frameHeight * downscaleFactor
  }
}

const aifFlushAll = (g: GlContext, aif: AIF): void => {
  const buf = aifGetBuf(aif)

  if (aif.isMonochrome) {
    buf.forEach((value: number, index: number) => {
      setGlContextChar(g, value & 0xff, AifForeground, index)
    })
  } else {
    buf.forEach((value: number, index: number) => {
      setGlContextChar(
        g, value >>> 24,
        ((value >>> 16 & 0xff) | (value & 0xff00) | (value << 16)) << 8,
        index
      )
    })
  }
}

export interface WorkerData {
  processed: boolean
  onScreenAif: AIF
  onScreenAspectRatio: number
  onScreenUpscaleFactor: number
  onScreenFitCover: boolean
  onScreenCrtOn: boolean
  needNewBounds: boolean
  resized: boolean
  aifUpdated: boolean
  canvas: {
    node: HTMLCanvasElement
    resizeObserver: ResizeObserver
    glContext: GlContext
    crtContext: CRTEffectContext | null
  } | null
  renderTimer?: (ms: number) => void
  onResize?: (s: ImageFrameSizes) => void
}

const EMPTY_WORKER_DATA: WorkerData = {
  processed: true,
  onScreenAif: AifFallback,
  onScreenAspectRatio: 0,
  onScreenUpscaleFactor: 0,
  onScreenFitCover: false,
  onScreenCrtOn: false,
  needNewBounds: false,
  resized: false,
  aifUpdated: false,
  canvas: null
}

const canvasWorker = (workerData: WorkerData): WorkerData => {
  const {
    onScreenAif: aif, canvas,
    needNewBounds, aifUpdated, resized
  } = workerData
  if (canvas == null) return workerData

  const startTime = performance.now()

  const { node: c, glContext } = canvas
  const { width: w, height: h } = aif

  if (workerData.onScreenCrtOn && canvas.crtContext == null) {
    canvas.crtContext = initCrtGlContext(glContext)
  }

  const canvasAspectRatio = c.offsetWidth / c.offsetHeight
  const upscaleFactor = (
    Math.max(1, Math.floor(c.offsetWidth / (w * AifFont.width))) *
    (workerData.onScreenCrtOn ? CRTPixelScale : 1)
  )

  const aspectRatioChanged = (
    resized &&
    Math.abs(canvasAspectRatio - workerData.onScreenAspectRatio) > ResizeThreshold
  )
  const upscaleFactorChanged = (
    workerData.onScreenUpscaleFactor !== upscaleFactor
  )
  const glSizeChanged = checkGlSizeChanged(glContext, w, h)

  const sizeChanged = (
    needNewBounds || glSizeChanged || aspectRatioChanged || upscaleFactorChanged
  )

  let renderBounds: RenderBounds | undefined

  if (sizeChanged || resized) {
    const r = calcRenderBounds(
      w, h, AifFont.width, AifFont.height,
      canvasAspectRatio, upscaleFactor, workerData.onScreenFitCover
    )
    renderBounds = r

    if (sizeChanged) {
      reallocGlBuffer(glContext, w, h);

      [c.width, c.height] = [r.frameWidth, r.frameHeight]
      setGlBounds(glContext, r)

      if (canvas.crtContext != null) {
        setCrtGlBounds(glContext, canvas.crtContext)
      }
    }

    setTimeout(() => {
      workerData.onResize?.({
        xPadding: r.xOrigin / r.frameWidth * c.offsetWidth,
        yPadding: r.yOrigin / r.frameHeight * c.offsetHeight,
        viewportWidth: c.offsetWidth,
        viewportHeight: c.offsetHeight,
        columns: w,
        lines: h
      })
    }, 0)
  }

  if (!(resized && !sizeChanged && !aifUpdated)) {
    aifFlushAll(glContext, aif)

    if (workerData.onScreenCrtOn) {
      if (canvas.crtContext == null) {
        throw new Error('renderGlContext on null CrtEffectContext')
      }

      renderGlContext(glContext, getCrtRenderBuffer(canvas.crtContext))
      renderCrtGlContext(canvas.glContext, canvas.crtContext)
    } else {
      renderGlContext(glContext, null)
    }
  }

  workerData.renderTimer?.(performance.now() - startTime)
  return {
    ...workerData,
    ...(
      renderBounds != null
        ? { onScreenAspectRatio: renderBounds.frameWidth / renderBounds.frameHeight }
        : {}
    ),
    onScreenUpscaleFactor: upscaleFactor,
    processed: true,
    needNewBounds: false,
    resized: false,
    aifUpdated: false
  }
}

export { EMPTY_WORKER_DATA, canvasWorker }
