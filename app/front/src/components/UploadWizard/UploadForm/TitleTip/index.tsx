import React from 'react'

import { Popover, Typography } from 'antd'
import { Tips } from '@icon-park/react'
import { Trans } from 'next-i18next'

import styles from './index.module.scss'

const TitleTip: React.FC = () => (
  <Trans ns="upload">
    Title <Popover
      content={
        <div className={styles.titleTip}>
          <Typography.Paragraph>
            <Trans ns="upload">
              The [ ] before or after the title acts as a tag.
            </Trans>
          </Typography.Paragraph>
          <Typography.Paragraph>
            <Trans ns="upload">
              In the example below, the title is Senbonzakura(千本桜), but since there are many videos of Senbonzakura, you can add the tags ‘ニコカラ’(Niconico Karaoke) and ‘off vocal’ to make the title easier to understand.
            </Trans>
          </Typography.Paragraph>
          <Typography.Text>
            <Trans ns="upload">
              Example: 【ニコカラ】千本桜【off vocal】
            </Trans>
          </Typography.Text>
        </div>
      }
      placement="bottomLeft"
      arrowPointAtCenter
    >
      <Tips className={styles.afterLabelIcon} />
    </Popover>
  </Trans>
)

export default TitleTip
