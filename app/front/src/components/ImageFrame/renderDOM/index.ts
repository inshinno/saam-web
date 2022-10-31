// const aifAsHTML = (aif: ArrayBuffer, dom: HTMLElement): void => {
//   dom.innerHTML = ''

//   const buf = new Uint8Array(aif); const len = aif.byteLength
//   const width = buf[1] * 256 + buf[0]
//   const space = ' '.charCodeAt(0)

//   let lastText: string = ''
//   let lastSpan: HTMLSpanElement = document.createElement('span')
//   let i = 4

//   dom.appendChild(lastSpan)
//   lastSpan.style.color = `#${buf[i].toString(16)}${buf[i + 1].toString(16)}${buf[i + 2].toString(16)}`

//   const resetSpan = (i: number): void => {
//     lastText = ''
//     lastSpan = document.createElement('span')
//     dom.appendChild(lastSpan)
//     lastSpan.style.color = `#${buf[i].toString(16)}${buf[i + 1].toString(16)}${buf[i + 2].toString(16)}`
//   }

//   [buf[0], buf[1], buf[2]] = [buf[4], buf[5], buf[6]]

//   for (let wrap = 4 + 4 * width; i < len; i += 4) {
//     if (i >= wrap) {
//       wrap += 4 * width
//       dom.appendChild(document.createElement('br'))

//       lastSpan.innerText = lastText
//       resetSpan(i)
//     } else if (
//       buf[i + 3] !== space && (
//         buf[i] !== buf[i - 4] || buf[i + 1] !== buf[i - 3] || buf[i + 2] !== buf[i - 2]
//       )
//     ) {
//       lastSpan.innerText = lastText
//       resetSpan(i)
//     }

//     lastText += String.fromCharCode(buf[i + 3])
//   }

//   lastSpan.innerText = lastText
// }

import { AIF } from '../aif'

const svgNS = 'http://www.w3.org/2000/svg'

const monochromeAifAsTxt = (aif: AIF): string => {
  if (!aif.isMonochrome) return ''

  return String.fromCharCode
    .apply(null, new Uint8Array(aif.data))
    .match(new RegExp(`(.{1,${aif.width}})`, 'g'))
    .join('\n')
}

const colorAifToSVG = (aif: AIF, svg: HTMLElement): void => {
  if (aif.isMonochrome) return

  const doc = svg.ownerDocument
  const text = doc.createElementNS(svgNS, 'text')

  const { width, height, data } = aif
  const buf = new Uint8Array(data)
  const space = ' '.charCodeAt(0)

  svg.innerHTML = ''
  svg.setAttribute('version', '1.1')
  svg.setAttribute('viewBox', `0 2 ${(6.54778 * width).toFixed(2)} ${12 * height + 2}`)
  svg.setAttribute('width', '100%')
  svg.setAttribute('height', '100%')
  svg.setAttribute('preserveAspectRatio', 'xMidYMid meet')
  svg.setAttribute('style', 'background-color:#1F2430')
  svg.appendChild(text)
  text.setAttribute('font-family', '"Nouveau IBM",monospace')
  text.setAttribute('font-size', '12px')
  text.setAttribute('style', 'white-space:pre')

  let lastText: string = ''
  let lastSpan: Element | undefined
  let i = 0

  const resetSpan = (i: number, x: number): void => {
    lastText = ''
    lastSpan = document.createElementNS(svgNS, 'tspan')
    text.appendChild(lastSpan)
    lastSpan.setAttribute(
      'fill',
      `#${buf[i].toString(16)}${buf[i + 1].toString(16)}${buf[i + 2].toString(16)}`
    )
    lastSpan?.setAttribute('x', x.toString())
  }

  const resetSpanWrap = (i: number, y: number): void => {
    resetSpan(i, 0)
    lastSpan?.setAttribute('y', y.toString())
  }

  for (let wrap = 0, x = 0, y = 0; i < buf.length; i += 4, x += 6.54778) {
    if (i >= wrap) {
      wrap += 4 * width
      x = 0
      y += 12

      if (lastSpan != null) lastSpan.textContent = lastText
      resetSpanWrap(i, y)
    } else if (
      buf[i + 3] !== space && (
        buf[i] !== buf[i - 4] || buf[i + 1] !== buf[i - 3] || buf[i + 2] !== buf[i - 2]
      )
    ) {
      if (lastSpan != null) lastSpan.textContent = lastText
      resetSpan(i, x)
    }

    lastText += String.fromCharCode(buf[i + 3])
  }

  if (lastSpan != null) lastSpan.textContent = lastText
}

const colorAifAsSVGDocument = (aif: AIF): XMLDocument => {
  const svgDocument = document.implementation.createDocument(svgNS, 'svg')
  colorAifToSVG(aif, svgDocument.documentElement)
  return svgDocument
}

const registerAifForSVGSaver = (aif: AIF): () => void => {
  if (globalThis.window == null) return () => undefined

  const makeSaver = (
    blob: Blob, fileName: string
  ) => () => {
    const eleLink = document.createElement('a')
    eleLink.download = fileName
    eleLink.style.display = 'none'
    eleLink.href = URL.createObjectURL(blob)

    document.body.appendChild(eleLink)
    eleLink.click()
    document.body.removeChild(eleLink)
  }

  if (aif.isMonochrome) {
    (window as any).saveAif = (
      aif.isMonochrome
        ? makeSaver(
          new Blob([monochromeAifAsTxt(aif)]),
          'animation-image-frame.txt'
        )
        : makeSaver(
          new Blob([
            new XMLSerializer().serializeToString(
              colorAifAsSVGDocument(aif)
            )
          ]),
          'animation-image-frame.svg'
        )
    )
  }

  return () => { (window as any).saveAif = undefined }
}

export { monochromeAifAsTxt, colorAifToSVG, registerAifForSVGSaver }
