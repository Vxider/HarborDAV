import { inspectSources } from '../platform/Sources'
import { util } from '@kit.ArkTS'
import { common } from '@kit.AbilityKit'
import { display, LengthMetrics } from '@kit.ArkUI'
import { Book, Cache, CalendarSync, Contacts, ContactDiff, ContactConflict, ContactReview, Dav, Link, compactPhone, titleFor } from '../core/index'
import { AppleWire, Login, remember, recall, forget } from '../platform/Cloud'
import { matchingExistingCalendars, openCalendar, Session } from '../platform/Calendar'
import { exclusive, openVault } from '../platform/Vault'
import { INTERVALS, DEFAULT_INTERVAL, schedule, refreshContacts, calendarTimeKey, calendarSelectionKey,
  selectedCalendars, cachedBooks, saveBooks, clearCatalogs, addressChoiceKey } from '../platform/Refresh'
import { openContacts } from '../platform/Group'
import { CONTACT_PROBE, CONTACT_SYNC } from '../platform/Mode'

function intervalLabel(minutes: number): string {
  return minutes < 60 ? minutes + ' 分钟' : minutes / 60 + ' 小时'
}

function syncTime(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '暂无记录'
  const date = new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return month + '/' + day + '  ' + hours + ':' + minutes
}

const intervalOptions: SelectOption[] = INTERVALS.map((minutes: number): SelectOption => {
  return { value: intervalLabel(minutes) }
})
const SCROLL_BAR_TRACK_HEIGHT = LengthMetrics.vp(90)
const WIDE_MARGIN: number = 12
const PANE_GAP: number = 12

// Measure the content window in vp so split-screen and the outer display
// can return to a compact layout without changing application state.
function splitWidth(width: number, height: number): boolean {
  return width >= 620 && height > 0 && width >= height
}

interface CalendarResult {
  url: string
  local: boolean
  pending: Link[]
}

interface CalendarContext {
  session: Session
  sync: CalendarSync
}

class ReviewRows implements IDataSource {
  private rows: ContactDiff[] = []
  private listeners: Set<DataChangeListener> = new Set()
  totalCount(): number { return this.rows.length }
  getData(index: number): ContactDiff { return this.rows[index] }
  registerDataChangeListener(listener: DataChangeListener): void { this.listeners.add(listener) }
  unregisterDataChangeListener(listener: DataChangeListener): void { this.listeners.delete(listener) }

  replace(rows: ContactDiff[]): void {
    this.rows = rows
    this.listeners.forEach((listener: DataChangeListener) => { listener.onDataReloaded() })
  }

  remove(id: string): void {
    const at = this.rows.findIndex((row: ContactDiff) => row.id === id)
    if (at < 0) return
    this.rows.splice(at, 1)
    this.listeners.forEach((listener: DataChangeListener) => { listener.onDataDelete(at) })
  }
}

@Entry
@Component
struct Index {
  @State wide: boolean = false
  @State paneGap: number = PANE_GAP
  @State leftPane: number = 300
  @State contactsDetail: boolean = false
  @State preparingContacts: boolean = false
  @State reviewStage: string = ''
  @State reviewError: string = ''
  private previewWire?: AppleWire

  private arrange(width: number, height: number): void {
    this.wide = splitWidth(width, height)
    if (!this.wide) return
    let gap = PANE_GAP
    let center = Math.min(424, Math.max(310, width * 0.43))
    try {
      if (display.isFoldable()) {
        center = width / 2
        const screen = display.getDefaultDisplaySync()
        const ui = this.getUIContext()
        const screenWidth = ui.px2vp(screen.width)
        if (Math.abs(screenWidth - width) < 48) {
          for (const rect of screen.getLiveCreaseRegion().creaseRects) {
            if (rect.height <= rect.width) continue
            const x = ui.px2vp(rect.left + rect.width / 2) - (screenWidth - width) / 2
            const space = Math.max(PANE_GAP, ui.px2vp(rect.width) + 8)
            if (Math.min(x, width - x) - space / 2 - WIDE_MARGIN >= 280) {
              center = x
              gap = space
              break
            }
          }
        }
      }
    } catch (e) { /* Some windows do not expose a live crease. */ }
    this.paneGap = gap
    this.leftPane = Math.floor(center - gap / 2 - WIDE_MARGIN)
  }

  @State user: string = ''
  @State password: string = ''
  @State china: boolean = true
  @State connected: boolean = false
  @State restoring: boolean = true
  @State busy: boolean = false
  @State calendarBusy: boolean = false
  @State schedulePending: boolean = false
  @State syncQueued: boolean = false
  private selectionCache?: Cache
  private pendingBooks: Set<string> = new Set()
  private queuedActions: Array<() => void> = []
  @State results: CalendarResult[] = []
  @State notice: string = ''
  @State error: boolean = false
  @State calendars: Book[] = []
  @State addresses: Book[] = []
  @State addressUrl: string = ''
  @State addressHint: string = ''
  @State enabledUrls: string[] = []
  @State intervalMinutes: number = DEFAULT_INTERVAL
  @State toggleRevision: number = 0
  @State switchingUrl: string = ''
  @State contactsTitle: string = ''
  @State sources: string = ''
  @State autoSync: boolean = false
  @State lastSync: number = 0
  private calendarCompleted: boolean = false
  @State skippedCards: number = 0
  @State reviewing: boolean = false
  @State differences: ContactDiff[] = []
  private reviewRows: ReviewRows = new ReviewRows()
  @State visibleCount: number = 0
  @State reviewFilter: string = '全部'
  @State reviewQuery: string = ''
  @State pendingContact: string = ''
  @State contactDirection: string = ''
  @State reviewMessage: string = ''
  @State savingContact: boolean = false
  @State mergeChoices: string[] = []
  private diffScroller: Scroller = new Scroller()
  @State hasReview: boolean = false
  private review?: ContactReview
  private client?: Contacts
  @State online: boolean = false
  @State deletion: string = ''
  private account?: Login
  private wire?: AppleWire
  private activeAddress?: Book
  private contexts: Map<string, CalendarContext> = new Map()
  @State systemMinutes: number = 0
  private lastCalendarRefresh: number = Date.now()
  private monitor: number = -1
  private checking: boolean = false
  private pageVisible: boolean = false
  private resumePending: boolean = false

  aboutToAppear(): void {
    this.restoreHome()
  }

  private async restoreHome(): Promise<void> {
    // Read the last snapshot before competing with a background sync for the write lock.
    try {
      const login = await recall()
      if (!login) return
      const cache = await openVault(this.ctx())
      this.selectionCache = cache
      this.user = login.user
      this.china = login.china
      this.account = login
      this.wire = new AppleWire(login)
      this.lastSync = Number(cache.get(calendarTimeKey(login)) ?? '0')
      this.enabledUrls = selectedCalendars(cache, login)
      this.calendars = cachedBooks(cache, login, false)
      this.addresses = cachedBooks(cache, login, true)
      this.addressUrl = cache.get(addressChoiceKey(login)) ?? ''
      this.autoSync = !!login.background
      this.intervalMinutes = login.intervalMinutes && INTERVALS.includes(login.intervalMinutes) ?
        login.intervalMinutes : DEFAULT_INTERVAL
      this.connected = true
      this.restoring = false
      await this.task(async () => {
        if (login.background) {
          try { this.systemMinutes = await schedule(this.ctx(), true, this.intervalMinutes) }
          catch (e) { this.systemMinutes = 0 }
        }
        await this.connect(login, false)
      })
    } catch (e) {
      this.error = true
      this.notice = (e as Error).message || '无法加载本地数据，请解锁设备后重试'
    } finally {
      this.restoring = false
    }
  }

  onPageShow(): void {
    this.pageVisible = true
    if (this.monitor === -1) {
      this.monitor = setInterval(() => { this.checkLocalChanges() }, 45000)
    }
    if (!this.connected || this.deletion || this.switchingUrl || this.reviewing) return
    if (this.busy) {
      this.resumePending = true
      return
    }
    this.resumeSync()
  }

  onPageHide(): void {
    this.pageVisible = false
  }

  aboutToDisappear(): void {
    this.pageVisible = false
    this.resumePending = false
    if (this.monitor !== -1) clearInterval(this.monitor)
    this.monitor = -1
  }

