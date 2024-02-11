import React from 'react'

import { Button, Divider, Form, type FormInstance, Input, Rate } from 'antd'
import { useTranslation } from 'next-i18next'

import { formatValue } from '../../../imports/AppLayout/languages'
import { type UploadFormData } from '../../../service/interface'
import { humanFileSize } from '../../../utils'
import { checkSrtValidity } from '../../Player/SubtitleBox/pickSubtitle'
import RepostLinksField from './RepostLinksField'
import SubtitleField from './SubtitleField'
import TitleField from './TitleField'
import TitleTip from './TitleField/TitleTip'
import VideoFileField from './VideoFileField'

import styles from './index.module.scss'

interface UploadFormProps {
  form: FormInstance<UploadFormData>
  disabled: boolean
  ipAddress: string
  onValuesChange?: () => void
  onFinish: () => void
  header: React.ReactNode
}

const UploadForm: React.FC<UploadFormProps> = ({
  form, disabled, ipAddress, onValuesChange, onFinish, header
}) => {
  const { t } = useTranslation('upload')

  return (
    <Form
      layout="vertical"
      form={form}
      disabled={disabled}
      className={styles.formArea}
      onValuesChange={onValuesChange}
      onFinish={onFinish}
      scrollToFirstError
    >
      {header != null && <Form.Item>{header}</Form.Item>}

      <Form.Item
        name="file"
        rules={[
          {
            required: true,
            message: t('No file was selected for upload prior to submission.') ?? undefined
          }, {
            validator: async (_, file: File) => {
              if (file != null && !file.type.startsWith('video/')) {
                return await Promise.reject(new Error(
                  t('Unsupported file type.') ?? undefined
                ))
              }
            }
          }, {
            validator: async (_, file: File) => {
              const limit = 104857600 // 100M

              if (file != null && file.size > limit) {
                return await Promise.reject(new Error(
                  t(
                    'The file is too large ({{size}}) and exceeds the upper limit of {{limit}}.',
                    {
                      size: humanFileSize(file.size, formatValue(t)),
                      limit: humanFileSize(limit, formatValue(t))
                    }
                  ) ?? undefined
                ))
              }
            }
          }
        ]}
      >
        <VideoFileField />
      </Form.Item>

      <Divider plain>
        {t('All the following fields are optional')}
      </Divider>

      <Form.Item label={<TitleTip />} name="name">
        <TitleField />
      </Form.Item>

      <Form.Item label={t('Notes')} name="notes">
        <Input.TextArea showCount maxLength={140} />
      </Form.Item>

      <Form.Item label={t('Uploader')} name="uploader">
        <Input maxLength={50} placeholder={ipAddress} />
      </Form.Item>

      <Form.Item label={t('Source URL(s)')}>
        <RepostLinksField name="original_url" />
      </Form.Item>

      <Form.Item
        label={t('Subtitles (*.srt file)')}
        name="subtitle"
        rules={[{
          validator: async (_rule, srt) => {
            if (srt != null && !checkSrtValidity(srt as string)) {
              return await Promise.reject(new Error(
                t('No subtitles found in the file.') ?? undefined
              ))
            }
          }
        }]}
      >
        <SubtitleField />
      </Form.Item>

      <Form.Item
        label={t('How many likes do you want to give it?')}
        name="likes"
      >
        <Rate count={3} />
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
