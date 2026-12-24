import { workScheduler, WorkSchedulerExtensionAbility } from '@kit.BackgroundTasksKit'
import { isCalendarJob, backgroundRefresh } from '../platform/Refresh'
import { AppleWire, recall } from '../platform/Cloud'
import { exclusive } from '../platform/Vault'

export default class SyncWorker extends WorkSchedulerExtensionAbility {
  private wire?: AppleWire
  private stopped: boolean = false
  onWorkStart(work: workScheduler.WorkInfo): void {
    if (!isCalendarJob(work.workId)) return
    this.stopped = false
    exclusive(this.context, async () => {
      const login = await recall()
      if (!login?.background || this.stopped) return
      const wire = new AppleWire(login)
      this.wire = wire
      try { await backgroundRefresh(this.context, wire, login) }
      finally { this.wire = undefined }
    }).catch(() => { /* Locked, busy or interrupted. Retry on the next scheduled run. */ })
  }
  onWorkStop(work: workScheduler.WorkInfo): void {
    if (!isCalendarJob(work.workId)) return
    this.stopped = true
    this.wire?.cancel()
  }
}
