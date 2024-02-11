import React, { useEffect, useState } from 'react'

import { DeleteOne, Upload as UploadIcon } from '@icon-park/react'
import { Button, Upload } from 'antd'
import { type UploadFile, type UploadProps } from 'antd/es/upload'
import { useTranslation } from 'next-i18next'

import { humanFileSize } from '../../../../utils'
import { formatValue } from '../../../../imports/AppLayout/languages'

interface SubtitleFieldProps {
  value?: string
  onChange?: (value: string | undefined) => void
}

const SubtitleField: React.FC<SubtitleFieldProps> = ({
  value, onChange: setValue
}) => {
  const [fileList, setFileList] = useState<UploadFile[]>([])

  const { t } = useTranslation('upload')

  useEffect(() => {
    if (value != null) {
      if (fileList.length === 0) {
        setFileList([{
          uid: '-1',
          name: 'untitled.srt',
          status: 'done'
        }])
      }
    } else {
      if (fileList.length !== 0 && !fileList.some(f => f.status !== 'done')) {
        setFileList([])
      }
    }
  }, [value, fileList])

  const customRequest: UploadProps['customRequest'] = (
    { onProgress, onError, onSuccess, file }
  ) => {
    if (typeof file === 'string') {
      setTimeout(() => { onSuccess?.(file) }, 0)
      return
    }

    const limit = 1677721 // 1.6M
    if (file.size > limit) {
      setTimeout(() => {
        onError?.(
          new ProgressEvent('error'),
          t(
            'The file is too large ({{size}}) and exceeds the upper limit of {{limit}}.',
            {
              size: humanFileSize(file.size, formatValue(t)),
              limit: humanFileSize(limit, formatValue(t))
            }
          ) ?? undefined
        )
      }, 0)
      return
    }

    const fileReader = new FileReader()

    fileReader.onprogress = (event) => {
      onProgress?.({ percent: event.loaded / event.total })
    }
    fileReader.onerror = (event) => {
      onError?.(event, fileReader.error)
    }
    fileReader.onload = () => {
      onSuccess?.(fileReader.result ?? '')
    }

    fileReader.readAsText(file)
  }

  const handleFileChange: UploadProps['onChange'] = ({ fileList }) => {
    setFileList(fileList)

    const file = fileList[fileList.length - 1]
    if (file == null) {
      setValue?.(undefined)
    } else if (typeof file.response === 'string') {
      setValue?.(file.response)
    }
  }

  return (
    <Upload
      accept='.srt'
      maxCount={1}
      onChange={handleFileChange}
      fileList={fileList}
      customRequest={customRequest}
      showUploadList={{
        showRemoveIcon: true,
        removeIcon: <DeleteOne />
      }}
    >
      <Button
        type="dashed"
        icon={<UploadIcon className="anticon" />}
      >
        {fileList.length === 0 ? t('Choose a file') : t('Choose a new file')}
      </Button>
    </Upload>
  )
}

export default SubtitleField
