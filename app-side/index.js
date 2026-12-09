import { BaseSideService } from '@zeppos/zml/base/base-side'
import { messagingPlugin } from '@zeppos/zml/2.0/module/messaging/plugin/side'

BaseSideService.use(messagingPlugin)

const KEY_DHIKRS = 'dhikrs'

// The list the phone settings page saved, as an array.
function readList() {
  try {
    const list = JSON.parse(settings.settingsStorage.getItem(KEY_DHIKRS) || '[]')
    return Array.isArray(list) ? list : []
  } catch (e) {
    return []
  }
}

AppSideService(
  BaseSideService({
    onInit() {
      // Push the list to the watch whenever it changes on the phone.
      settings.settingsStorage.addListener('change', ({ key }) => {
        if (key === KEY_DHIKRS) {
          this.call({ type: 'DHIKRS', list: readList() })
        }
      })
    },

    // The watch asks for the list when its list page opens.
    onRequest(req, res) {
      if (req.type === 'GET_DHIKRS') {
        res(null, { list: readList() })
      }
    }
  })
)
