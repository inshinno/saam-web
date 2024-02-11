import React, { useMemo } from 'react'

import { type ImageFrameSizes } from '../../ImageFrame'

import styles from './index.module.scss'

interface SubtitleBoxProps {
  visible: boolean
  canvasSizes: ImageFrameSizes
  crtEffectOn: boolean
  children: string | undefined
}

const SubtitleBox: React.FC<SubtitleBoxProps> = ({
  visible, canvasSizes, crtEffectOn, children
}) => {
  if (children == null) return <></>
  children = children.trim()

  const lineWrap = children.includes('\n') // up to one line wrap

  const [textHeight, textBoxBottomOffset] = useMemo(() => {
    const { yPadding, viewportWidth, viewportHeight, lines } = canvasSizes

    const realFontHeight = (viewportHeight - 2 * yPadding) / lines

    const textHeight = (
      Math.round(Math.max(
        Math.min(viewportWidth / 14, (viewportHeight - 2 * yPadding) / 16, 42), 24
      ) / realFontHeight) * realFontHeight
    )

    const cellDiff = (
      yPadding - Math.floor(yPadding / realFontHeight) * realFontHeight
    )

    const textBoxBottomOffset = (
      Math.max(0, Math.floor((
        viewportHeight / 8 - cellDiff - textHeight * (lineWrap ? 2 : 1) / 2
      ) / realFontHeight) * realFontHeight) +
      cellDiff + (crtEffectOn ? 8 : 0)
    )

    return [textHeight, textBoxBottomOffset]
  }, [canvasSizes, crtEffectOn, lineWrap])

  return (
    visible
      ? (<div
        className={styles.subtitle}
        style={{
          bottom: textBoxBottomOffset,
          height: textHeight * (lineWrap ? 2 : 1),
          fontSize: `${textHeight * 0.66}px`,
          lineHeight: `${textHeight}px`
        }}
      >
        {
          lineWrap
            ? (
              <>
                {children.substring(0, children.indexOf('\n'))}
                <br />
                {children.substring(children.indexOf('\n') + 1)}
              </>
              )
            : children
        }
      </div>)
      : <></>
  )
}

export default SubtitleBox
