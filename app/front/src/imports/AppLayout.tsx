import React, { ReactNode, useEffect } from 'react'

import {
  DEFAULT_ICON_CONFIGS as IconParkDefaults,
  IconProvider as IconParkProvider
} from '@icon-park/react'
import parse, { attributesToProps, domToReact } from 'html-react-parser'
import { useTranslation } from 'next-i18next'
import Head from 'next/head'
import Link from 'next/link'
import { useRouter } from 'next/router'

import { ConfigProvider as AntConfigProvider, message } from 'antd'
import antdDe from 'antd/lib/locale/de_DE'
import antdEn from 'antd/lib/locale/en_US'
import antdJa from 'antd/lib/locale/ja_JP'
import antdZh from 'antd/lib/locale/zh_CN'

import i18nConfig from '../../next-i18next.config'
import { useAppContext } from '../components/AppContext'
import ccHtml from './cc_template'

const antdLocaleMap = {
  zh: antdZh,
  ja: antdJa,
  en: antdEn,
  de: antdDe
}

const AppLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { pathname, query } = useRouter()

  const { context } = useAppContext()

  const { t, i18n } = useTranslation('common')

  const headOptions = {
    trim: true,

    replace: (domNode) => {
      if (domNode.name === 'title') {
        return (
          <title>
            {domNode.children[0].data.replace(
              '%ASCII_Player%',
              context.title ?? t('ASCII Player')
            )}
          </title>
        )
      }

      if (!['title', 'meta'].includes(domNode.name)) {
        return <></>
      }
    }
  }

  const options = {
    trim: true,

    replace: (domNode) => {
      if (domNode.name === 'html') {
        return (
          <>
            {domToReact(domNode.children, options)}
          </>
        )
      }

      if (domNode.name === 'head') {
        return (
          <Head>
            {domToReact(domNode.children, headOptions)}
          </Head>
        )
      }

      if (domNode.name === 'body') {
        return (
          <>
            {domToReact(domNode.children, options)}
          </>
        )
      }

      if (domNode.attribs?.id === 'cc-title') {
        return <>{t('ASCII Player')}</>
      }

      if (domNode.attribs?.id === 'cc-nav-brand') {
        delete domNode.attribs.href
        return (
          <Link shallow href="/" {...attributesToProps(domNode.attribs)}>
            {domToReact(domNode.children, options)}
          </Link>
        )
      }

      if (domNode.attribs?.id === 'cc-nightswitch' && domNode.attribs?.onclick === 'nightswitch()') {
        delete domNode.attribs.onclick

        return (<>
          {React.createElement(
            domNode.name,
            {
              ...attributesToProps(domNode.attribs),
              onClick: () => globalThis.nightswitch()
            },
            domToReact(domNode.children, options)
          )}
        </>)
      }

      if (domNode.attribs?.id === 'cc-language-menu') {
        return (<>
          {React.createElement(
            domNode.name,
            attributesToProps(domNode.attribs),
            i18nConfig.i18n.locales.map(l => {
              return (
                <Link locale={l} key={l} href={{ pathname, query }} className="dropdown-item">
                  {new Intl.DisplayNames([l], { type: 'language' }).of(l)}
                </Link>
              )
            })
          )}
        </>)
      }

      if (domNode.attribs?.id === 'root') {
        return (
          <AntConfigProvider
            locale={antdLocaleMap[i18n.language]}
            autoInsertSpaceInButton={false}
          >
            <IconParkProvider value={{ ...IconParkDefaults, strokeWidth: 3 }}>
              {children}
            </IconParkProvider>
          </AntConfigProvider>
        )
      }
    }
  }

  useEffect(() => {
    message.config({ top: 75 })
  }, [])

  return (
    <React.StrictMode>
      {parse(ccHtml, options)}
    </React.StrictMode>
  )
}

export default AppLayout
