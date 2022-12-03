import React, { useMemo } from 'react'

import { Progress, Steps } from 'antd'
import { useTranslation } from 'next-i18next'

import { UploadStep } from '..'
import { UploadActionKey } from '../../ChannelMenu'
import ChannelButton from '../../ChannelMenu/ChannelButton'

import styles from './index.module.scss'

interface TopBarProps {
  currentStep: UploadStep
  fileSentPercentage: number
}

const TopBar: React.FC<TopBarProps> = ({
  currentStep, fileSentPercentage
}) => {
  const { t } = useTranslation('upload')

  return (
    <div className={styles.topBarContent}>
      <div className={styles.firstRow}>
        {useMemo(() => (
          <div className={styles.stepsCell}>
            <Steps
              size="small"
              current={currentStep}
              items={[
                {
                  title: t('Fill in details')
                },
                {
                  title: t('Upload video file')
                },
                {
                  title: t('Done')
                }
              ]}
            />
          </div>
        ), [currentStep, t])}

        {useMemo(() => (
          <ChannelButton
            className={styles.channelButton}
            currentCatalogId={UploadActionKey}
            themeHue={218} // #4c8cfa
          />
        ), [])}
      </div>

      <Progress
        className={styles.progressBar}
        percent={fileSentPercentage}
        status={
          currentStep === UploadStep.FileUploading
            ? 'active'
            : undefined
        }
        showInfo={false}
      />
    </div>
  )
}

export default TopBar
