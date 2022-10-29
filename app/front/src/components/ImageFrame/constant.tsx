import fontData from './terminal14'

const FONT = {
  path: fontData,
  // path: '/ax/saam/terminal8x14_gs_ro.png',
  width: 14,
  height: 28
}

const FG_COLOR = 0xeeeeee00
const BG_COLOR = 0x1f243000

const RESIZE_THRESHOLD = 0.001

const aifFallback = {
  width: 21,
  height: 21,
  isMonochrome: true,
  data: new Uint8Array((
    '                     ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '       |>            ' +
    '                     ' +
    '                     ' +
    '   ^ ^            |> ' +
    '  ( . .)             ' +
    ' ~ ready ~           ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '                     ' +
    '                     '
  ).split('').map(t => t.charCodeAt(0) & 255)).buffer
}

export { FONT, FG_COLOR, BG_COLOR, RESIZE_THRESHOLD, aifFallback }
