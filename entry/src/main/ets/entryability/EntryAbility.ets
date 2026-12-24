import { ConfigurationConstant, UIAbility } from '@kit.AbilityKit'
import { BusinessError } from '@kit.BasicServicesKit'
import { window } from '@kit.ArkUI'
import { hilog } from '@kit.PerformanceAnalysisKit'

export default class EntryAbility extends UIAbility {
  private mainWindow?: window.Window

  onCreate(): void {
    try {
      this.context.getApplicationContext().setColorMode(ConfigurationConstant.ColorMode.COLOR_MODE_NOT_SET)
    } catch (e) {
      hilog.warn(0x0001, 'HarborDAV', 'System theme unavailable')
    }
  }

  // Window APIs take literal colors, unlike ArkUI's dynamically resolved resources.
  private windowColor(name: string): string {
    const color = this.context.resourceManager.getColorByNameSync(name)
    return '#' + (color & 0xffffff).toString(16).padStart(6, '0')
  }

  private applyWindowTheme(): void {
    const main = this.mainWindow
    if (!main) return
    try {
      const background = this.windowColor('start_window_background')
      const content = this.windowColor('text_primary')
      main.setWindowBackgroundColor(background)
      main.setWindowSystemBarProperties({
        statusBarColor: background, navigationBarColor: background,
        statusBarContentColor: content, navigationBarContentColor: content
      }).catch(() => { hilog.warn(0x0001, 'HarborDAV', 'System bar color unavailable') })
    } catch (e) {
      hilog.warn(0x0001, 'HarborDAV', 'Window color unavailable')
    }
  }

  onWindowStageCreate(stage: window.WindowStage): void {
    stage.loadContent('pages/Index', (error: BusinessError) => {
      if (error?.code) {
        hilog.error(0x0001, 'HarborDAV', 'Page load failed: %{public}d', error.code)
        return
      }
      try {
        this.mainWindow = stage.getMainWindowSync()
        this.applyWindowTheme()
      } catch (e) {
        hilog.warn(0x0001, 'HarborDAV', 'Main window unavailable')
      }
    })
  }

  onConfigurationUpdate(): void {
    this.applyWindowTheme()
  }

  onForeground(): void {
    this.applyWindowTheme()
  }

  onWindowStageDestroy(): void {
    this.mainWindow = undefined
  }
}
