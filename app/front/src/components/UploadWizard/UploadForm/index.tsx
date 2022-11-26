import React from 'react'

import { Button, Divider, Form, FormInstance, FormItemProps, Input, Upload } from 'antd'
import { Upload as UploadIcon, VideoFile } from '@icon-park/react'
import { useTranslation } from 'next-i18next'

import { UploadFormData } from '../../../service/upload'
import RepostLinksField from './RepostLinksField'
import TitleTip from './TitleTip'

interface UploadFormProps {
  form: FormInstance<UploadFormData>
  disabled: boolean
  onValuesChange?: () => void
  onFinish: () => void
}

const UploadForm: React.FC<UploadFormProps> = ({
  form, disabled, onValuesChange, onFinish
}) => {
  const { t } = useTranslation('upload')

  const normFile: FormItemProps['getValueFromEvent'] = (e: any) => {
    console.log('Upload event:', e)
    if (Array.isArray(e)) {
      return e
    }
    return e?.fileList
  }

  return (
    <Form
      layout="vertical"
      form={form}
      disabled={disabled}
      onValuesChange={onValuesChange}
      onFinish={onFinish}
    >
      <Form.Item
        name="file"
        valuePropName="fileList"
        getValueFromEvent={normFile}
        rules={[{
          required: true,
          message: t('No file was selected for upload prior to submission.') ?? undefined
        }]}
      >
        <Upload.Dragger name="files" action="/upload.do">
          <p className="ant-upload-drag-icon">
            <VideoFile className="anticon" strokeWidth={2} />
          </p>
          <p className="ant-upload-text">
            {t('Click here to open the file chooser, or drag a file here')}
          </p>
        </Upload.Dragger>
      </Form.Item>

      <Divider plain>
        {t('All the following fields are optional')}
      </Divider>

      <Form.Item label={<TitleTip />} name="name">
        <Input maxLength={70} />
      </Form.Item>

      <Form.Item label={t('Notes')} name="notes">
        <Input.TextArea showCount maxLength={140} />
      </Form.Item>

      <Form.Item label={t('Uploader')} name="uploader">
        <Input maxLength={20} />
      </Form.Item>

      <Form.Item label={t('Source URL(s)')}>
        <RepostLinksField name="original_url" />
      </Form.Item>

      <Form.Item
        name="subtitle"
        label={t('Subtitles')}
        valuePropName="fileList"
        getValueFromEvent={normFile}
      >
        <Upload name="logo" action="/upload.do" listType="picture">
          <Button icon={<UploadIcon className="anticon" />}>{t('Choose a file')}</Button>
        </Upload>
      </Form.Item>

      <Divider />

      <Form.Item>
        <Button type="primary" htmlType="submit">
          {t('Submit')}
        </Button>
        <Button
          type="link" htmlType="button"
          onClick={() => {
            form.resetFields()
            onValuesChange?.()
          }}
        >
          {t('Reset')}
        </Button>
      </Form.Item>

    </Form >
  )
}

export default UploadForm
