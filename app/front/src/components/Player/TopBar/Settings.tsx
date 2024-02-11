import React from 'react'

import {
  AlignmentVerticalRight, AlignTextBottomOne, BackgroundColor,
  Contrast, Music, SettingComputer,
  SettingTwo, TvOne, VolumeMute
} from '@icon-park/react'
import { Button, Popover, Space, Switch, Tooltip } from 'antd'
import { Trans } from 'next-i18next'

import styles from './index.module.scss'

interface SettingsProps {
  preparing: boolean
  audioReady: boolean
  audioExists: boolean
  unmuted: boolean
  setUnmuted: (val: boolean) => void
  colorOn: boolean
  setColorOn: (val: boolean) => void
  colorOnToggling: boolean
  crtEffectOn: boolean
  setCrtEffectOn: (val: boolean) => void
  subtitleExists: boolean
  subtitlesOn: boolean
  setSubtitlesOn: (val: boolean) => void
}

const Settings: React.FC<SettingsProps> = ({
  unmuted, audioReady, audioExists, setUnmuted,
  colorOn, colorOnToggling, setColorOn,
  crtEffectOn, setCrtEffectOn,
  subtitlesOn, setSubtitlesOn, subtitleExists,
  preparing
}) => (
  <Popover
    content={
      <div className={styles.switches}>
        {audioExists && (
          <Space align="center">
            <Switch
              checkedChildren={<Music />}
              unCheckedChildren={<VolumeMute />}
              checked={unmuted}
              loading={!audioReady}
              onChange={(checked) => { setUnmuted(checked) }}
              size="small"
              disabled={preparing}
            />
            {
              !audioReady
                ? <><Trans ns="play">Audio loading...</Trans></>
                : unmuted
                  ? <><Trans ns="play">Audio on</Trans></>
                  : <><Trans ns="play">Muted</Trans></>
            }
          </Space>
        )}

        <Space align="center">
          <Switch
            checkedChildren={<BackgroundColor />}
            unCheckedChildren={<Contrast />}
            checked={colorOn}
            onChange={(checked) => { setColorOn(checked) }}
            size="small"
            disabled={preparing}
            loading={colorOnToggling}
          />
          {
            colorOn
              ? <><Trans ns="play">Showing colors</Trans></>
              : <><Trans ns="play">Monochrome</Trans></>
          }
        </Space>

        <Space align="center">
          <Switch
            checkedChildren={<TvOne />}
            unCheckedChildren={<SettingComputer />}
            checked={crtEffectOn}
            onChange={(checked) => { setCrtEffectOn(checked) }}
            size="small"
            disabled={preparing}
          />
          {
            crtEffectOn
              ? <><Trans ns="play">CRT effects applied</Trans></>
              : <><Trans ns="play">CRT effects off</Trans></>
          }
        </Space>

        {subtitleExists && (
          <Space align="center">
            <Switch
              checkedChildren={<AlignTextBottomOne />}
              unCheckedChildren={<AlignmentVerticalRight />}
              checked={subtitlesOn && subtitleExists}
              onChange={(checked) => { setSubtitlesOn(checked) }}
              size="small"
              disabled={preparing}
            />
            {
              subtitlesOn && subtitleExists
                ? <><Trans ns="play">Subtitles on</Trans></>
                : <><Trans ns="play">Subtitles off</Trans></>
            }
          </Space>
        )}
      </div>
    }
    placement="bottomLeft"
    showArrow={false}
    overlayClassName={styles.popoverNoPadding}
    trigger={['click']}
  >
    <Tooltip
      placement="bottom"
      title={<Trans ns="play">Settings</Trans>}
    >
      <Button
        icon={<SettingTwo />}
      />
    </Tooltip>
  </Popover>
)

export default Settings
