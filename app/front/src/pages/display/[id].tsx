import React from 'react'

import fs from 'fs'
import { type GetServerSideProps, type InferGetServerSidePropsType } from 'next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'

import { aifFromRawData } from '../../components/ImageFrame/aif'
import Player from '../../components/Player'
import { loadFirstFrame } from '../../service/aif'
import { catalog, getServerPath } from '../../service/catalog'
import { type CatalogItem } from '../../service/interface'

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

type ServerSidePropsType = (
  Awaited<ReturnType<typeof serverSideTranslations>> & {
    record: {
      id: string
      catalog: CatalogItem
    }
    subtitle?: string
    firstFrameEncodedData?: string
  }
)

export const getServerSideProps: GetServerSideProps<ServerSidePropsType> =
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
            'common', 'console', 'play'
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
