import React from 'react'

import { SSRConfig } from 'next-i18next/dist/types/types'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'

import UploadWizard from '../components/UploadWizard'

const Home: React.FC = () => (
  <UploadWizard />
)

export const getServerSideProps =
  async ({ locale }): Promise<{ props: SSRConfig }> => ({
    props: {
      ...(await serverSideTranslations(locale, [
        'common', 'console', 'upload'
      ]))
    }
  })

export default Home
