import fontData from './terminal14'

const AifFont = {
  path: fontData,
  // path: '/ax/saam/terminal8x14_gs_ro.png',
  width: 14,
  height: 28
}

const AifForeground = 0xeeeeee00
const AifBackground = 0x1f243000

const ResizeThreshold = 0.001

const AifFallback = {
  width: 40,
  height: 15,
  isMonochrome: true,
  data: new Uint8Array((
    '                                        ' +
    '                                        ' +
    '                                        ' +
    '                 |>                     ' +
    '                                        ' +
    '                                        ' +
    '            ^ ^             |>          ' +
    '           ( . .)                       ' +
    '          ~ ready ~                     ' +
    '                                        ' +
    '                                        ' +
    '                                        ' +
    '                                        ' +
    '                                        ' +
    '                                        '
  ).split('').map(t => t.charCodeAt(0) & 255)).buffer
}

export { AifFont, AifForeground, AifBackground, ResizeThreshold, AifFallback }
