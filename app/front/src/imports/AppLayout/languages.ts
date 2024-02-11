import { type TFunction } from 'next-i18next'
import { type ValueFormatter } from '../../utils'

import antdDe from 'antd/locale/de_DE'
import antdEn from 'antd/locale/en_US'
import antdJa from 'antd/locale/ja_JP'
import antdZh from 'antd/locale/zh_CN'

const AntLocaleMap = {
  de: antdDe,
  en: antdEn,
  ja: antdJa,
  'zh-Hans': antdZh
}

const LanguageNames = {
  de: 'Deutsch',
  en: 'English',
  ja: '日本語',
  'zh-Hans': '中文（简体）'
}

const formatValue: (t: TFunction) => ValueFormatter =
  (t) => (number, unit) => (
    t('{{number}}', {
      ns: 'common',
      number,
      ...(unit == null ? {} : { style: 'unit', unit })
    })
  )

export { AntLocaleMap, LanguageNames, formatValue }
