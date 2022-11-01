import React from 'react'

import { useRouter } from 'next/router'
import { useAppContext } from '.'
import { useTranslation } from 'next-i18next'

import { AifFont } from '../ImageFrame/constant'

export const ConsolePromptRoutes = {
  saveAif: ['/', '/display/[id]'],
  aifInitSize: ['/display/[id]'],
  audioControls: ['/display/[id]']
}

const printLatestPrompts = (): void => {
  if (globalThis.window == null) return

  const { i18n: { t, language } } = useTranslation()
  const { pathname } = useRouter()
  const { context } = useAppContext()
  const { sentConsoleMsgLanguages } = context

  for (const [thisId, thisRoutes] of Object.entries(ConsolePromptRoutes)) {
    const thisSentLanguages = (sentConsoleMsgLanguages[thisId] ?? []) as string[]

    if (
      thisRoutes.includes(pathname) && !thisSentLanguages.includes(language)
    ) {
      // directly modify the array to not trigger another render
      sentConsoleMsgLanguages[thisId] = [...thisSentLanguages, language]

      const prompt = t(`prompt.${thisId}`, { ns: 'console' })
      const details = t(`details.${thisId}`, { ns: 'console', joinArrays: '\n' })

      const printTextWithInlineCodes = (text: string): string[] => {
        const segments = text.split('`')

        let ans = ''
        const styleArray: string[] = []

        const addPart = (text: string | null, style: string): void => {
          if (text != null) {
            ans += '%c' + text
            styleArray.push(style)
          }
        }

        const stylePlainText = (
          'font-weight:400;font-family:-apple-system,BlinkMacSystemFont,' +
          'Segoe UI,Roboto,Helvetica Neue,Arial,Noto Sans,sans-serif'
        )
        const styleInlineCode = (
          'font-weight:400;font-family:SFMono-Regular,Menlo,' +
          'Monaco,Consolas,Liberation Mono,monospace;font-size:8pt;' +
          'border:.125rem solid #79949413;border-radius:2pt;' +
          'padding-inline:.125rem;background:#acb6c118'
        )

        for (let i = 0; i < segments.length; i += 2) {
          addPart(segments[i], stylePlainText)
          addPart(segments[i + 1], styleInlineCode)
        }

        return [ans, ...styleArray]
      }

      console.groupCollapsed(...printTextWithInlineCodes(prompt.trim()))
      for (const d of details.split('\n')) {
        const dt = d.trim()
        if (dt.length !== 0) {
          console.info(...printTextWithInlineCodes(dt))
        }
      }
      console.groupEnd()
    }
  }
}

const CommonCodes: React.FC = () => {
  printLatestPrompts() // try to prompt at every render

  return (
    <div style={{ display: 'none' }}>
      <picture>
        <img src={AifFont.path} alt="aif texture" id="aifTexture" />
      </picture>
      <a
        href="/ax/saam/_next/static/weblabels.htm"
        data-jslicense="1"
      >
        Manifest file link for LibreJS
      </a>
    </div>
  )
}

export default CommonCodes
