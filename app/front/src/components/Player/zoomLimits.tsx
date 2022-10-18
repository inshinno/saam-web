import { AIF } from '../ImageFrame/aif'

const zoomLimits = [900, 240000]

export interface SizeType {
  width: number
  height: number
}

export type SizeChangerType = (f: (oldScreenSize: SizeType) => SizeType) => void

const zoomOutEnabled = (aif: AIF | null): boolean => (
  aif == null
    ? false
    : (aif.width - 16) * (aif.height - 10) > zoomLimits[0]
)

const zoomInEnabled = (aif: AIF | null, isMonochrome = (aif != null) ? aif.isMonochrome : false): boolean => (
  aif == null
    ? false
    : (aif.width + 16) * (aif.height + 10) * (isMonochrome ? 1 : 4) < zoomLimits[1]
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
  aif: AIF | null, sizeChanger?: SizeChangerType
): void => {
  setColorOn(val)
  if (!zoomInEnabled(aif, val)) {
    sizeChanger?.(
      ({ width: w, height: h }) => {
        const x = Math.sqrt(zoomLimits[1] / (w * h))
        return ({ width: Math.floor(w * x), height: Math.floor(h * x) })
      }
    )
  }
}

export { zoomIn, zoomOut, zoomInEnabled, zoomOutEnabled, colorOnSwitch }
