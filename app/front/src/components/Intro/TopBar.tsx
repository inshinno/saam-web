import React, { ReactNode, useEffect, useState } from 'react'

import { Divider, Tooltip, Typography } from 'antd'

import Link from 'next/link'
import { Trans } from 'next-i18next'

import styles from './index.module.scss'
import Animate18 from './Animate18'

const { Paragraph, Text } = Typography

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
        <Paragraph delete>
          <Trans ns="intro">Feel free to tinker with this ASCII video renderer. </Trans><br />
          {isSmall
            ? <Trans ns="intro">A list of all uploaded video clips is in the drawer below, ready for playback. </Trans>
            : <Trans ns="intro">A list of all uploaded video clips is in the right drawer, ready for playback. </Trans>
          }<span style={{ display: 'inline-block' }}>undone <Link
            shallow
            href={{
              pathname: '/display/[id]',
              query: { id: 2 }
            }}
          >
            test 5cm
          </Link></span>
        </Paragraph>
        <Paragraph>
          <Text type="secondary"><small>
            <Trans ns="intro">Made with <AntDesignLink>Ant Design</AntDesignLink></Trans>
            <Divider type="vertical" />
            <Trans ns="intro">LibreJS Compatible</Trans>
            <Divider type="vertical" />
            <Trans ns="intro">
              Cover image <a
                href="https://pixiv.net/artworks/101931029"
                rel="noreferer noreferrer"
                target="_blank"
              >by @mer_murmure</a>
            </Trans>
          </small></Text>
        </Paragraph>
      </Typography>
    </>
  )
}

export default TopBar
