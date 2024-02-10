import React, { useEffect, useState } from 'react'

import Head from 'next/head'

import ImageFrame from '../ImageFrame'
import { AIF, aifFromRawData } from '../ImageFrame/aif'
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
        setCoverAif(oldAif => (oldAif != null) ? oldAif : aifFromRawData(aif))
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
            background-color: #1f2430 !important;
          }
          #cc-header {
            background: transparent !important;
          }
        `}</style>
      </Head>
    </>
  )
}

export default Intro
