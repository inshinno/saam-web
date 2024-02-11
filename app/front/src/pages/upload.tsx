import React from 'react'

import { type GetServerSideProps, type InferGetServerSidePropsType } from 'next'
import { serverSideTranslations } from 'next-i18next/serverSideTranslations'

import UploadWizard from '../components/UploadWizard'
import { getRequestIpAddress } from '../imports/cc_template/realAddress'

type HomeProps = InferGetServerSidePropsType<typeof getServerSideProps>

const Home: React.FC<HomeProps> = ({ ipAddress }) => (
  <UploadWizard ipAddress={ipAddress} />
)

export const getServerSideProps: GetServerSideProps =
  async ({ req, locale }) => ({
    props: {
      ipAddress: getRequestIpAddress(req),
      ...(await serverSideTranslations(locale ?? '', [
        'common', 'console', 'upload'
      ]))
    }
  })

export default Home