  private resumeSync(): void {
    if (this.busy || this.savingContact) {
      this.syncQueued = true
      return
    }
    this.task(async () => {
      if (!this.online && this.account) await this.connect(this.account, false)
      else await this.refreshSelected()
    })
  }

  private async checkLocalChanges(): Promise<void> {
    if (this.checking || this.busy || this.reviewing || !this.online || !this.connected || this.deletion ||
      this.switchingUrl || (!this.pageVisible && !this.autoSync)) return
    this.checking = true
    try {
      if (this.autoSync && this.enabledUrls.length > 0 &&
        Date.now() - this.lastCalendarRefresh >= this.intervalMinutes * 60000) {
        this.lastCalendarRefresh = Date.now()
        await this.task(async () => { await this.refreshSelected(!this.pageVisible) })
        return
      }
      const changed: Book[] = []
      for (const book of this.calendars) {
        if (this.busy || !this.connected) return
        const context = this.contexts.get(book.url)
        if (!context || book.readOnly || !this.enabledUrls.includes(book.url)) continue
        try {
          if (await context.sync.localChanged(context.session.state) &&
            this.contexts.get(book.url) === context) changed.push(book)
        } catch (e) { continue }
      }
      if (!changed.length || this.busy || this.reviewing || this.deletion || this.switchingUrl ||
        (!this.pageVisible && !this.autoSync)) return
      await this.task(async () => {
        const failures: string[] = []
        for (const book of changed) {
          if (!this.enabledUrls.includes(book.url)) continue
          try { await this.syncBook(book, false, !this.pageVisible) }
          catch (e) { if (this.enabledUrls.includes(book.url)) failures.push(book.title + ' · ' + (e as Error).message) }
        }
        if (failures.length) throw new Error(failures.join('\n'))
      })
    } finally { this.checking = false }
  }

  private drainQueue(): void {
    if (this.busy || this.savingContact) return
    const next = this.queuedActions.shift()
    if (next) {
      next()
      return
    }
    if (!this.connected) return
    if (this.syncQueued || this.pendingBooks.size > 0) {
      const all = this.syncQueued
      const urls = Array.from(this.pendingBooks)
      this.syncQueued = false
      this.pendingBooks.clear()
      this.resumePending = false
      if (!this.enabledUrls.length) return
      if (all || !this.online) this.resumeSync()
      else this.task(async () => { await this.refreshSelected(false, urls) })
    } else if (this.resumePending) {
      this.resumePending = false
      if (this.pageVisible && !this.deletion && !this.switchingUrl && !this.reviewing) this.resumeSync()
    }
  }

  private async task(action: () => Promise<void>): Promise<void> {
    if (this.busy || this.savingContact) {
      await new Promise<void>((resolve) => {
        this.queuedActions.push(() => { this.task(action).finally(() => resolve()) })
      })
      return
    }
    this.busy = true
    this.calendarCompleted = false
    this.error = false
    this.notice = ''
    try {
      await exclusive(this.ctx(), async () => {
        const cache = await openVault(this.ctx())
        if (this.account) this.lastSync = Number(cache.get(calendarTimeKey(this.account)) ?? '0')
        await action()
        if (this.calendarCompleted && this.account) {
          const completed = Date.now()
          cache.set(calendarTimeKey(this.account), String(completed))
          this.lastSync = completed
        }
      })
    } catch (e) {
      this.error = true
      this.notice = (e as Error).message || '同步未完成，请检查网络和权限'
    } finally {
      this.busy = false
      this.calendarBusy = false
      this.drainQueue()
    }
  }

  private async connect(login: Login, save: boolean): Promise<void> {
    if (!login.user.includes('@') || login.user.includes(':') ||
        !/^[a-zA-Z]{4}(-?[a-zA-Z]{4}){3}$/.test(login.password)) {
      throw new Error('请输入 Apple 账户邮箱和 16 位 App 专用密码。请勿输入账户主密码。')
    }
    this.calendarBusy = true
    const wire = new AppleWire(login)
    const dav = new Dav(wire)
    const vault = await openVault(this.ctx())
    let books: Book[] = []
    let calendarError = ''
    let addressError = ''
    let selectionNotice = ''
    try { books = await dav.discover(false, login.china) }
    catch (e) { calendarError = '日历 · ' + (e as Error).message }
    if (save) {
      let addresses: Book[] = []
      if (CONTACT_SYNC) {
        try { addresses = await dav.discover(true, login.china) }
        catch (e) { addressError = '通讯录 · ' + (e as Error).message }
      }
      if (!books.length && !addresses.length) throw new Error(calendarError + '\n' + addressError)
      let existingCalendars: string[] = []
      try { existingCalendars = await matchingExistingCalendars(this.ctx(), login.user, books, vault) }
      catch (e) { selectionNotice = '无法检查已有系统日历，登录后可手动开启同步。' }
      await remember(login)
      vault.drop(calendarSelectionKey(login))
      if (existingCalendars.length) {
        vault.set(calendarSelectionKey(login), JSON.stringify(existingCalendars))
      }
      this.addresses = addresses
      this.addressUrl = ''
      this.addressHint = addressError ? '暂时无法连接通讯录，点「同步」重试。' : ''
      saveBooks(vault, login, true, addresses)
      this.password = ''
      this.account = login
      this.connected = true
    }
    this.selectionCache = vault
    this.wire = wire
    this.online = books.length > 0
    this.enabledUrls = selectedCalendars(vault, login)
    if (!this.online) {
      this.error = true
      this.notice = this.calendars.length ? '正在显示本地日历列表，' + calendarError : calendarError
      return
    }
    saveBooks(vault, login, false, books)
    if (JSON.stringify(this.calendars) !== JSON.stringify(books)) this.calendars = books
    this.contexts.clear()
    this.results = []
    this.notice = [addressError, selectionNotice].filter((message: string) => message.length > 0).join('\n')
    this.error = !!addressError || !!selectionNotice
    await this.refreshSelected()
  }

  private async refreshSelected(background: boolean = false, selected?: string[]): Promise<void> {
    this.calendarBusy = true
    this.lastCalendarRefresh = Date.now()
    const failures: string[] = []
    const urls = selected ?? this.enabledUrls.slice()
    for (const url of urls) {
      if (!this.enabledUrls.includes(url)) continue
      this.pendingBooks.delete(url)
      const book = this.calendars.find((b: Book) => b.url === url)
      if (!book || book.readOnly) {
        failures.push(book ? book.title + ' 已变为只读' : '未找到已启用的日历，已保留原绑定')
        continue
      }
      try { await this.syncBook(book, false, background) }
      catch (e) { if (this.enabledUrls.includes(book.url)) failures.push(book.title + ' · ' + (e as Error).message) }
    }
    if (failures.length > 0) throw new Error(failures.join('\n'))
  }

  private toggleBook(book: Book, enabled: boolean): void {
    if (enabled === this.enabledUrls.includes(book.url) || !this.account || !this.selectionCache) return
    const urls = enabled ? this.enabledUrls.concat(book.url) : this.enabledUrls.filter((url: string) => url !== book.url)
    try {
      this.selectionCache.set(calendarSelectionKey(this.account), JSON.stringify(urls))
    } catch (e) {
      this.error = true
      this.notice = '日历选择未能保存，请重试'
      this.toggleRevision++
      return
    }
    this.enabledUrls = urls
    if (enabled) {
      this.pendingBooks.add(book.url)
      this.drainQueue()
    } else {
      this.pendingBooks.delete(book.url)
      if (!urls.length) this.syncQueued = false
      this.contexts.delete(book.url)
      this.results = this.results.filter((r: CalendarResult) => r.url !== book.url)
      this.deletion = ''
      this.switchingUrl = ''
    }
  }

