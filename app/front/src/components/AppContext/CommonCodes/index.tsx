import React from 'react'

import { AifFont } from '../../ImageFrame/constant'
import { printLatestPrompts } from './consolePrompts'

const CommonCodes: React.FC = () => {
  printLatestPrompts() // try to prompt at every render

  return (
    <div style={{ display: 'none' }}>
      <picture>
        <img src={AifFont.path} alt="aif texture" id="aifTexture" />
      </picture>
      <a
        href="/ax/saam/_next/static/weblabels.htm"
        data-jslicense="1"
      >
        Manifest file link for LibreJS (the saam app)
      </a>
    </div>
  )
}

export default CommonCodes
