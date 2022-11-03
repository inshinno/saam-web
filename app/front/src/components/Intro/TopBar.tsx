import React, { ReactNode, useEffect, useState } from 'react'

import { Divider, Space, Tooltip, Typography } from 'antd'
import { Trans } from 'next-i18next'
import Link from 'next/link'

import Animate18 from './Animate18'

import styles from './index.module.scss'

const { Title, Paragraph, Text } = Typography

const TopBar: React.FC = () => {
  const AntDesignLink: React.FC<{ children: ReactNode }> = ({ children }) => (
    <a href="https://ant.design" rel="noreferer noreferrer" target="_blank">
      <Tooltip placement="bottom" title={
        <Trans ns="intro">“The world&rsquo;s second most popular React UI Framework,” according to its homepage</Trans>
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
      const listener = (): void => setMatches(media.matches)
      window.addEventListener('resize', listener)
      return () => window.removeEventListener('resize', listener)
    }, [matches, query])

    return matches
  }

  const isSmall = useMediaQuery('(max-width: 768px)')

  return (
    <>
      <Animate18 className={styles.animate18} />
      <Typography className={styles.introTypography}>
        <Title className={styles.introTitle}>
          <Trans ns="intro"><Text strong>Digital</Text> Imagination📺</Trans>
        </Title>
        <Paragraph>
          {isSmall
            ? <Trans ns="intro">A list of all uploaded video clips is in the drawer above, ready for playback. </Trans>
            : <Trans ns="intro">A list of all uploaded video clips is in the right drawer, ready for playback. </Trans>
          }<Text mark onClick={(e) => e != null && (e.currentTarget.style.display = 'none')}><br />{'// UNDER CONSTRUCTION'} <Link
            shallow
            href={{
              pathname: '/display/[id]',
              query: { id: 3 }
            }}
          >
            test🥮
          </Link></Text>
        </Paragraph>
        <Paragraph>
          <Text type="secondary"><small>
            <Space
              className={styles.smallLinks}
              split={<Divider type="vertical" />}
              wrap
            >
              <Trans ns="intro">Made with <AntDesignLink>Ant Design</AntDesignLink></Trans>
              <Trans ns="intro">LibreJS Compatible</Trans>
              <Trans ns="intro">
                Cover image <a
                  href="https://pixiv.net/artworks/101931029"
                  rel="noreferer noreferrer"
                  target="_blank"
                >by @mer_murmure</a>
              </Trans>
            </Space>
          </small></Text>
        </Paragraph>
      </Typography>
    </>
  )
}

export default TopBar
