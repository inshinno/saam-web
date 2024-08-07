import React, { useEffect, useState } from 'react'

import Head from 'next/head'

import ImageFrame from '../ImageFrame'
import { type AIF, aifFromRawData } from '../ImageFrame/aif'
import TopBarLayout from '../TopBarLayout'
import Spotlight from './Spotlight'
import TopBar from './TopBar'

import spotlightStyles from './Spotlight/index.module.scss'
import topBarStyles from './TopBar/index.module.scss'

const Intro: React.FC = () => {
  const [coverAif, setCoverAif] = useState<AIF>()

  useEffect(() => {
    void fetch('/ax/saam/assets/cover.aif')
      .then(async res => await res.arrayBuffer())
      .then(aif => {
        setCoverAif(oldAif => oldAif ?? aifFromRawData(aif))
      })
  }, [])

  return (
    <>
      <TopBarLayout
        topBar={<TopBar />}
        topBarWrapperClass={topBarStyles.topBarWrapper}
        topBarContentClass={topBarStyles.topBarContent}
      >
        {coverAif != null && (
          <ImageFrame
            className={spotlightStyles.aif}
            aifData={coverAif}
            fitCover
          />
        )}
        <Spotlight />
      </TopBarLayout>
      <Head>
        <style>{`
          body {
            background: #1f2430 !important;
            --backdrop: hsl(0deg 0% 100% / 90%);
            --backdrop-filter: blur(4px);
          }
          [data-theme="dark"] body {
            --backdrop: hsl(220deg 13% 9% / 85%);
            --backdrop-filter: blur(6px);
          }
          #cc-header {
            background: fixed radial-gradient(circle at center 30.9%, var(--backdrop), transparent) !important;
            border-bottom: none !important;
          }
        `}</style>
      </Head>
    </>
  )
}

export default Intro
