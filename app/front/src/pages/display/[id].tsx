import React from 'react'

import { GetServerSideProps, InferGetServerSidePropsType } from 'next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'

import fs from 'fs'

import Player from '../../components/Player'
import { catalog, getServerPath } from '../../service/catalog'
import { loadFirstFrame } from '../../service/aif'
import { aifFromRawData } from '../../components/ImageFrame/aif'

type HomeProps = InferGetServerSidePropsType<typeof getServerSideProps>

const Home: React.FC<HomeProps> = ({
  record, subtitle, firstFrameEncodedData
}) => {
  const firstFrame = (
    firstFrameEncodedData == null
      ? undefined
      : aifFromRawData(Uint8Array.from(
        atob(firstFrameEncodedData), (c) => c.charCodeAt(0)
      ).buffer)
  )
  return (
    <Player {...{ record, subtitle, firstFrame }} />
  )
}

export const getServerSideProps: GetServerSideProps =
  async ({ locale, query }) => {
    const id = Array.isArray(query.id) ? query.id[0] : query.id
    const catalogRes = catalog(id)

    if (catalogRes == null || id == null) {
      return { notFound: true }
    } else {
      const firstFrameData = loadFirstFrame(id)
      return {
        props: {
          ...(await serverSideTranslations(locale ?? '', [
            'common', 'console', 'play', 'play.fps', 'play.err'
          ])),
          record: {
            id,
            catalog: catalogRes
          },
          ...(catalogRes.has_subtitle === true
            ? { subtitle: fs.readFileSync(getServerPath(id, 'caption.srt'), 'utf-8') }
            : {}),
          ...(firstFrameData != null
            ? { firstFrameEncodedData: Buffer.from(firstFrameData).toString('base64') }
            : {})
        }
      }
    }
  }

export default Home
