import React from 'react'

import BilibiliIcon from './icons/bilibili.svg'
import LineOneIcon from './icons/link-one.svg'
import NeteaseMusicIcon from './icons/netease-music.svg'
import NiconicoIcon from './icons/niconico.svg'
import YoutubeIcon from './icons/youtube.svg'

import styles from './index.module.scss'

interface RepostLinksProps {
  urlList: string[]
}

const urlIcons: Array<[RegExp, string]> = [
  [/nicovideo.jp/, NiconicoIcon.id],
  [/bilibili.com/, BilibiliIcon.id],
  [/youtube.com/, YoutubeIcon.id],
  [/music.163.com/, NeteaseMusicIcon.id]
]

export const SchemePattern = /^https?:\/\//

const RepostLinks: React.FC<RepostLinksProps> = ({ urlList }) => (
  <ol className={styles.repostLinks}>
    {
      urlList.map(url => {
        const iconPair = urlIcons.find(pair => pair[0].test(url))
        const iconUrl: string = iconPair?.[1] ?? LineOneIcon.id

        return (
          <li key={url}>
            <a href={url} rel="noreferer noreferrer" target="_blank">
              <svg width="1em" height="1em"><use xlinkHref={`#${iconUrl}`}></use></svg>{
                url.replace(SchemePattern, '')
              }
            </a>
          </li>
        )
      })
    }
  </ol>
)

export default RepostLinks