  private async syncBook(book: Book, switchToLocal: boolean = false, background: boolean = false): Promise<void> {
    if (!this.wire || !this.account) throw new Error('请先登录')
    if (!this.enabledUrls.includes(book.url)) return
    this.calendarBusy = true
    const isEnabled = (): boolean => this.enabledUrls.includes(book.url)
    if (switchToLocal) this.contexts.delete(book.url)
    this.results = this.results.filter((r: CalendarResult) => r.url !== book.url)
    this.deletion = ''
    this.switchingUrl = ''
    if (switchToLocal) {
      const old = await openCalendar(this.ctx(), this.user, book)
      if (old.state.calendarType !== 'local') {
        const previous = new CalendarSync(this.user, book, this.wire, old.calendar, old.store)
        const check = await previous.run(old.state, isEnabled)
        if (check.conflicts || check.missing || check.skipped) {
          throw new Error('原日历有冲突、待确认或跳过的日程，请先同步并核对后再切换')
        }
      }
    }
    if (!isEnabled()) return
    let session = await openCalendar(this.ctx(), this.user, book, background, switchToLocal)
    let renamed = false
    let oldCalendarNotice = ''
    if (!switchToLocal && !background && session.state.calendarType === 'local' &&
      session.displayName !== titleFor(book)) {
      const previous = new CalendarSync(this.user, book, this.wire, session.calendar, session.store)
      const check = await previous.run(session.state, isEnabled)
      if (check.conflicts || check.missing || check.skipped) {
        oldCalendarNotice = '旧本地日历仍有冲突、待确认或跳过的日程；旧副本已保留，请先核对后再隐藏。'
      }
      if (!isEnabled()) return
      session = await openCalendar(this.ctx(), this.user, book, false, false, true)
      renamed = true
    }
    const sync = new CalendarSync(this.user, book, this.wire, session.calendar, session.store)
    const report = await sync.run(session.state, isEnabled)
    if (!isEnabled()) return
    const local = session.state.calendarType === 'local'
    if (switchToLocal && local) {
      if (report.conflicts || report.missing || report.skipped) {
        throw new Error('本地副本同步不完整，仍使用原日历，请核对后重试')
      }
      const cache = await openVault(this.ctx())
      cache.set('use-local:' + session.state.key, '1')
      this.notice = '已切换至本地日历。请在系统日历中隐藏旧副本，避免重复显示。'
    } else if (renamed && local) {
      this.notice = [
        '已改用与 iCloud 同名的本地日历。旧日历保留，可在系统日历中隐藏。',
        oldCalendarNotice
      ].filter((message: string) => message.length > 0).join('\n')
    }
    this.contexts.set(book.url, { session: session, sync: sync })
    if (report.conflicts > 0) {
      this.notice = [this.notice, '「' + book.title + '」两端都有修改，已保留原数据']
        .filter((message: string) => message.length > 0).join('\n')
    }
    const result: CalendarResult = {
      url: book.url,
      local: local,
      pending: session.state.pending.slice()
    }
    this.results = this.results.concat(result)
    this.calendarCompleted = true
  }

  private async deleteDay(bookUrl: string, url: string): Promise<void> {
    this.deletion = ''
    const context = this.contexts.get(bookUrl)
    if (!context || !this.enabledUrls.includes(bookUrl) ||
        JSON.stringify(context.session.store.load()) !== JSON.stringify(context.session.state)) {
      throw new Error('日历已更新，请先重新同步并核对日程')
    }
    await context.sync.confirmDeletion(context.session.state, url)
    this.results = this.results.map((r: CalendarResult): CalendarResult => {
      if (r.url !== bookUrl) return r
      return { url: bookUrl, local: r.local, pending: context.session.state.pending.slice() }
    })
    this.notice = '已从 iCloud 删除该日程'
  }

  private ctx(): common.UIAbilityContext {
    return this.getUIContext().getHostContext() as common.UIAbilityContext
  }

  private selectPane(contacts: boolean): void {
    if ((this.busy && !this.calendarBusy) || this.savingContact || this.preparingContacts) return
    this.pendingContact = ''
    this.deletion = ''
    this.switchingUrl = ''
    this.contactsDetail = contacts
    this.reviewing = contacts && this.review !== undefined
  }

  private async startContactReview(): Promise<void> {
    if ((this.busy && !this.calendarBusy) || this.savingContact || this.preparingContacts || !this.account) return
    if (this.reviewing && this.hasReview) return
    if (!this.reviewing) this.selectPane(true)
    if (this.hasReview) return

    // Present the sheet before any discovery, permission requests or cache work.
    const wire = new AppleWire(this.account)
    this.previewWire = wire
    this.reviewError = ''
    this.addressHint = ''
    this.reviewStage = this.calendarBusy ? '日历同步结束后开始核对…' : '正在连接 iCloud 通讯录…'
    this.preparingContacts = true
    this.reviewing = true
    try {
      await this.task(async () => {
        try {
          wire.ensureActive()
          this.reviewStage = '正在连接 iCloud 通讯录…'
          await new Promise<void>((resolve) => { setTimeout(() => resolve(), 16) })
          wire.ensureActive()
          await this.previewContacts(wire)
        } catch (e) {
          if (this.previewWire === wire) {
            this.reviewError = (e as Error).message || '无法核对联系人，请重试'
          }
        }
      })
      if (this.previewWire === wire && !this.hasReview && !this.reviewError && !this.addressHint) {
        this.reviewError = this.notice || '未能开始核对，请重试'
      }
    } finally {
      if (this.previewWire === wire) this.previewWire = undefined
      this.preparingContacts = false
    }
  }

  onBackPress(): boolean {
    if (!this.connected || !this.wide) return false
    if (this.savingContact) return true
    if (this.pendingContact || this.deletion || this.switchingUrl) {
      this.pendingContact = ''
      this.deletion = ''
      this.switchingUrl = ''
    } else if (this.reviewing) {
      this.closeReview()
    } else if (this.contactsDetail) {
      this.selectPane(false)
    } else return false
    return true
  }

  private async previewContacts(wire: AppleWire): Promise<void> {
    const login = this.account
    if (!login) throw new Error('请重新连接 iCloud')
    this.addressHint = ''
    const cache = await openVault(this.ctx())
    const requested = this.addressUrl
    try {
      const addresses = await new Dav(wire).discover(true, login.china)
      wire.ensureActive()
      saveBooks(cache, login, true, addresses)
      this.addresses = addresses
      if (requested && !addresses.some((b: Book) => b.url === requested)) {
        this.addressUrl = ''
        cache.drop(addressChoiceKey(login))
        this.addressHint = '原通讯录已变化，请核对后重新同步。'
        return
      }
    } catch (e) {
      wire.ensureActive()
      this.addressHint = '无法连接通讯录，请检查网络和账户地区后重试。'
      throw new Error((e as Error).message || this.addressHint)
    }
    const book = this.addresses.length === 1 ? this.addresses[0] :
      this.addresses.find((b: Book) => b.url === this.addressUrl)
    if (!book) {
      this.addressHint = this.addresses.length ? '请先选择一本通讯录。' : '未找到通讯录，请稍后重试。'
      return
    }
    this.reviewStage = '正在检查通讯录权限…'
    const device = await openContacts(this.ctx(), () => { wire.ensureActive() })
    wire.ensureActive()
    this.reviewStage = '正在获取 iCloud 联系人…'
    const result = await refreshContacts(this.ctx(), login, book, wire)
    wire.ensureActive()
    this.reviewStage = '正在读取手机通讯录…'
    cache.set(addressChoiceKey(login), book.url)
    this.addressUrl = book.url
    this.activeAddress = book
    this.contactsTitle = book.title
    this.skippedCards = result.data.skipped
    const review = new ContactReview(cache, login.user, book, device)
    const differences = await review.preview(result.data.people, result.client.items(), async () => {
      wire.ensureActive()
      this.reviewStage = '正在比对手机和 iCloud 的联系人…'
      await new Promise<void>((resolve) => { setTimeout(() => resolve(), 16) })
      wire.ensureActive()
    })
    wire.ensureActive()
    const additions = review.additions()
    const completed = new Set<string>()
    let phone = 0
    let cloud = 0
    let failed = 0
    if (additions.length) {
      this.reviewStage = '正在核对名片版本…'
      const tags = await new Dav(wire).index(book)
      for (const id of additions) {
        wire.ensureActive()
        this.reviewStage = '正在合并联系人 ' + (completed.size + failed + 1) + ' / ' + additions.length
        try {
          const destination = await review.applyAddition(id, tags, result.client)
          if (destination === 'cloud') cloud++
          else if (destination === 'phone') phone++
          completed.add(id)
        } catch (e) {
          failed++
          const row = differences.find((d: ContactDiff) => d.id === id)
          if (row) row.status = (e as Error).message || '合并未确认，请返回后重新同步核对'
        }
      }
    }
    wire.ensureActive()
    this.differences = differences.filter((d: ContactDiff) => !completed.has(d.id))
    this.review = review
    this.hasReview = true
    this.client = result.client
    this.mergeChoices = []
    this.pendingContact = ''
    this.contactDirection = ''
    this.reviewMessage = additions.length ? '已补到手机 ' + phone + ' 位 · 已补到 iCloud ' + cloud + ' 位' +
      (failed ? ' · 需核对 ' + failed + ' 位' : '') : ''
    this.reviewFilter = '全部'
    this.reviewQuery = ''
    this.refreshReviewRows()
  }

