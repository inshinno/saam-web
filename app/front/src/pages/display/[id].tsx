import React from 'react'

import { GetServerSideProps, InferGetServerSidePropsType } from 'next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'

import fs from 'fs'

import Player from '../../components/Player'
import { catalog, getServerPath } from '../../service/catalog'

const Home: React.FC<InferGetServerSidePropsType<typeof getServerSideProps>> =
  ({ record, subtitle }) => {
    return (
      <Player record={record} subtitle={subtitle} />
    )
  }

export const getServerSideProps: GetServerSideProps =
  async ({ locale, query }) => {
    const id = Array.isArray(query.id) ? query.id[0] : query.id
    const catalogRes = catalog(id)
    return (
      catalogRes == null || id == null
        ? { notFound: true }
        : {
            props: {
              ...(await serverSideTranslations(locale ?? '', [
                'common', 'play', 'play.fps', 'play.err'
              ])),
              record: {
                id,
                catalog: catalogRes
              },
              ...(catalogRes.has_subtitle === true
                ? {
                    subtitle: fs.readFileSync(getServerPath(id, 'caption.srt'), 'utf-8')
                  }
                : {})
            }
          }
    )
  }

export default Home
