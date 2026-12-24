import { UIAbility } from '@kit.AbilityKit'
import { window } from '@kit.ArkUI'
import { hilog } from '@kit.PerformanceAnalysisKit'

export default class EntryAbility extends UIAbility {
  onWindowStageCreate(stage: window.WindowStage): void {
    stage.loadContent('pages/Index', (error) => {
      if (error?.code) {
        hilog.error(0x0001, 'HarborDAV', 'Page load failed: %{public}d', error.code)
        return
      }
      try {
        const main = stage.getMainWindowSync()
        const background = '#F3F5FB'
        main.setWindowBackgroundColor(background)
        main.setWindowSystemBarProperties({
          statusBarColor: background, navigationBarColor: background,
          statusBarContentColor: '#162342', navigationBarContentColor: '#162342'
        }).catch(() => { hilog.warn(0x0001, 'HarborDAV', 'System bar color unavailable') })
      } catch (e) {
        hilog.warn(0x0001, 'HarborDAV', 'Window color unavailable')
      }
    })
  }
}