  private closeReview(): void {
    const wire = this.previewWire
    this.previewWire = undefined
    this.reviewing = false
    this.reviewStage = ''
    this.reviewError = ''
    this.addressHint = ''
    wire?.cancel()
    this.contactsDetail = false
    this.activeAddress = undefined
    this.differences = []
    this.reviewRows.replace([])
    this.visibleCount = 0
    this.pendingContact = ''
    this.contactDirection = ''
    this.reviewMessage = ''
    this.reviewFilter = '全部'
    this.reviewQuery = ''
    this.review = undefined
    this.hasReview = false
    this.client = undefined
  }

  private refreshReviewRows(): void {
    const search = this.reviewQuery.trim().toLowerCase()
    const number = compactPhone(search)
    const phoneSearch = /^\+?[0-9]+$/.test(number)
    const rows = this.differences.filter((d: ContactDiff) => {
      if (this.reviewFilter !== '全部' && d.kind !== this.reviewFilter) return false
      if (!search || d.title.toLowerCase().includes(search)) return true
      return d.phone.concat(d.cloud).some((line: string) =>
        line.toLowerCase().includes(search) || (phoneSearch && line.startsWith('电话') && line.includes(number)))
    })
    this.reviewRows.replace(rows)
    this.visibleCount = rows.length
  }

  private resetReviewFilter(): void {
    this.mergeChoices = []
    this.pendingContact = ''
    this.reviewMessage = ''
    this.refreshReviewRows()
    if (this.visibleCount) this.diffScroller.scrollEdge(Edge.Top)
  }

  @Builder
  reviewTab(kind: string) {
    Button() {
      Text(kind).fontSize(13).minFontSize(10).maxFontSize(13).maxLines(1)
        .fontColor(this.reviewFilter === kind ? $r('app.color.on_action') : $r('app.color.text_primary'))
    }.enabled(!this.savingContact).height(34).padding(0).layoutWeight(kind === '仅 iCloud' ? 1.25 : 1)
      .backgroundColor(this.reviewFilter === kind ? $r('app.color.action') : $r('app.color.surface'))
      .onClick(() => {
        this.reviewFilter = kind
        this.resetReviewFilter()
      })
  }

  private finishContact(diff: ContactDiff, message: string): void {
    this.pendingContact = ''
    this.differences = this.differences.filter((d: ContactDiff) => d.id !== diff.id)
    this.reviewRows.remove(diff.id)
    this.visibleCount = this.reviewRows.totalCount()
    this.reviewMessage = message
    this.mergeChoices = []
  }

  private chooseField(key: string, side: string): void {
    this.mergeChoices = this.mergeChoices.filter((v: string) => !v.startsWith(key + ':')).concat(key + ':' + side)
  }

  private chooseContact(diff: ContactDiff, direction: string): void {
    this.mergeChoices = []
    this.pendingContact = diff.id
    this.contactDirection = direction
    this.reviewMessage = ''
  }

  private async confirmContact(diff: ContactDiff): Promise<void> {
    const book = this.activeAddress
    const review = this.review
    const client = this.client
    const wire = this.wire
    const direction = this.contactDirection
    const choices = this.mergeChoices.slice()
    if (this.busy || this.savingContact || !review || !client || !wire || !book || this.pendingContact !== diff.id) return
    this.savingContact = true
    this.reviewMessage = direction === 'delete' ? '正在重新核对两端名片…' : '正在核对并保存…'
    try {
      await exclusive(this.ctx(), async () => {
        if (direction === 'delete') {
          const current = new Contacts(book, wire)
          current.restore(client.items())
          const fresh = await current.refresh()
          await review.deleteOne(diff.id, fresh.people, fresh.skipped, async (url: string, etag: string) => {
            await current.remove(url, etag)
          })
          return
        }
        const tags = await new Dav(wire).index(book)
        await review.applyOne(diff.id, direction, tags, client, util.generateRandomUUID(), choices)
      })
      if (this.review === review) {
        const message = direction === 'delete' ? (diff.kind === '仅手机' ? '已从手机删除' : '已从 iCloud 删除') :
          direction === 'merge' ? '已合并到两端' : direction === 'upload' ? '已写入 iCloud' : '已写入手机'
        this.finishContact(diff, diff.title + ' · ' + message)
      }
    } catch (e) {
      this.reviewMessage = (e as Error).message || '保存失败，请重新核对'
      this.pendingContact = ''
    } finally {
      this.savingContact = false
      this.drainQueue()
    }
  }

  private updateSchedule(enabled: boolean, minutes: number): void {
    if (this.schedulePending || (enabled === this.autoSync && minutes === this.intervalMinutes)) return
    this.schedulePending = true
    this.task(async () => {
      const login = this.account
      if (!login) return
      const actual = await schedule(this.ctx(), enabled, minutes)
      login.background = enabled
      login.intervalMinutes = minutes
      try { await remember(login) }
      catch (e) {
        login.background = this.autoSync
        login.intervalMinutes = this.intervalMinutes
        this.systemMinutes = await schedule(this.ctx(), this.autoSync, this.intervalMinutes)
        throw new Error('无法更新安全存储，后台设置未保存')
      }
      this.autoSync = enabled
      this.intervalMinutes = minutes
      this.systemMinutes = actual
      this.lastCalendarRefresh = Date.now()
    }).finally(() => {
      this.schedulePending = false
      this.toggleRevision++
    })
  }

  private async disconnect(): Promise<void> {
    if (this.autoSync) await schedule(this.ctx(), false)
    const cache = await openVault(this.ctx())
    if (this.account) {
      cache.drop(calendarSelectionKey(this.account))
      cache.drop(calendarTimeKey(this.account))
      clearCatalogs(cache, this.account)
    }
    await forget()
    cache.clearContacts()
    this.autoSync = false
    this.online = false
    this.closeReview()
    this.lastSync = 0
    this.wire = undefined
    this.selectionCache = undefined
    this.pendingBooks.clear()
    this.syncQueued = false
    this.account = undefined
    this.contexts.clear()
    this.activeAddress = undefined
    this.results = []
    this.addresses = []
    this.addressUrl = ''
    this.addressHint = ''
    this.calendars = []
    this.contactsTitle = ''
    this.enabledUrls = []
    this.intervalMinutes = DEFAULT_INTERVAL
    this.switchingUrl = ''
    this.user = ''
    this.password = ''
    this.sources = ''
    this.deletion = ''
    this.connected = false
    this.notice = '已退出，系统联系人和日历已保留。'
  }

  @Builder
  heading(title: string, hint: string) {
    Column({space: 5}) {
      Text(title).fontSize(20).fontWeight(FontWeight.Bold).fontColor($r('app.color.text_primary'))
      Text(hint).fontSize(13).fontColor($r('app.color.text_secondary')).lineHeight(20)
    }.alignItems(HorizontalAlign.Start).width('100%')
  }

