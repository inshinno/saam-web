import React, { useContext } from 'react'

import { type ConsolePromptRoutes } from './CommonCodes/consolePrompts'

export interface AppContextProps {
  title: string | undefined
  ccHeaderHeight: number
  topBarHeight: number
  sentConsoleMsgLanguages: Partial<Record<keyof typeof ConsolePromptRoutes, string[]>>
  channelButtonX?: number
  channelButtonY?: number
  channelButtonCoordUpdater?: () => void
  messageApi: {
    error: (msg: string) => void
    warning: (msg: string) => void
    success: (msg: string) => void
  }
}

interface AppContextValType {
  context: AppContextProps
  updateContext: (c: Partial<AppContextProps>) => void
}

const AppContext = React.createContext<AppContextValType | null>(null)

export const EMPTY_APP_CONTEXT: AppContextProps = {
  title: undefined,
  ccHeaderHeight: 0,
  topBarHeight: 0,
  sentConsoleMsgLanguages: {},
  messageApi: {
    error: () => { },
    warning: () => { },
    success: () => { }
  }
}

export const useAppContext = (): AppContextValType => {
  const ac = useContext(AppContext)
  if (ac == null) {
    throw new Error('missing AppContext')
  }
  return ac
}

export default AppContext
