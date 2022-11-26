import React, { useCallback, useEffect, useState } from 'react'

import { message, Spin } from 'antd'
import { appWithTranslation } from 'next-i18next'
import { AppProps } from 'next/app'
import { useRouter } from 'next/router'

import AppContext, { EMPTY_APP_CONTEXT } from '../components/AppContext'
import CommonCodes from '../components/AppContext/CommonCodes'
import AppLayout from '../imports/AppLayout'

import '../imports/cc_template/css/bs.min.css'
import '../imports/cc_template/css/cc.css'

import '@icon-park/react/styles/index.css'

import '../imports/AppLayout/nextjsViewport.scss'

const App: React.FC = ({ Component, pageProps }: AppProps) => {
  const router = useRouter()

  const [messageApi, messageSlot] = message.useMessage({ top: 75 })

  const [context, setContext] = useState({
    ...EMPTY_APP_CONTEXT,
    messageApi
  })
  const [loading, setLoading] = useState(false)

  const updateContext = useCallback(
    (c: Partial<typeof context>) => (
      setContext(context => {
        if (Object.keys(c).some(key => c[key] !== context[key])) {
          return ({ ...context, ...c })
        } else {
          return context
        }
      })
    ), [setContext]
  )

  useEffect(() => {
    const handleStart = (): void => {
      setLoading(true)
    }
    const handleComplete = (): void => setLoading(false)

    router.events.on('routeChangeStart', handleStart)
    router.events.on('routeChangeComplete', handleComplete)
    router.events.on('routeChangeError', handleComplete)

    return () => {
      router.events.off('routeChangeStart', handleStart)
      router.events.off('routeChangeComplete', handleComplete)
      router.events.off('routeChangeError', handleComplete)
    }
  }, [])

  return (
    <>
      <AppContext.Provider value={{ context, updateContext }}>
        <AppLayout>
          <Spin
            spinning={loading} delay={500} size="large"
          >
            <Component {...pageProps} />
          </Spin>
          {messageSlot}
        </AppLayout >
        <CommonCodes />
      </AppContext.Provider>
    </>
  )
}

export default appWithTranslation(App)
