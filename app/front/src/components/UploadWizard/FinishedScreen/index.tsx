import React from 'react'

import { Result } from 'antd'
import { useTranslation } from 'next-i18next'

const FinishedScreen: React.FC = () => {
  const { t } = useTranslation('upload')

  return (
    <Result
      status="success"
      title={t('Upload completed')}
      subTitle={t('After a later transcoding, the video will be available in the list.')}
    />
  )
}

export default FinishedScreen
