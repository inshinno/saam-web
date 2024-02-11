import React from 'react'

import { DeleteOne, VideoFile } from '@icon-park/react'
import { Upload } from 'antd'
import { type UploadFile } from 'antd/es/upload'
import { Trans } from 'next-i18next'

interface VideoFileFieldProps {
  value?: UploadFile
  onChange?: (value: UploadFile | undefined) => void
}

const VideoFileField: React.FC<VideoFileFieldProps> = ({
  value: file, onChange: setFile
}) => (
  <Upload.Dragger
    accept="video/*"
    maxCount={1}
    beforeUpload={(file) => {
      setFile?.(file)
      return false
    } }
    onRemove={() => {
      setFile?.(undefined)
    } }
    fileList={file != null ? [file] : []}
    showUploadList={{
      showRemoveIcon: true,
      removeIcon: <DeleteOne />
    }}
  >
    <p className="ant-upload-drag-icon">
      <VideoFile className="anticon" strokeWidth={2} />
    </p>
    <p className="ant-upload-text">
      <Trans ns="upload">
        Click here to open the file chooser, or drag a file here
      </Trans>
    </p>
  </Upload.Dragger>
)

export default VideoFileField
