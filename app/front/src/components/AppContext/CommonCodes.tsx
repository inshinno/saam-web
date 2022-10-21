import React from 'react'

import Script from 'next/script'

const CommonCodes: React.FC = () => (
  <>
    <Script id="tip-of-saving">
      {'console.info(\'Run "saveAif()" to download the current image frame.\')'}
    </Script>
    <a
      href="/ax/saam/_next/static/weblabels.htm"
      data-jslicense="1"
      style={{ display: 'none' }}
    >
      Manifest file link for LibreJS
    </a>
  </>
)

export default CommonCodes
