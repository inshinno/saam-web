import React, { useEffect, useState } from 'react'

import { Alert, Form } from 'antd'
import { useTranslation } from 'next-i18next'

import { type UploadFormData } from '../../service/interface'
import { useAppContext } from '../AppContext'
import TopBarLayout from '../TopBarLayout'
import FinishedScreen from './FinishedScreen'
import { useLeavingPrompt } from './leavingHandler'
import TopBar from './TopBar'
import UploadForm from './UploadForm'
import UploadingMessage from './UploadingMessage'
import { BlankUploadProgress, type UploadProgress, uploadWorker } from './uploadWorker'

import styles from './index.module.scss'

export enum UploadStep {
  NotYetSubmitted,
  FileUploading,
  Finished
}

interface UploadWizardProps {
  ipAddress: string
}

const UploadWizard: React.FC<UploadWizardProps> = ({ ipAddress }) => {
  const [step, setStep] = useState(UploadStep.NotYetSubmitted)

  const [leavingPromptOn, setLeavingPromptOn] = useState(false)

  const [form] = Form.useForm<UploadFormData>()

  const [uploadProgress, setUploadProgress] = useState<UploadProgress>(BlankUploadProgress)
  const [failMessage, setFailMessage] = useState<string>()

  const { t } = useTranslation('upload')

  const { updateContext } = useAppContext()

  useEffect(() => {
    updateContext({
      title: t('Video Upload') ?? undefined
    })
    return () => {
      updateContext({ title: undefined })
    }
  }, [t])

  const updatePageLeavingHook = (): void => {
    setLeavingPromptOn(
      (step === UploadStep.NotYetSubmitted && form.isFieldsTouched()) ||
      (step === UploadStep.FileUploading)
    )
  }
  useLeavingPrompt(
    leavingPromptOn,
    step === UploadStep.NotYetSubmitted
      ? t('You have unsaved changes. Are you sure you want to leave this page?')
      : t('Are you sure you want to leave this page? The upload will be interrupted.')
  )
  useEffect(updatePageLeavingHook, [form, step])

  const submit = (): void => {
    requestAnimationFrame(() => { window.scrollTo({ top: 0 }) })

    setFailMessage(undefined)
    setStep(UploadStep.FileUploading)

    uploadWorker(form.getFieldsValue(), setUploadProgress)
      .then(() => {
        setStep(UploadStep.Finished)
      })
      .catch((err: Error) => {
        setFailMessage(err.toString())
        setStep(UploadStep.NotYetSubmitted)
      })
  }

  return (
    <>
      <TopBarLayout
        topBar={
          <TopBar
            currentStep={step}
            fileSentPercentage={uploadProgress.sentPercentage}
          />
        }
        className={styles.contentArea}
      >
        <div className={styles.paper}>
          {
            step === UploadStep.Finished
              ? <FinishedScreen />
              : (
                <>
                  <UploadForm
                    form={form}
                    disabled={step !== UploadStep.NotYetSubmitted}
                    ipAddress={ipAddress}
                    onValuesChange={() => { updatePageLeavingHook() }}
                    onFinish={submit}
                    header={
                      failMessage != null
                        ? (
                          <Alert
                            message={t('Error on upload. Give it another try.')}
                            description={failMessage}
                            type="error"
                            closable
                            afterClose={() => { setFailMessage(undefined) }}
                          />
                          )
                        : step === UploadStep.FileUploading
                          ? <UploadingMessage uploadProgress={uploadProgress} />
                          : undefined
                    }
                  />
                </>
                )
          }
        </div>
        <div className={styles.backdrop} />
      </TopBarLayout>
    </>
  )
}

export default UploadWizard
