const AifFont = {
  path: '/ax/saam/texture/ibm_vga_8x16.webp',
  width: 8,
  height: 16
}

const AifForeground = 0xeeeeee00
const AifBackground = 0x1f243000

const ResizeThreshold = 0.001

const AifFallback = {
  width: 40,
  height: 15,
  isMonochrome: true,
  data: new Uint8ClampedArray((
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
  ).split('').map(t => t.charCodeAt(0))).buffer
}

export { AifFont, AifForeground, AifBackground, ResizeThreshold, AifFallback }
