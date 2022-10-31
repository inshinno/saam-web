const zoomLimits = [900, 240000]

export interface SizeType {
  width: number
  height: number
}

export type SizeChangerType = (f: (oldScreenSize: SizeType) => SizeType) => void

const zoomOutEnabled = (lines: number, columns: number): boolean => (
  (lines - 16) * (columns - 5) > zoomLimits[0]
)

const zoomInEnabled = (lines: number, columns: number, isMonochrome: boolean): boolean => (
  (lines + 16) * (columns + 5) * (isMonochrome ? 1 : 4) < zoomLimits[1]
)

const zoomOut = (sizeChanger?: SizeChangerType): void => {
  sizeChanger?.(
    ({ width: w, height: h }) => ({ width: w - 16, height: h - 10 })
  )
}

const zoomIn = (sizeChanger?: SizeChangerType): void => {
  sizeChanger?.(
    ({ width: w, height: h }) => ({ width: w + 16, height: h + 10 })
  )
}

const colorOnSwitch = (
  val: boolean, setColorOn: (val: boolean) => void,
  aifInfo: { width: number, height: number } | undefined,
  sizeChanger?: SizeChangerType
): void => {
  setColorOn(val)
  if (aifInfo != null && !zoomInEnabled(aifInfo.width, aifInfo.height, val)) {
    sizeChanger?.(
      ({ width: w, height: h }) => {
        const x = Math.sqrt(zoomLimits[1] / (w * h))
        return ({ width: Math.floor(w * x), height: Math.floor(h * x) })
      }
    )
  }
}

export { zoomIn, zoomOut, zoomInEnabled, zoomOutEnabled, colorOnSwitch }
