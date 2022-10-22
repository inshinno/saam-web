import React, { useEffect, useState } from 'react'

import ImageViewLayout from '../ImageViewLayout'
import { AIF, aifFromRawData } from '../ImageFrame/aif'

import TopBar from './TopBar'
import Spotlight from './Spotlight'

import styles from './index.module.scss'

const Intro: React.FC = () => {
  const [coverAif, setCoverAif] = useState<AIF | null>(null)

  useEffect(() => {
    if (coverAif == null) {
      void fetch('/ax/saam/cover.aif')
        .then(async res => await res.arrayBuffer())
        .then(aif => {
          setCoverAif(aifFromRawData(aif))
        })
    }
  }, [coverAif])

  return (
    <ImageViewLayout
      topBar={
        <TopBar />
      }
      topBarWrapperClass={styles.topBarWrapper}
      topBarContentClass={styles.topBarContent}
      imageFrameProps={{
        aifData: coverAif,
        fitCover: coverAif != null
      }}
      aifClass={styles.aif}
      aifWrapper={(aifNode) => (
        <>
          {aifNode()}
          <Spotlight />
        </>
      )}
    />
  )
}

export default Intro
