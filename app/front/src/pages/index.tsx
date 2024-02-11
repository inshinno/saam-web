import React from 'react'

import { type GetServerSideProps } from 'next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'

import Intro from '../components/Intro'

const Home: React.FC = () => (
  <Intro />
)

type ServerSidePropsType = Partial<Awaited<ReturnType<typeof serverSideTranslations>>>

export const getServerSideProps: GetServerSideProps<ServerSidePropsType> =
  async ({ locale }) => ({
    props: {
      ...(
        locale == null
          ? {}
          : await serverSideTranslations(locale, [
            'common', 'console', 'intro'
          ])
      )
    }
  })

export default Home
