import React from 'react'

import Script from 'next/script'

const CommonCodes: React.FC = () => (
  <>
    <Script id="tip-of-saving">
      {`
        console.info(
          '%cRun %csaveAif()%c to download the current image frame.',
          'border:unset;background:unset;padding:unset',
          'display:inline-block;border:.125rem solid #79949413;border-radius:2pt;' +
          'margin-inline:-.25rem;padding-inline:.125rem;background:#acb6c118',
          'border:unset;background:unset;padding:unset'
        )
      `}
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