  @Builder
  loginPanel() {
    Column({ space: 15 }) {
      this.heading('连接 iCloud', '仅使用 Apple 账户的 App 专用密码。凭据保存在本机安全存储中。')
      TextInput({placeholder:'Apple 账户邮箱',text:this.user})
        .fontColor($r('app.color.text_primary')).placeholderColor($r('app.color.text_secondary'))
        .backgroundColor($r('app.color.start_window_background'))
        .enabled(!this.busy).type(InputType.Email).onChange((v:string) => { this.user = v })
      TextInput({placeholder:'xxxx-xxxx-xxxx-xxxx',text:this.password})
        .fontColor($r('app.color.text_primary')).placeholderColor($r('app.color.text_secondary'))
        .backgroundColor($r('app.color.start_window_background'))
        .enabled(!this.busy).type(InputType.Password).onChange((v:string) => { this.password = v })
      Row() {
        Text('中国大陆 iCloud 通讯录').fontColor($r('app.color.text_primary')).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.china}).enabled(!this.busy).selectedColor($r('app.color.action'))
          .onChange((v:boolean) => { this.china = v })
      }.width('100%')
      Button('登录').enabled(!this.busy && !this.savingContact).width('100%')
        .backgroundColor($r('app.color.action')).fontColor($r('app.color.on_action')).height(48)
        .onClick(() => {
          const login: Login = {user:this.user.trim(),password:this.password.trim(),china:this.china}
          this.task(async () => { await this.connect(login,true) })
        })
      Text('可在 account.apple.com 的「登录和安全」中生成 App 专用密码。')
        .fontSize(13).fontColor($r('app.color.text_secondary')).lineHeight(20)
    }.padding(20).backgroundColor($r('app.color.surface')).borderRadius(22).width('100%')
  }

  @Builder
  calendarStatus(book: Book, result: CalendarResult) {
    if (!result.local && !result.pending.length) {
      if (this.switchingUrl === book.url) {
        Text('先同步原日历，再从 iCloud 下载到独立本地日历。旧副本保留，切换后停止同步旧副本。')
          .fontColor($r('app.color.text_secondary')).fontSize(13)
        Row({space:8}) {
          Button('确认切换').enabled(!this.busy && !this.savingContact)
            .backgroundColor($r('app.color.action')).fontColor($r('app.color.on_action'))
            .onClick(() => { this.task(async () => { await this.syncBook(book, true) }) })
          Button('取消').enabled(!this.busy)
            .backgroundColor($r('app.color.start_window_background')).fontColor($r('app.color.text_primary'))
            .onClick(() => { this.switchingUrl = '' })
        }
      } else {
        Button('切换到本地日历').enabled(!this.busy && !this.savingContact).fontSize(14)
          .backgroundColor($r('app.color.start_window_background')).fontColor($r('app.color.accent'))
          .onClick(() => { this.switchingUrl = book.url })
      }
    }
    if (result.pending.length > 0) {
      Text('系统中未找到以下日程。逐条确认后才会从 iCloud 删除。').fontColor($r('app.color.warning')).fontSize(14)
      ForEach(result.pending, (link: Link) => {
        this.pendingRow(book.url, link)
      }, (link: Link) => link.url + link.etag)
    }
  }

  @Builder
  calendarRow(book:Book) {
    Column({space:6}) {
      Row({space:8}) {
        Rect().width(5).height(23).radius(2.5).fill(book.color || $r('app.color.accent'))
        Text(book.title).fontColor($r('app.color.text_primary')).fontSize(16).fontWeight(FontWeight.Medium).layoutWeight(1)
          .maxLines(2).textOverflow({overflow:TextOverflow.Ellipsis})
        if (book.readOnly) {
          Text('只读').fontSize(13).fontColor($r('app.color.text_secondary'))
        }
        Toggle({ type: ToggleType.Switch, isOn: this.enabledUrls.includes(book.url) })
          .selectedColor($r('app.color.action')).enabled(!this.savingContact && (!this.busy || this.calendarBusy || this.preparingContacts) &&
            (((this.online || this.calendarBusy) && !book.readOnly) || this.enabledUrls.includes(book.url)))
          .accessibilityText(book.title + '同步')
          .onChange((enabled: boolean) => { this.toggleBook(book, enabled) })
      }.width('100%').constraintSize({minHeight:44})
      ForEach(this.results.filter((r: CalendarResult) => r.url === book.url), (result: CalendarResult) => {
        this.calendarStatus(book, result)
      }, (r: CalendarResult) => JSON.stringify(r))
    }.width('100%').alignItems(HorizontalAlign.Start)
  }

  @Builder
  pendingRow(bookUrl: string, link: Link) {
    Column({space:8}) {
      Text((JSON.parse(link.base) as string[])[0]).fontColor($r('app.color.text_primary'))
      if (this.deletion === link.url) {
        Button('确认从 iCloud 删除').enabled(!this.busy && !this.savingContact)
          .backgroundColor($r('app.color.danger_action')).fontColor($r('app.color.on_action'))
          .onClick(() => { this.task(async () => { await this.deleteDay(bookUrl, link.url) }) })
        Button('取消').enabled(!this.busy)
          .backgroundColor($r('app.color.start_window_background')).fontColor($r('app.color.text_primary'))
          .onClick(() => { this.deletion = '' })
      } else {
        Button('申请删除').enabled(!this.busy && !this.savingContact)
          .backgroundColor($r('app.color.danger_surface')).fontColor($r('app.color.danger'))
          .onClick(() => { this.deletion = link.url })
      }
    }
  }

  @Builder
  calendarRows() {
    if (!this.calendars.length) {
      Text(this.busy ? '正在获取 iCloud 日历…' : '暂时没有可显示的日历，请重新连接。')
        .fontColor($r('app.color.text_secondary')).fontSize(14).width('100%').height(42)
    }
    ForEach(this.calendars, (book: Book, index: number) => {
      if (index > 0) { Divider().color($r('app.color.divider')) }
      this.calendarRow(book)
    }, (book: Book) => JSON.stringify(book) + ':' + this.toggleRevision)
  }

  @Builder
  syncButton() {
    Button() {
      Row({space:8}) {
        if (this.calendarBusy || this.syncQueued) {
          LoadingProgress().width(19).height(19).color($r('app.color.on_action'))
        }
        Text(this.syncQueued ? '已排队 · 稍后同步' : this.calendarBusy ? '同步中…' : '立即同步')
          .fontColor($r('app.color.on_action')).fontSize(16).fontWeight(FontWeight.Medium)
      }.justifyContent(FlexAlign.Center)
    }.width('100%').height(46).borderRadius(14).backgroundColor($r('app.color.action'))
      .enabled(this.enabledUrls.length > 0 && !this.savingContact)
      .accessibilityText(this.calendarBusy ? '正在同步，点击追加一次同步' : '立即同步')
      .onClick(() => { this.resumeSync() })
  }

  @Builder
  calendarHeading() {
    Row({space:10}) {
      Image($r('app.media.calendar_mark')).width(32).height(32).accessibilityLevel('no')
      Text('iCloud 日历').fontSize(19).fontWeight(FontWeight.Bold).fontColor($r('app.color.text_primary')).layoutWeight(1)
      Text('已启用 ' + this.enabledUrls.length + ' 本').fontColor($r('app.color.accent')).fontSize(12)
        .padding({left:10,right:10,top:5,bottom:5}).backgroundColor($r('app.color.accent_surface')).borderRadius(14)
    }.width('100%')
  }

  @Builder
  calendarPanel() {
    Column({space:14}) {
      this.calendarHeading()
      Divider().color($r('app.color.divider'))
      Scroll() {
        Column({space:4}) { this.calendarRows() }.width('100%')
      }.align(Alignment.Top).layoutWeight(1).width('100%').scrollBar(BarState.Auto)
        .scrollBarHeight(SCROLL_BAR_TRACK_HEIGHT)
      Divider().color($r('app.color.divider'))
      this.syncButton()
    }.alignItems(HorizontalAlign.Start).padding(18).backgroundColor($r('app.color.surface')).borderRadius(20)
      .width('100%').height('100%')
  }

  @Builder
  contactSide(title: string, lines: string[], color: ResourceColor, background: ResourceColor) {
    Column({space:4}) {
      Text(title).fontSize(13).fontWeight(FontWeight.Medium).fontColor(color)
      ForEach(lines, (line: string) => {
        Text(line).width('100%').fontColor($r('app.color.text_primary')).fontSize(14).lineHeight(21)
      }, (line: string, i: number) => String(i))
    }.width('100%').padding(10).alignItems(HorizontalAlign.Start).backgroundColor(background).borderRadius(8)
  }

  @Builder
  fieldOption(key: string, side: string, title: string, value: string) {
    Row({space:8}) {
      Text(title).fontColor($r('app.color.text_secondary')).fontSize(13).width(46)
      Text(value).fontColor($r('app.color.text_primary')).fontSize(14).layoutWeight(1)
      Text(this.mergeChoices.includes(key + ':' + side) ? '✓' : '○').fontColor($r('app.color.accent'))
    }.width('100%').padding(10).borderRadius(10)
      .backgroundColor(this.mergeChoices.includes(key + ':' + side) ? $r('app.color.selected_field') : $r('app.color.start_window_background'))
      .enabled(!this.savingContact)
      .onClick(() => { this.chooseField(key, side) })
  }

  @Builder
  conflictField(field: ContactConflict) {
    Column({space:5}) {
      Text(field.label).fontSize(14).fontColor($r('app.color.text_primary')).fontWeight(FontWeight.Medium)
      this.fieldOption(field.key, 'phone', '手机', field.phone)
      this.fieldOption(field.key, 'cloud', 'iCloud', field.cloud)
    }.width('100%').alignItems(HorizontalAlign.Start)
  }

  @Builder
  reviewCard(diff: ContactDiff) {
    Column({space:10}) {
      Row({space:6}) {
        Text(diff.title).fontColor($r('app.color.text_primary')).fontSize(17).fontWeight(FontWeight.Medium).layoutWeight(1)
        Text(diff.kind).fontSize(12).fontColor($r('app.color.text_secondary'))
      }.width('100%')
      Text(diff.status).fontSize(13).fontColor($r('app.color.text_secondary'))
      if (diff.phone.length) { this.contactSide('手机', diff.phone, $r('app.color.phone_text'), $r('app.color.phone_surface')) }
      if (diff.cloud.length) { this.contactSide('iCloud', diff.cloud, $r('app.color.cloud_text'), $r('app.color.cloud_surface')) }
      if (this.pendingContact === diff.id) {
        if (diff.paired && diff.kind === '待核对') {
          Text('确认后将按同一人处理这两张名片。若不是同一人，请取消并跳过。')
            .fontColor($r('app.color.warning')).fontSize(14)
        }
        if (diff.duplicateHint && this.contactDirection !== 'delete') {
          Text(diff.duplicateHint + '。确认后会新建独立名片，不会覆盖原联系人。')
            .fontColor($r('app.color.warning')).fontSize(14)
        }
        if (this.contactDirection === 'delete') {
          Text(diff.kind === '仅手机' ? '确认从系统通讯录删除「' + diff.title + '」？手机账户可能会将删除同步到其他设备。' :
            '确认从 iCloud 删除「' + diff.title + '」？使用此 iCloud 账户的其他设备也会同步删除。')
            .fontColor($r('app.color.danger')).fontSize(14).lineHeight(21)
        } else if (this.contactDirection === 'merge') {
          Text('合并电话、邮箱、地址和备注，空字段由另一端补齐。两端头像各自保留。')
            .fontColor($r('app.color.text_secondary')).fontSize(13).lineHeight(19)
          if (diff.conflicts.length > 0) {
            Text('选择要保留的值，两端将使用相同结果。').fontColor($r('app.color.warning')).fontSize(14)
            ForEach(diff.conflicts, (field: ContactConflict) => {
              this.conflictField(field)
            }, (field: ContactConflict) => diff.id + ':' + field.key)
          }
        } else {
          Text(this.contactDirection === 'upload' ? (!diff.paired ? '在 iCloud 新增这位联系人？' :
            '用手机内容覆盖 iCloud 对应字段，空值也会覆盖。') :
            (!diff.paired ? '将这位联系人添加到系统默认通讯录？' :
              '用 iCloud 内容覆盖手机对应字段，空值也会覆盖。'))
            .fontColor($r('app.color.warning')).fontSize(14).lineHeight(21)
        }
        Row({space:8}) {
          Button('取消').fontSize(14).fontColor($r('app.color.text_primary')).backgroundColor($r('app.color.start_window_background'))
            .enabled(!this.savingContact).onClick(() => { this.pendingContact = '' })
          Button(this.contactDirection === 'delete' ? (diff.kind === '仅手机' ? '确认从手机删除' : '确认从 iCloud 删除') :
            this.contactDirection === 'merge' ? '确认合并到两端' : this.contactDirection === 'upload' ? '确认写入 iCloud' : '确认写入手机')
            .fontSize(14).layoutWeight(1).fontColor($r('app.color.on_action'))
            .backgroundColor(this.contactDirection === 'delete' ? $r('app.color.danger_action') : $r('app.color.action'))
            .enabled(!this.savingContact && !this.busy &&
              (this.contactDirection !== 'merge' || this.mergeChoices.length === diff.conflicts.length))
            .onClick(() => { this.confirmContact(diff) })
        }.width('100%')
      } else {
        Row({space:8}) {
          if (diff.canUpload) {
            Button(diff.duplicateHint ? '仍新增到 iCloud' : diff.paired ? '以手机为准' : '上传到 iCloud').fontSize(14).layoutWeight(1)
              .backgroundColor($r('app.color.action')).fontColor($r('app.color.on_action'))
              .enabled(!this.savingContact).onClick(() => { this.chooseContact(diff, 'upload') })
          }
          if (diff.canDownload) {
            Button(diff.duplicateHint ? '仍新增到手机' : diff.paired ? '以 iCloud 为准' : '下载到手机').fontSize(14).layoutWeight(1)
              .backgroundColor($r('app.color.action')).fontColor($r('app.color.on_action'))
              .enabled(!this.savingContact).onClick(() => { this.chooseContact(diff, 'download') })
          }
        }.width('100%')
        Row({space:10}) {
          if (diff.canDelete) {
            Button(diff.kind === '仅手机' ? '从手机删除' : '从 iCloud 删除')
              .fontColor($r('app.color.danger')).fontSize(14).backgroundColor($r('app.color.danger_surface')).layoutWeight(1)
              .enabled(!this.savingContact).onClick(() => { this.chooseContact(diff, 'delete') })
          }
          if (diff.canMerge) {
            Button('合并到两端').layoutWeight(1).fontSize(14).fontColor($r('app.color.cloud_text'))
              .backgroundColor($r('app.color.cloud_surface'))
              .enabled(!this.savingContact).onClick(() => { this.chooseContact(diff, 'merge') })
          }
          Button('本次跳过').fontSize(14).fontColor($r('app.color.text_secondary'))
            .backgroundColor($r('app.color.start_window_background'))
            .enabled(!this.savingContact).onClick(() => { this.finishContact(diff, '本次已跳过，未修改联系人') })
        }.width('100%').justifyContent(FlexAlign.End)
      }
    }.width('100%').padding(14).backgroundColor($r('app.color.surface')).borderRadius(14)
      .alignItems(HorizontalAlign.Start)
  }

  @Builder
  reviewItem(diff: ContactDiff) {
    ListItem() { this.reviewCard(diff) }
  }

  @Builder
  reviewList() {
    Column({space:9}) {
      Row({space:8}) {
        Button('‹ 返回').height(34).fontSize(14).backgroundColor(Color.Transparent).fontColor($r('app.color.accent'))
          .enabled(!this.savingContact).padding({left:0,right:6}).onClick(() => { this.closeReview() })
        Text('核对联系人 · ' + this.visibleCount).fontSize(17).maxLines(1).minFontSize(13).maxFontSize(17)
          .fontWeight(FontWeight.Bold).fontColor($r('app.color.text_primary')).layoutWeight(1)
        Text(this.contactsTitle).fontSize(13).fontColor($r('app.color.text_secondary')).constraintSize({maxWidth:'45%'})
          .maxLines(1).textOverflow({overflow:TextOverflow.Ellipsis})
      }.width('100%')
      TextInput({placeholder:'搜索姓名或差异内容', text:this.reviewQuery}).height(38).enabled(!this.savingContact)
        .fontColor($r('app.color.text_primary')).placeholderColor($r('app.color.text_secondary'))
        .backgroundColor($r('app.color.surface'))
        .onChange((v: string) => { this.reviewQuery = v; this.resetReviewFilter() })
      Row({space:4}) {
        this.reviewTab('全部')
        this.reviewTab('仅手机')
        this.reviewTab('仅 iCloud')
        this.reviewTab('两端都有')
        this.reviewTab('待核对')
      }.width('100%')
      if (this.skippedCards > 0) {
        Text('已跳过 ' + this.skippedCards + ' 张无法解析的名片').fontColor($r('app.color.text_secondary')).fontSize(13)
      }
      if (this.reviewMessage) {
        Text(this.reviewMessage).fontColor($r('app.color.text_primary')).fontSize(14).width('100%')
      }
      List({ space: 10, scroller: this.diffScroller }) {
        if (this.visibleCount === 0) {
          ListItem() {
            Text(this.reviewFilter + ' · 没有符合条件的联系人')
              .fontColor($r('app.color.text_secondary')).width('100%').textAlign(TextAlign.Center).padding(18)
          }
        }
        LazyForEach(this.reviewRows, (diff: ContactDiff) => {
          this.reviewItem(diff)
        }, (diff: ContactDiff) => diff.kind + ':' + diff.id)
      }.layoutWeight(1).width('100%').cachedCount(3).scrollBar(BarState.Auto)
        .scrollBarHeight(SCROLL_BAR_TRACK_HEIGHT)
    }.width('100%').height('100%')
  }

  @Builder
  addressOption(book: Book) {
    Row({space:10}) {
      Text(book.title).fontColor($r('app.color.text_primary')).layoutWeight(1)
      Radio({value: book.url, group: 'addressBooks'}).checked(this.addressUrl === book.url)
        .onChange((checked: boolean) => {
          if (checked) { this.addressUrl = book.url; this.addressHint = '' }
        })
    }.width('100%').enabled(!this.busy && !this.savingContact).onClick(() => { this.addressUrl = book.url; this.addressHint = '' })
  }

  @Builder
  contactsPanel() {
    Column({space:14}) {
      Row({space:10}) {
        Image($r('app.media.contacts_mark')).width(32).height(32).accessibilityLevel('no')
        Text('iCloud 通讯录').fontColor($r('app.color.text_primary')).fontWeight(FontWeight.Bold).fontSize(19).layoutWeight(1)
      }.width('100%')
      if (!this.hasReview && this.addresses.length > 1) {
        ForEach(this.addresses, (book: Book) => {
          this.addressOption(book)
        }, (book: Book) => book.url)
      }
      if (this.hasReview && !this.reviewing) {
        Text('待核对 · ' + this.contactsTitle).fontSize(14).fontColor($r('app.color.accent'))
      }
      if (this.addressHint) {
        Text(this.addressHint).width('100%').fontSize(14).fontColor($r('app.color.warning'))
      }
      Button(this.hasReview ? '继续核对' : '同步').width('100%').height(46)
        .fontSize(16).fontWeight(FontWeight.Medium).borderRadius(14)
        .backgroundColor($r('app.color.accent_surface')).fontColor($r('app.color.accent'))
        .enabled((!this.busy || this.calendarBusy) && !this.savingContact).onClick(() => { this.startContactReview() })
    }.padding(18).backgroundColor($r('app.color.surface')).borderRadius(20).width('100%')
  }

  private showNotice(): void {
    if (this.busy || !this.notice) return
    this.getUIContext().showAlertDialog({
      title: this.error ? '操作未完成' : '提示', message: this.notice,
      confirm: { value: '知道了', action: () => { this.notice = '' } }
    })
  }

  @Builder
  headerPanel() {
    Column({space:6}) {
      Text($r('app.string.home_title')).fontSize(26).fontColor($r('app.color.text_primary')).fontWeight(FontWeight.Bold)
      Text(this.connected ? this.user : $r('app.string.home_subtitle')).fontSize(14).fontColor($r('app.color.text_secondary'))
        .maxLines(1).textOverflow({overflow: TextOverflow.Ellipsis})
      Divider().color($r('app.color.divider')).margin({top:6})
      if (this.connected) { this.syncSettings() }
      if (!this.connected && (this.busy || this.restoring)) {
        LoadingProgress().width(17).height(17).color($r('app.color.accent'))
      } else if (!this.busy && !this.restoring && this.notice) {
        Row({space:8}) {
          Circle().width(7).height(7).fill(this.error ? $r('app.color.danger') : $r('app.color.success'))
          Text(this.notice.replace(/\n/g, ' · ')).fontColor(this.error ? $r('app.color.danger') : $r('app.color.text_secondary'))
            .fontSize(14).maxLines(1).textOverflow({overflow: TextOverflow.Ellipsis}).layoutWeight(1)
          Text('详情 ›').fontColor($r('app.color.accent')).fontSize(13)
        }.width('100%').height(32).onClick(() => { this.showNotice() })
      } else if (!this.connected) {
        Text('等待连接 iCloud').fontSize(14).fontColor($r('app.color.text_secondary')).height(32)
      }
    }.alignItems(HorizontalAlign.Start).width('100%')
      .padding({left:16, right:16, top:18, bottom:10})
      .backgroundColor($r('app.color.surface')).borderRadius(20)
  }

  @Builder
  syncSettings() {
    Column({space:6}) {
      Row({space:6}) {
        if (this.calendarBusy || this.schedulePending) {
          LoadingProgress().width(17).height(17).color($r('app.color.accent'))
        }
        Text(this.calendarBusy ? '正在同步' : this.schedulePending ? '正在保存' :
          this.autoSync ? '自动同步已启用' : '自动同步已禁用')
          .fontSize(14).maxLines(1).fontColor($r('app.color.text_primary'))
        Text(syncTime(this.lastSync)).fontColor($r('app.color.text_secondary')).layoutWeight(1)
          .minFontSize(10).maxFontSize(13).maxLines(1).textOverflow({overflow:TextOverflow.Ellipsis})
          .accessibilityText('上次同步时间 ' + syncTime(this.lastSync))
        ForEach([this.toggleRevision], (revision: number) => {
          if (this.autoSync) {
            Select(intervalOptions).enabled(!this.schedulePending && (!this.busy || this.calendarBusy) && !this.savingContact)
              .backgroundColor($r('app.color.accent_surface')).selected(INTERVALS.indexOf(this.intervalMinutes))
              .value(intervalLabel(this.intervalMinutes)).font({ size: 13 }).height(32)
              .fontColor($r('app.color.accent')).selectedOptionFontColor($r('app.color.accent'))
              .accessibilityText('日历同步间隔')
              .onSelect((index: number) => { this.updateSchedule(true, INTERVALS[index]) })
          }
          Toggle({ type: ToggleType.Switch, isOn: this.autoSync }).selectedColor($r('app.color.action'))
            .enabled(!this.schedulePending && (!this.busy || this.calendarBusy) && !this.savingContact)
            .accessibilityText('自动同步')
            .onChange((enabled: boolean) => { this.updateSchedule(enabled, this.intervalMinutes) })
        }, (revision: number) => String(revision))
      }.width('100%').height(40)
      if (!this.schedulePending && this.autoSync && (this.systemMinutes > 0 || !this.busy) && this.systemMinutes !== this.intervalMinutes) {
        Text(this.systemMinutes > 0 ? '系统挂起时约每 ' + intervalLabel(this.systemMinutes) + ' 同步' :
          '后台任务未注册，请重新开启').fontSize(13)
            .fontColor(this.systemMinutes > 0 ? $r('app.color.text_secondary') : $r('app.color.warning')).width('100%')
      }
      if (!this.online && !this.busy) {
        Button('重新连接 iCloud').enabled(!this.busy && !this.savingContact)
          .backgroundColor($r('app.color.action')).fontColor($r('app.color.on_action'))
          .onClick(() => {
            this.task(async () => { if (this.account) await this.connect(this.account, false) })
          })
      }
    }.width('100%')
  }

  @Builder
  accountPane() {
    this.headerPanel()
    if (CONTACT_PROBE) {
      Button('只读检测系统联系人来源').enabled(!this.busy && !this.savingContact)
        .backgroundColor($r('app.color.action')).fontColor($r('app.color.on_action'))
        .onClick(() => {
          this.task(async () => {
            this.sources = ''
            this.sources = await inspectSources(this.getUIContext().getHostContext() as common.UIAbilityContext)
          })
        })
      if (this.sources) { Text(this.sources).fontColor($r('app.color.text_secondary')).fontSize(14).width('100%') }
    }
  }

  @Builder
  accountFooter() {
    Button('退出并移除凭据').enabled(!this.busy && !this.savingContact).fontSize(14).fontColor($r('app.color.danger'))
      .backgroundColor(Color.Transparent)
      .onClick(() => { this.task(async () => { await this.disconnect() }) })
  }

  private calendarSummary(): string {
    const selected = this.calendars.filter((b: Book) => this.enabledUrls.includes(b.url))
    if (!selected.length) return this.calendars.length ? '点击选择要同步的日历' : '暂无日历'
    return selected.slice(0, 3).map((b: Book) => b.title).join('、') + (selected.length > 3 ? ' 等' : '')
  }

  @Builder
  calendarOverview() {
    Column({space:10}) {
      Row({space:8}) {
        Image($r('app.media.calendar_mark')).width(30).height(30).accessibilityLevel('no')
        Text('iCloud 日历').fontColor($r('app.color.text_primary')).fontWeight(FontWeight.Bold).fontSize(18).layoutWeight(1)
        Text('已启用 ' + this.enabledUrls.length + ' 本').fontColor($r('app.color.accent')).fontSize(13)
        Text('›').fontColor($r('app.color.accent')).fontSize(23)
      }.width('100%')
      Row({space:6}) {
        ForEach(this.calendars.filter((b: Book) => this.enabledUrls.includes(b.url)).slice(0, 3), (book: Book) => {
          Circle().width(9).height(9).fill(book.color || $r('app.color.accent'))
        }, (book: Book) => book.url + book.color)
        Text(this.calendarSummary()).fontColor($r('app.color.text_secondary')).fontSize(14).layoutWeight(1)
          .maxLines(1).textOverflow({overflow:TextOverflow.Ellipsis})
      }.width('100%')
    }.width('100%').padding(16).borderRadius(18)
      .backgroundColor(this.wide && !this.contactsDetail ? $r('app.color.accent_surface') : $r('app.color.surface'))
      .border({width:1.5, color:this.wide && !this.contactsDetail ? $r('app.color.accent') : Color.Transparent})
      .enabled(!this.savingContact && !this.preparingContacts).onClick(() => { this.selectPane(false) })
  }

  @Builder
  contactsOverview() {
    Row({space:8}) {
      Image($r('app.media.contacts_mark')).width(30).height(30).accessibilityLevel('no')
      Column({space:6}) {
        Text('iCloud 通讯录').fontColor($r('app.color.text_primary'))
          .fontWeight(FontWeight.Bold).fontSize(18).maxLines(1).minFontSize(13).maxFontSize(18)
        Text(this.hasReview ? '待处理 ' + this.differences.length + ' 位' :
          '同步并核对联系人')
          .fontColor($r('app.color.text_secondary')).fontSize(13).maxLines(1).textOverflow({overflow:TextOverflow.Ellipsis})
      }.layoutWeight(1).alignItems(HorizontalAlign.Start)
      Text('›').fontColor($r('app.color.accent')).fontSize(23)
    }.width('100%').padding(16).borderRadius(18)
      .backgroundColor(this.wide && this.contactsDetail ? $r('app.color.accent_surface') : $r('app.color.surface'))
      .border({width:1.5, color:this.wide && this.contactsDetail ? $r('app.color.accent') : Color.Transparent})
      .enabled((!this.busy || this.calendarBusy) && !this.savingContact).onClick(() => { this.startContactReview() })
  }

  @Builder
  addressRow(book: Book) {
    Row({space:10}) {
      Text(book.title).fontColor($r('app.color.text_primary')).fontSize(16).layoutWeight(1)
      Text('›').fontColor($r('app.color.accent')).fontSize(22)
    }.width('100%').padding(14).backgroundColor($r('app.color.surface')).borderRadius(14)
      .onClick(() => {
        this.addressUrl = book.url
        this.startContactReview()
      })
  }

  @Builder
  reviewContent() {
    if (this.hasReview && !this.preparingContacts) {
      this.reviewList()
    } else {
      Column({space:12}) {
        Row({space:10}) {
          Button('‹ 返回').height(36).fontSize(14).backgroundColor(Color.Transparent).fontColor($r('app.color.accent'))
            .padding({left:0,right:6}).onClick(() => { this.closeReview() })
          Text('核对联系人').fontSize(18).fontWeight(FontWeight.Bold).fontColor($r('app.color.text_primary')).layoutWeight(1)
        }.width('100%')
        if (this.preparingContacts) {
          Column({space:16}) {
            LoadingProgress().width(36).height(36).color($r('app.color.accent'))
            Text(this.reviewStage).fontSize(16).fontColor($r('app.color.text_primary')).textAlign(TextAlign.Center)
          }.width('100%').layoutWeight(1).justifyContent(FlexAlign.Center)
        } else {
          Scroll() {
            Column({space:12}) {
              Text(this.reviewError || this.addressHint).fontSize(15).fontColor($r('app.color.text_secondary')).width('100%')
              if (!this.reviewError && this.addresses.length > 1) {
                ForEach(this.addresses, (book: Book) => {
                  this.addressRow(book)
                }, (book: Book) => book.url)
              } else {
                Button('重试').backgroundColor($r('app.color.action'))
                  .fontColor($r('app.color.on_action')).onClick(() => { this.startContactReview() })
              }
            }.width('100%')
          }.align(Alignment.Top).width('100%').layoutWeight(1)
            .scrollBar(BarState.Auto).scrollBarHeight(SCROLL_BAR_TRACK_HEIGHT)
        }
      }.width('100%').height('100%')
    }
  }

  @Builder
  contactsWorkspace() {
    Column() { this.reviewContent() }
      .width('100%').height('100%').padding(12).backgroundColor($r('app.color.review_background')).borderRadius(20)
  }

  @Builder
  overview() {
    Scroll() {
      Column({space:14}) {
        this.accountPane()
        if (this.connected) {
          if (this.wide) {
            this.calendarOverview()
            if (CONTACT_SYNC) { this.contactsOverview() }
          } else {
            this.compactCalendar()
            if (CONTACT_SYNC) { this.contactsPanel() }
          }
          this.accountFooter()
        } else if (!this.restoring && !this.wide) {
          this.loginPanel()
        }
      }.width('100%').constraintSize({maxWidth:600})
    }.width(this.wide ? this.leftPane : '100%').height('100%')
      .align(Alignment.Top).scrollBar(BarState.Auto).scrollBarHeight(SCROLL_BAR_TRACK_HEIGHT)
  }

  @Builder
  compactCalendar() {
    Column({space:14}) {
      this.calendarHeading()
      Column({space:4}) { this.calendarRows() }.width('100%')
      this.syncButton()
    }.alignItems(HorizontalAlign.Start).padding(18).backgroundColor($r('app.color.surface')).borderRadius(20).width('100%')
  }

  @Builder
  reviewSheet() {
    Column() { this.reviewContent() }
      .width('100%').height('100%').padding(16).backgroundColor($r('app.color.start_window_background'))
  }

  @Builder
  detailPane() {
    Column() {
      if (this.connected) {
        Column() {
          if (this.contactsDetail && CONTACT_SYNC) {
            this.contactsWorkspace()
          } else {
            this.calendarPanel()
          }
        }.width('100%').layoutWeight(1)
      } else if (!this.restoring) {
        Scroll() {
          Column() { this.loginPanel() }.width('100%').constraintSize({maxWidth:520})
        }.align(Alignment.Top).width('100%').height('100%')
          .scrollBar(BarState.Auto).scrollBarHeight(SCROLL_BAR_TRACK_HEIGHT)
      }
    }.layoutWeight(1).height('100%')
  }

  build() {
    Stack() {
      // Extend only the backdrop. Keep scroll areas and actions inside the safe area.
      Stack() {}.width('100%').height('100%').backgroundColor($r('app.color.start_window_background'))
        .expandSafeArea([SafeAreaType.SYSTEM, SafeAreaType.CUTOUT], [SafeAreaEdge.TOP, SafeAreaEdge.BOTTOM,
          SafeAreaEdge.START, SafeAreaEdge.END]).hitTestBehavior(HitTestMode.None)
      Row({space:this.wide ? this.paneGap : 0}) {
        this.overview()
        if (this.wide) { this.detailPane() }
      }.width('100%').height('100%').alignItems(VerticalAlign.Top)
        .padding({left:this.wide ? WIDE_MARGIN : 8, right:this.wide ? WIDE_MARGIN : 8, top:8, bottom:4})
    }.width('100%').height('100%').backgroundColor($r('app.color.start_window_background'))
      .onAreaChange((oldArea: Area, area: Area) => {
        this.arrange(Number(area.width), Number(area.height))
      })
      .bindSheet(this.reviewing && !this.wide, this.reviewSheet(), {
        preferType: SheetType.BOTTOM, width: '100%', height: '90%', showClose: false, backgroundColor: $r('app.color.start_window_background'),
        onDisappear: () => { if (!this.wide && this.reviewing) this.closeReview() }
      })
  }
}
