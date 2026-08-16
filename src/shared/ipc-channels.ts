/** IPC channel names shared between main, preload and renderer. */
export const IPC = {
  // service control (invoke/handle)
  serviceStart: 'service:start',
  serviceStop: 'service:stop',
  serviceRestart: 'service:restart',
  serviceGetState: 'service:getState',
  serviceGetLogs: 'service:getLogs',
  // service events (main -> renderer)
  serviceStateChanged: 'service:stateChanged',
  serviceLog: 'service:log',

  // window control (send/on + invoke/handle)
  windowMinimize: 'window:minimize',
  windowToggleMaximize: 'window:toggleMaximize',
  windowClose: 'window:close',
  windowHide: 'window:hide',
  windowIsMaximized: 'window:isMaximized',
  windowMaximizedChanged: 'window:maximizedChanged',
  windowMoveBy: 'window:moveBy',

  // system (invoke/handle + send/on)
  systemGetVersion: 'system:getVersion',
  systemSetLaunchAtLogin: 'system:setLaunchAtLogin',
  systemGetLaunchAtLogin: 'system:getLaunchAtLogin',
  systemNotify: 'system:notify',

  // global shortcuts (main -> renderer)
  shortcutCommandPalette: 'shortcut:commandPalette',

  // history journal (invoke/handle)
  historyList: 'history:list',
  historyAdd: 'history:add',
  historyClear: 'history:clear',

  // auto-update (invoke/handle + send/on)
  updaterCheck: 'updater:check',
  updaterDownload: 'updater:download',
  updaterInstall: 'updater:install',
  updaterGetStatus: 'updater:getStatus',
  updaterStatusChanged: 'updater:statusChanged',

  // DSH version management (invoke/handle)
  dshVersionGet: 'dshVersion:get',
  dshVersionUpdate: 'dshVersion:update',

  // DSH theme preference persistence (invoke/handle)
  dshThemeSet: 'dshTheme:set',

  // config (invoke/handle)
  configGet: 'config:get',
  configSet: 'config:set',
  configGetThemeCss: 'config:getThemeCss',
} as const;
