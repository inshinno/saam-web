import { ImageFrameSizes } from '.'
import { AIF, aifGetBuf } from './aif'
import { aifFallback, FG_COLOR, FONT, RESIZE_THRESHOLD } from './constant'
import { CRT_PIXEL_SCALE } from './crt/constant'
import { CRTEffectContext, getCrtRenderBuffer, initCrtGlContext, renderCrtGlContext, setCrtGlBounds } from './crt/glContext'
import {
  checkGlSizeChanged, GlContext,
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
  columns: number, lines: number,
  fontWidth: number, fontHeight: number,
  viewportRatio: number, fitCover: boolean, pixelScale: number
): RenderBounds => {
  const [frameW, frameH] = [
    columns * fontWidth * pixelScale, lines * fontHeight * pixelScale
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
  const downScale = priorSize > maxSize
    ? Math.pow(0.5, Math.ceil(Math.log2(priorSize / maxSize)))
    : 1

  return {
    xOrigin: xOrigin * downScale,
    yOrigin: yOrigin * downScale,
    frameWidth: frameWidth * downScale,
    frameHeight: frameHeight * downScale
  }
}

const aifFlushAll = (g: GlContext, aif: AIF): void => {
  const buf = aifGetBuf(aif)

  if (aif.isMonochrome) {
    buf.forEach((value: number, index: number) => {
      setGlContextChar(g, value & 0xff, FG_COLOR, index)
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
  onScreenAif: AIF
  onScreenAspectRatio: number
  onScreenFitCover: boolean
  onScreenCrtOn: boolean
  needNewBounds: boolean
  checkedClientWidth: number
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
  onScreenAif: aifFallback,
  checkedClientWidth: 0,
  onScreenAspectRatio: 0,
  onScreenFitCover: false,
  onScreenCrtOn: false,
  needNewBounds: false,
  canvas: null
}

const worker = (workerData: WorkerData): WorkerData => {
  const {
    onScreenAif: aif, canvas, checkedClientWidth: onScreenPixelWidth, onScreenAspectRatio
  } = workerData
  if (canvas == null) return workerData

  const startTime = performance.now()

  const { node: c, glContext } = canvas

  if (workerData.onScreenCrtOn && canvas.crtContext == null) {
    canvas.crtContext = initCrtGlContext(glContext)
    workerData.needNewBounds = true
  }

  const canvasAspectRatio = (
    c.getBoundingClientRect().width / c.getBoundingClientRect().height
  )
  const aspectRatioChanged = (
    Math.abs(canvasAspectRatio - onScreenAspectRatio) > RESIZE_THRESHOLD
  )

  let renderBounds: RenderBounds | null = null

  const { width: w, height: h } = aif

  if (
    workerData.needNewBounds || aspectRatioChanged ||
    checkGlSizeChanged(glContext, w, h)
  ) {
    reallocGlBuffer(glContext, w, h)

    renderBounds = calcRenderBounds(
      w, h, FONT.width, FONT.height, canvasAspectRatio,
      workerData.onScreenFitCover,
      workerData.onScreenCrtOn ? CRT_PIXEL_SCALE : 1
    );

    [c.width, c.height] = [renderBounds.frameWidth, renderBounds.frameHeight]
    setGlBounds(glContext, renderBounds)

    if (canvas.crtContext != null) {
      setCrtGlBounds(glContext, canvas.crtContext)
    }

    workerData.onResize?.({
      xPadding: renderBounds.xOrigin / renderBounds.frameWidth * c.offsetWidth,
      yPadding: renderBounds.yOrigin / renderBounds.frameHeight * c.offsetHeight,
      viewportWidth: c.offsetWidth,
      viewportHeight: c.offsetHeight,
      columns: w,
      lines: h
    })
  } else if (onScreenPixelWidth !== c.offsetWidth) {
    const { width: w, height: h } = aif

    renderBounds = calcRenderBounds(
      w, h, FONT.width, FONT.height, canvasAspectRatio,
      workerData.onScreenFitCover,
      workerData.onScreenCrtOn ? CRT_PIXEL_SCALE : 1
    )

    workerData.onResize?.({
      xPadding: renderBounds.xOrigin / renderBounds.frameWidth * c.offsetWidth,
      yPadding: renderBounds.yOrigin / renderBounds.frameHeight * c.offsetHeight,
      viewportWidth: c.offsetWidth,
      viewportHeight: c.offsetHeight,
      columns: w,
      lines: h
    })
  }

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

  workerData.renderTimer?.(performance.now() - startTime)
  return {
    ...workerData,
    ...(
      renderBounds != null
        ? { onScreenAspectRatio: renderBounds.frameWidth / renderBounds.frameHeight }
        : {}
    ),
    checkedClientWidth: c.offsetWidth,
    needNewBounds: false
  }
}

export { EMPTY_WORKER_DATA, worker }
