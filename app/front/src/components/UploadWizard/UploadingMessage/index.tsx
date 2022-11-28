import React from 'react'

import { Alert } from 'antd'
import { humanFileSize, secondsToTime } from '../../../utils'
import { Trans, useTranslation } from 'next-i18next'

import { UploadProgress } from '../uploadWorker'
import Animate72 from './Animate72'
import { formatValue } from '../../../imports/AppLayout/languages'

interface UploadingMessageProps {
  uploadProgress: UploadProgress
}

const UploadingMessage: React.FC<UploadingMessageProps> = ({ uploadProgress }) => {
  const { t } = useTranslation()

  return (
    <Alert
      message={
        <Trans ns="upload">
          Uploading, {
            { fileSentPercentage: formatValue(t)(uploadProgress.sentPercentage) }
          }% done...
        </Trans>
      }
      description={
        <Trans ns="upload">
          File size {
            { fileSize: humanFileSize(uploadProgress.totalBytes, formatValue(t)) }
          }, estimated time left {
            { eta: secondsToTime(uploadProgress.eta) }
          }
        </Trans>
      }
      type="info"
      showIcon
      icon={<Animate72 />} />
  )
}

export default UploadingMessage
