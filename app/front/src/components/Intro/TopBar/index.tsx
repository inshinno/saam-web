import React, { type ReactNode, useEffect, useState } from 'react'

import { Divider, Space, Tooltip, Typography } from 'antd'
import { Trans } from 'next-i18next'

import ChannelButton from '../../ChannelMenu/ChannelButton'
import Animate18 from '../Animate18'
import CoverImageInfo from '../coverImageInfo.json'

import styles from './index.module.scss'

const { Title, Paragraph, Text } = Typography

const TopBar: React.FC = () => {
  const AntdHomepageLink: React.FC<{ children: ReactNode }> = ({ children }) => (
    <a href="https://ant.design" rel="noreferer noreferrer" target="_blank">
      <Tooltip placement="bottom" title={
        <span>
          <Trans ns="intro">“The world&rsquo;s second most popular React UI Framework,” according to its homepage</Trans>
        </span>
      }>
        {children}
      </Tooltip>
    </a>
  )

  const useMediaQuery = (query: string): boolean => {
    const [matches, setMatches] = useState(false)

    useEffect(() => {
      const media = window.matchMedia(query)
      if (media.matches !== matches) {
        setMatches(media.matches)
      }
      const listener = (): void => { setMatches(media.matches) }
      window.addEventListener('resize', listener)
      return () => { window.removeEventListener('resize', listener) }
    }, [matches, query])

    return matches
  }

  const isSmall = useMediaQuery('(max-width: 768px)')
  return (
    <>
      <Animate18 className={styles.animate18} />
      <Typography className={styles.introTypography}>
        <ChannelButton className={styles.channelButton} />
        <Title className={styles.introTitle}>
          <Trans ns="intro"><Text strong>Digital</Text> Imagination📺</Trans>
        </Title>
        <Paragraph>
          {isSmall
            ? <Trans ns="intro">A list of all uploaded video clips is in the drawer above, ready for playback. </Trans>
            : <Trans ns="intro">A list of all uploaded video clips is in the right drawer, ready for playback. </Trans>
          }
        </Paragraph>
        <Paragraph>
          <Text type="secondary"><small>
            <Space
              className={styles.smallLinks}
              split={<Divider type="vertical" />}
              wrap
            >
              <Trans
                ns="intro"
                defaults="Cover image <fromLink>from {{source}}</fromLink>"
                values={{ source: CoverImageInfo.source }}
                components={{
                  fromLink: (
                    <a
                      href={CoverImageInfo.link}
                      rel="noreferer noreferrer"
                      target="_blank"
                    />
                  )
                }}
              />
              <Trans ns="intro">LibreJS compliance</Trans>
              <Trans ns="intro">Made with <AntdHomepageLink>Ant Design</AntdHomepageLink></Trans>
            </Space>
          </small></Text>
        </Paragraph>
      </Typography>
    </>
  )
}

export default TopBar
