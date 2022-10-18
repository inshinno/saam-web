import React from 'react'

import { SSRConfig } from 'next-i18next/dist/types/types'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'

import Intro from '../components/Intro'

const Home: React.FC = () => {
  return (
    <Intro />
  )
}

export const getServerSideProps =
  async ({ locale }): Promise<{ props: SSRConfig }> => ({
    props: {
      ...(await serverSideTranslations(locale, ['common', 'intro']))
    }
  })

export default Home
