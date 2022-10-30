import React, { useEffect, useState } from 'react'

import TopBarLayout from '../TopBarLayout'
import ImageFrame from '../ImageFrame'
import { AIF, aifFromRawData } from '../ImageFrame/aif'
import TopBar from './TopBar'
import Spotlight from './Spotlight'

import styles from './index.module.scss'
import Head from 'next/head'

const Intro: React.FC = () => {
  const [coverAif, setCoverAif] = useState<AIF>()

  useEffect(() => {
    void fetch('/ax/saam/cover.aif')
      .then(async res => await res.arrayBuffer())
      .then(aif => {
        setCoverAif(oldAif => (oldAif != null) ? oldAif : aifFromRawData(aif))
      })
  }, [])

  return (
    <>
    <TopBarLayout
      topBar={<TopBar />}
      topBarWrapperClass={styles.topBarWrapper}
      topBarContentClass={styles.topBarContent}
    >
      {coverAif != null && (
        <ImageFrame
          className={styles.aif}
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
      `}</style>
    </Head>
    </>
  )
}

export default Intro
