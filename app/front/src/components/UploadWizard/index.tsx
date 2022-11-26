import React, { startTransition, useEffect, useState } from 'react'

import { Form } from 'antd'
import { useTranslation } from 'next-i18next'

import { UploadFormData } from '../../service/upload'
import { useAppContext } from '../AppContext'
import TopBarLayout from '../TopBarLayout'
import FinishedScreen from './FinishedScreen'
import { useLeavingPrompt } from './leavingHandler'
import TopBar from './TopBar'
import UploadForm from './UploadForm'

import styles from './index.module.scss'

export enum UploadStep {
  NotYetSubmitted,
  FileUploading,
  Finished
}

const UploadWizard: React.FC = () => {
  const [step, setStep] = useState(UploadStep.NotYetSubmitted)

  const [leavingPromptOn, setLeavingPromptOn] = useState(false)

  const [form] = Form.useForm<UploadFormData>()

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
    setStep(UploadStep.FileUploading)
  }

  return (
    <>
      <TopBarLayout
        topBar={<TopBar currentStep={step} fileSentPercentage={0} />}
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
                    onValuesChange={() => {
                      startTransition(() => { updatePageLeavingHook() })
                    }}
                    onFinish={submit}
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
