import React from 'react'

import styles from './index.module.scss'
import './icons/niconico.svg'
import './icons/bilibili.svg'
import './icons/netease-music.svg'
import './icons/youtube.svg'
import './icons/link-one.svg'

interface RepostLinksProps {
  urlList: string[]
}

const urlIcons: Array<{ 0: RegExp, 1: string }> = [
  [/nicovideo.jp/, 'niconico'],
  [/bilibili.com/, 'bilibili'],
  [/youtube.com/, 'youtube'],
  [/music.163.com/, 'netease-music']
]

const RepostLinks: React.FC<RepostLinksProps> = ({ urlList }) => (
  <ol className={styles.repostLinks}>
    {
      urlList.map(url => {
        const iconPair = urlIcons.find(pair => pair[0].test(url))
        const iconUrl = iconPair?.[1] ?? 'link-one'

        return (
          <li key={url}>
            <a href={url} rel="noreferer noreferrer" target="_blank">
              <svg width="1em" height="1em"><use xlinkHref={`#${iconUrl}`}></use></svg>{
                url.replace(/^https?:\/\//, '')
              }
            </a>
          </li>
        )
      })
    }
  </ol>
)

export default RepostLinks
