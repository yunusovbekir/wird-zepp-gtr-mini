import { BaseApp } from '@zeppos/zml/base/base-app'
import { appPlugin } from '@zeppos/zml/2.0/module/messaging/plugin/app'

BaseApp.use(appPlugin)

App(
  BaseApp({
    globalData: {},
    onCreate() {
      console.log('app on create invoke')
    },

    onDestroy() {
      console.log('app on destroy invoke')
    }
  })
)
