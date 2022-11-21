import React, { useContext } from 'react'

import { ConsolePromptRoutes } from './CommonCodes/consolePrompts'

interface AppContextProps {
  title: string | undefined
  topBarHeight: number
  sentConsoleMsgLanguages: Partial<Record<keyof typeof ConsolePromptRoutes, string[]>>
  channelButtonX?: number
  channelButtonY?: number
  channelButtonCoordUpdater?: () => void
}

interface AppContextValType {
  context: AppContextProps
  updateContext: (c: Partial<AppContextProps>) => void
}

const AppContext = React.createContext<AppContextValType | null>(null)

export const EMPTY_APP_CONTEXT: AppContextProps = {
  title: undefined,
  topBarHeight: 0,
  sentConsoleMsgLanguages: {}
}

export const useAppContext = (): AppContextValType => {
  const ac = useContext(AppContext)
  if (ac == null) {
    throw new Error('missing AppContext')
  }
  return ac
}

export default AppContext
