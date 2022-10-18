import React, { useMemo } from 'react'

import { ImageFrameSizes } from '../../ImageFrame'

import styles from './index.module.scss'

interface SubtitleBoxProps {
  visible: boolean
  canvasSizes: ImageFrameSizes
  children: string | undefined
}

const SubtitleBox: React.FC<SubtitleBoxProps> = ({
  visible, canvasSizes, children
}) => {
  if (children == null) return <></>
  children = children.trim()

  const lineWrap = children.includes('\n') // up to one line wrap

  const [textBoxHeight, textBoxBottomOffset] = useMemo(() => {
    const { yPadding, viewportWidth, viewportHeight, lines } = canvasSizes

    const realFontHeight = (viewportHeight - 2 * yPadding) / lines
    const cellAlignDiff = (
      Math.ceil(yPadding / realFontHeight) * realFontHeight - yPadding
    )

    const textBoxHeight = (
      Math.floor(Math.max(
        Math.min(viewportWidth / 14, viewportHeight / 16), 16
      ) * (lineWrap ? 2 : 1) / realFontHeight) * realFontHeight
    )
    const bottomMargin = (
      Math.max(0, Math.floor(
        (viewportHeight / 9 - textBoxHeight / 2) / realFontHeight
      ) * realFontHeight)
    )
    const textBoxBottomOffset = (
      cellAlignDiff + bottomMargin
    )

    return [textBoxHeight, textBoxBottomOffset]
  }, [canvasSizes, lineWrap])

  return (
    visible
      ? (<div
          className={styles.subtitle}
          style={{
            bottom: textBoxBottomOffset,
            height: textBoxHeight,
            fontSize: `${textBoxHeight * 0.66 / (lineWrap ? 2 : 1)}px`,
            lineHeight: `${textBoxHeight / (lineWrap ? 2 : 1)}px`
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
