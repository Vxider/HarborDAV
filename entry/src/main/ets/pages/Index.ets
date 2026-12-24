import { inspectSources } from '../platform/Sources'
import { common } from '@kit.AbilityKit'
import { Book, Cache, CalendarSync, Person, Dav, Link, matchesPerson } from '../core/index'
import { AppleWire, Login, remember, recall, forget } from '../platform/Cloud'
import { openCalendar, Session } from '../platform/Calendar'
import { exclusive, openVault } from '../platform/Vault'
import { INTERVALS, DEFAULT_INTERVAL, schedule, cached, refreshContacts, calendarTimeKey, calendarSelectionKey,
  selectedCalendars, cachedBooks, saveBooks, clearCatalogs, addressChoiceKey } from '../platform/Refresh'
import { CONTACT_PROBE, CONTACT_GROUP } from '../platform/Mode'

const ink = '#162342'
const accent = '#4057D5'
const muted = '#606D87'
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
const paper = '#F3F5FB'

interface CalendarResult {
  url: string
  local: boolean
  pending: Link[]
}

interface CalendarContext {
  session: Session
  sync: CalendarSync
}

@Entry
@Component
struct Index {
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
  @State people: Person[] = []
  @State search: string = ''
  @State viewing: boolean = false
  @State selected: Person | undefined = undefined
  @State contactStatus: string = ''
  @State groupUrl: string = ''
  @State page: number = 0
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
    if (!this.connected || this.deletion || this.switchingUrl || this.viewing) return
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
    if (this.busy) {
      this.syncQueued = true
      return
    }
    this.task(async () => {
      if (!this.online && this.account) await this.connect(this.account, false)
      else await this.refreshSelected()
    })
  }

  private async checkLocalChanges(): Promise<void> {
    if (this.checking || this.busy || this.viewing || !this.online || !this.connected || this.deletion ||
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
      if (!changed.length || this.busy || this.viewing || this.deletion || this.switchingUrl ||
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
    if (this.busy) return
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
      if (this.pageVisible && !this.deletion && !this.switchingUrl && !this.viewing) this.resumeSync()
    }
  }

  private async task(action: () => Promise<void>): Promise<void> {
    if (this.busy) {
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
    try { books = await dav.discover(false, login.china) }
    catch (e) { calendarError = '日历 · ' + (e as Error).message }
    if (save) {
      let addresses: Book[] = []
      if (CONTACT_GROUP) {
        try { addresses = await dav.discover(true, login.china) }
        catch (e) { addressError = '通讯录 · ' + (e as Error).message }
      }
      if (!books.length && !addresses.length) throw new Error(calendarError + '\n' + addressError)
      await remember(login)
      vault.drop(calendarSelectionKey(login))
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
    this.notice = addressError
    this.error = !!addressError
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
    const session = await openCalendar(this.ctx(), this.user, book, background, switchToLocal)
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
    }
    this.contexts.set(book.url, { session: session, sync: sync })
    if (report.conflicts > 0) this.notice = '「' + book.title + '」两端都有修改，已保留原数据'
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

  private useCache(book: Book, login: Login): void {
    this.activeAddress = book
    this.contactsTitle = book.title
    this.groupUrl = login.groupUrl ?? ''
    this.search = ''
    this.page = 0
  }

  private async openPeople(book: Book, bind: boolean = false): Promise<void> {
    if (!this.wire || !this.account) return
    if (this.account.groupUrl && this.account.groupUrl !== book.url) {
      throw new Error('其他通讯录正在同步到系统分组，请先暂停分组同步')
    }
    const cache = await openVault(this.ctx())
    if (book.url !== this.activeAddress?.url) {
      this.useCache(book, this.account)
      this.people = cached(cache, this.account, book).people
      this.contactStatus = this.people.length ? '正在显示加密缓存' : '首次同步'
    }
    try {
      const result = await refreshContacts(this.ctx(), this.account, book, this.wire, bind)
      this.people = result.data.people
      this.contactStatus = result.status + ' · ' + new Date().toLocaleString() + ' · 跳过名片 ' + result.data.skipped
    } catch (e) {
      this.people = cached(cache, this.account, book).people
      this.page = 0
      this.contactStatus = '同步未完成，当前显示加密缓存'
      throw new Error((e as Error).message || '请检查网络及通讯录权限')
    }
    this.page = 0
    if (this.account.contactUrl !== book.url || bind) {
      this.account.contactUrl = book.url
      if (bind) this.account.groupUrl = book.url
      await remember(this.account)
      this.groupUrl = this.account.groupUrl ?? ''
    }
  }

  private async switchGroup(): Promise<void> {
    if (!this.account || !this.activeAddress) return
    if (this.groupUrl) {
      this.account.groupUrl = ''
      await remember(this.account)
      this.groupUrl = ''
      this.contactStatus = '系统分组已暂停，保留现有联系人及映射'
    } else {
      await this.openPeople(this.activeAddress,true)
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
    this.people = []
    this.selected = undefined
    this.viewing = false
    this.search = ''
    this.groupUrl = ''
    this.contactStatus = ''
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

  private filtered(): Person[] {
    const key = this.search.trim().toLowerCase()
    return this.people.filter((p: Person) => matchesPerson(p, key))
  }

  @Builder
  heading(title: string, hint: string) {
    Column({space: 5}) {
      Text(title).fontSize(20).fontWeight(FontWeight.Bold).fontColor(ink)
      Text(hint).fontSize(13).fontColor(muted).lineHeight(20)
    }.alignItems(HorizontalAlign.Start).width('100%')
  }

  @Builder
  loginPanel() {
    Column({ space: 15 }) {
      this.heading('连接 iCloud', '仅使用 Apple 账户的 App 专用密码。凭据保存在本机安全存储中。')
      TextInput({placeholder:'Apple 账户邮箱',text:this.user})
        .enabled(!this.busy).type(InputType.Email).onChange((v:string) => { this.user = v })
      TextInput({placeholder:'xxxx-xxxx-xxxx-xxxx',text:this.password})
        .enabled(!this.busy).type(InputType.Password).onChange((v:string) => { this.password = v })
      Row() {
        Text('中国大陆 iCloud 通讯录').fontColor(ink).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.china}).enabled(!this.busy).selectedColor(accent)
          .onChange((v:boolean) => { this.china = v })
      }.width('100%')
      Button('发现日历与通讯录').enabled(!this.busy).width('100%').backgroundColor(accent).height(48)
        .onClick(() => {
          const login: Login = {user:this.user.trim(),password:this.password.trim(),china:this.china}
          this.task(async () => { await this.connect(login,true) })
        })
      Text('可在 account.apple.com 的「登录和安全」中生成 App 专用密码。')
        .fontSize(13).fontColor(muted).lineHeight(20)
    }.padding(20).backgroundColor(Color.White).borderRadius(22).width('100%')
  }

  @Builder
  calendarRow(book:Book) {
    Column({space:6}) {
      Row({space:8}) {
        Rect().width(5).height(23).radius(2.5).fill(book.color || accent)
        Text(book.title).fontColor(ink).fontSize(16).fontWeight(FontWeight.Medium).layoutWeight(1)
          .maxLines(2).textOverflow({overflow:TextOverflow.Ellipsis})
        if (book.readOnly) {
          Text('只读').fontSize(13).fontColor(muted)
        }
        Toggle({ type: ToggleType.Switch, isOn: this.enabledUrls.includes(book.url) })
          .selectedColor(accent).enabled((!this.busy || this.calendarBusy) &&
            (((this.online || this.calendarBusy) && !book.readOnly) || this.enabledUrls.includes(book.url)))
          .accessibilityText(book.title + '同步')
          .onChange((enabled: boolean) => { this.toggleBook(book, enabled) })
      }.width('100%').constraintSize({minHeight:44})
      ForEach(this.results.filter((r: CalendarResult) => r.url === book.url), (result: CalendarResult) => {
        if (!result.local && !result.pending.length) {
          if (this.switchingUrl === book.url) {
            Text('先同步原日历，再从 iCloud 下载到独立本地日历。旧副本保留，切换后停止同步旧副本。')
              .fontColor(muted).fontSize(13)
            Row({space:8}) {
              Button('确认切换').enabled(!this.busy).backgroundColor(accent)
                .onClick(() => { this.task(async () => { await this.syncBook(book, true) }) })
              Button('取消').enabled(!this.busy).backgroundColor(paper).fontColor(ink).onClick(() => { this.switchingUrl = '' })
            }
          } else {
            Button('切换到本地日历').enabled(!this.busy).fontSize(14).backgroundColor(paper).fontColor(accent)
              .onClick(() => { this.switchingUrl = book.url })
          }
        }
        if (result.pending.length > 0) {
          Text('系统中未找到以下日程。逐条确认后才会从 iCloud 删除。').fontColor('#994023').fontSize(14)
          ForEach(result.pending, (link: Link) => {
            this.pendingRow(book.url, link)
          }, (link: Link) => link.url + link.etag)
        }
      }, (r: CalendarResult) => JSON.stringify(r))
    }.width('100%').alignItems(HorizontalAlign.Start)
  }

  @Builder
  pendingRow(bookUrl: string, link: Link) {
    Column({space:8}) {
      Text((JSON.parse(link.base) as string[])[0]).fontColor(ink)
      if (this.deletion === link.url) {
        Button('确认从 iCloud 删除').enabled(!this.busy).backgroundColor('#A33C35')
          .onClick(() => { this.task(async () => { await this.deleteDay(bookUrl, link.url) }) })
        Button('取消').enabled(!this.busy).onClick(() => { this.deletion = '' })
      } else {
        Button('申请删除').enabled(!this.busy).backgroundColor('#FBEBE7').fontColor('#973422').onClick(() => { this.deletion = link.url })
      }
    }
  }

  @Builder
  calendarRows() {
    if (!this.calendars.length) {
      Text(this.busy ? '正在获取 iCloud 日历…' : '暂时没有可显示的日历，请重新连接。')
        .fontColor(muted).fontSize(14).width('100%').height(42)
    }
    ForEach(this.calendars, (book: Book, index: number) => {
      if (index > 0) { Divider().color('#EDF0F7') }
      this.calendarRow(book)
    }, (book: Book) => JSON.stringify(book) + ':' + this.toggleRevision)
  }

  @Builder
  syncButton() {
    Button() {
      Row({space:8}) {
        if (this.calendarBusy || this.syncQueued) {
          LoadingProgress().width(19).height(19).color(Color.White)
        }
        Text(this.syncQueued ? '已排队 · 稍后同步' : this.calendarBusy ? '同步中…' : '立即同步')
          .fontColor(Color.White).fontSize(16).fontWeight(FontWeight.Medium)
      }.justifyContent(FlexAlign.Center)
    }.width('100%').height(46).borderRadius(14).backgroundColor(accent)
      .enabled(this.enabledUrls.length > 0)
      .accessibilityText(this.calendarBusy ? '正在同步，点击追加一次同步' : '立即同步')
      .onClick(() => { this.resumeSync() })
  }

  @Builder
  calendarHeading() {
    Row({space:10}) {
      Image($r('app.media.calendar_mark')).width(32).height(32).accessibilityLevel('no')
      Text('iCloud 日历').fontSize(19).fontWeight(FontWeight.Bold).fontColor(ink).layoutWeight(1)
      Text('已启用 ' + this.enabledUrls.length + ' 本').fontColor(accent).fontSize(12)
        .padding({left:10,right:10,top:5,bottom:5}).backgroundColor('#EBEFFF').borderRadius(14)
    }.width('100%')
  }

  @Builder
  addressRow(book:Book) {
    Row({space:10}) {
      Text(book.title).fontColor(ink).layoutWeight(1)
      Button('打开或刷新').fontSize(14).backgroundColor('#E1F3EF').fontColor(accent)
        .onClick(() => { this.task(async () => { await this.openPeople(book) }) })
    }.width('100%')
  }

  @Builder
  personRow(p:Person) {
    Row({space:12}) {
      if (p.photo) {
        Image(p.photo).width(42).height(42).borderRadius(21).objectFit(ImageFit.Cover).syncLoad(false)
      } else {
        Text(p.name.slice(0,1) || '·').fontColor(accent).fontSize(18).width(42).height(42)
          .textAlign(TextAlign.Center).backgroundColor('#E1F3EF').borderRadius(21)
      }
      Column({space:3}) {
        Text(p.name || '未命名').fontColor(ink).fontWeight(FontWeight.Medium)
        Text(p.phones[0] || p.emails[0] || p.company).fontSize(13).fontColor(muted)
      }.alignItems(HorizontalAlign.Start).layoutWeight(1)
      Text('›').fontColor(muted).fontSize(24)
    }.width('100%').onClick(() => { this.selected = p; this.viewing = true })
  }

  @Builder
  contactsPanel() {
    Column({space:14}) {
      this.heading('iCloud 通讯录', '此处只读。开启分组后，请在系统联系人中编辑已同步的名片。')
      ForEach(this.addresses,(book:Book) => {
        this.addressRow(book)
      },(book:Book) => book.url)
      if (this.contactsTitle.length > 0) {
        Row() {
          Text(this.contactsTitle + ' · ' + this.people.length).layoutWeight(1).fontColor(muted)
          Button('立即同步').fontSize(14).backgroundColor(accent)
            .onClick(() => { this.task(async () => { if (this.activeAddress) await this.openPeople(this.activeAddress) }) })
        }.width('100%')
        Text(this.contactStatus).fontSize(13).fontColor(muted)
        if (CONTACT_GROUP) {
          Text('首次启用请先在系统联系人中创建空分组「HarborDAV · iCloud」。本机副本可能进入华为云。系统中修改已关联的名片会回写 iCloud。')
            .fontSize(13).fontColor(muted).lineHeight(20)
          Button(this.groupUrl ? '暂停系统分组同步' : '启用本机分组双向同步')
            .backgroundColor(this.groupUrl ? ink : accent).enabled(this.online)
            .onClick(() => { this.task(async () => { await this.switchGroup() }) })
        }
        TextInput({placeholder:'搜索姓名、公司、号码或邮箱',text:this.search})
          .onChange((s:string) => { this.search = s; this.page = 0 })
        ForEach(this.filtered().slice(this.page*30,this.page*30+30),(p:Person) => {
          this.personRow(p)
        },(p:Person) => p.url + p.etag)
        Row({space:10}) {
          if (this.page>0) { Button('上一页').backgroundColor(ink).onClick(() => { this.page-- }) }
          if (this.filtered().length>(this.page+1)*30) { Button('下一页').backgroundColor(accent).onClick(() => { this.page++ }) }
        }
      }
    }.padding(18).backgroundColor(Color.White).borderRadius(20).width('100%')
  }

  private details(p: Person): string[] {
    const result: string[] = []
    if (p.nickname) result.push('昵称  ' + p.nickname)
    if (p.company) result.push('公司  ' + p.company)
    if (p.job) result.push('职位  ' + p.job)
    if (p.birthday) result.push('生日  ' + p.birthday)
    p.phones.forEach((v: string, i: number) => { result.push((p.phoneLabels[i] || '电话') + '  ' + v) })
    p.emails.forEach((v: string, i: number) => { result.push((p.emailLabels[i] || '邮箱') + '  ' + v) })
    p.addresses.forEach((a: string[], i: number) => {
      result.push((p.addressLabels[i] || '地址') + '  ' + a.filter((v:string) => !!v).join(' '))
    })
    p.websites.forEach((v: string) => { result.push('网址  ' + v) })
    if (p.note) result.push('备注  ' + p.note)
    return result
  }

  @Builder
  personPanel(p: Person) {
    Column({space:16}) {
      if (p.photo) { Image(p.photo).width(84).height(84).borderRadius(42).objectFit(ImageFit.Cover) }
      this.heading(p.name || p.company || '未命名','iCloud · ' + this.contactsTitle + '  /  只读')
      ForEach(this.details(p), (line: string) => {
        Text(line).fontColor(ink).width('100%').fontSize(16).lineHeight(23)
      }, (line: string, index: number) => String(index))
      Button('返回通讯录').backgroundColor(accent).onClick(() => { this.viewing = false; this.selected = undefined })
    }.padding(20).width('100%').backgroundColor(Color.White).borderRadius(20)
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
      Text('HarborDAV').fontSize(26).fontColor(ink).fontWeight(FontWeight.Bold)
      Text(this.connected ? this.user : '日历与联系人  /  iCloud').fontSize(14).fontColor(muted)
        .maxLines(1).textOverflow({overflow: TextOverflow.Ellipsis})
      Divider().color('#E8EBF4').margin({top:6})
      Row({space:8}) {
        if (this.busy || this.restoring) {
          LoadingProgress().width(17).height(17).color(accent)
          Text('正在处理，请保持应用打开').fontColor(ink).fontSize(14)
            .maxLines(1).minFontSize(11).maxFontSize(14).layoutWeight(1)
        } else if (this.notice) {
          Circle().width(7).height(7).fill(this.error ? '#C34A32' : '#22A076')
          Text(this.notice.replace(/\n/g, ' · ')).fontColor(this.error ? '#A33626' : muted)
            .fontSize(14).maxLines(1).textOverflow({overflow: TextOverflow.Ellipsis}).layoutWeight(1)
          Text('详情 ›').fontColor(accent).fontSize(13)
        } else if (this.connected) {
          Circle().width(7).height(7).fill('#22A076')
          Text('上次日历同步').fontSize(14).fontColor(muted).layoutWeight(1)
          Text(syncTime(this.lastSync)).fontSize(14).fontColor(ink)
        } else {
          Text('等待连接 iCloud').fontSize(14).fontColor(muted)
        }
      }.height(32).width('100%').onClick(() => {
        this.showNotice()
      })
    }.alignItems(HorizontalAlign.Start).width('100%')
      .padding({left:19, right:19, top:18, bottom:10})
      .backgroundColor(Color.White).borderRadius(20)
  }

  @Builder
  settingsPanel() {
    Column({space:8}) {
      Row({space:8}) {
        Text('后台自动同步').fontSize(16).fontWeight(FontWeight.Medium).fontColor(ink).layoutWeight(1)
          .minFontSize(13).maxFontSize(17).maxLines(1)
        ForEach([this.toggleRevision], (revision: number) => {
          if (this.autoSync) {
            Select(intervalOptions).enabled(!this.schedulePending && (!this.busy || this.calendarBusy))
              .backgroundColor('#EFF2FF').selected(INTERVALS.indexOf(this.intervalMinutes))
              .value(intervalLabel(this.intervalMinutes)).fontColor(accent).selectedOptionFontColor(accent)
              .accessibilityText('日历同步间隔')
              .onSelect((index: number) => { this.updateSchedule(true, INTERVALS[index]) })
          }
          Toggle({ type: ToggleType.Switch, isOn: this.autoSync }).selectedColor(accent)
            .enabled(!this.schedulePending && (!this.busy || this.calendarBusy))
            .accessibilityText('后台自动同步')
            .onChange((enabled: boolean) => { this.updateSchedule(enabled, this.intervalMinutes) })
        }, (revision: number) => String(revision))
      }.width('100%').height(40)
      if (this.schedulePending) {
        Text('正在等待保存设置…').fontSize(13).fontColor(muted).width('100%')
      } else if (this.autoSync && (this.systemMinutes > 0 || !this.busy) && this.systemMinutes !== this.intervalMinutes) {
        Text(this.systemMinutes > 0 ? '系统挂起时约每 ' + intervalLabel(this.systemMinutes) + ' 同步' :
          '后台任务未注册，请重新开启').fontSize(13).fontColor(this.systemMinutes > 0 ? muted : '#985622').width('100%')
      }
      if (!this.online && !this.busy) {
        Button('重新连接 iCloud').enabled(!this.busy).backgroundColor(accent).onClick(() => {
          this.task(async () => { if (this.account) await this.connect(this.account, false) })
        })
      }
    }.padding({left:16,right:16,top:12,bottom:12}).width('100%').backgroundColor(Color.White).borderRadius(18)
  }

  @Builder
  accountPane() {
    this.headerPanel()
    if (CONTACT_PROBE) {
      Button('只读检测系统联系人来源').enabled(!this.busy).backgroundColor(ink).onClick(() => {
        this.task(async () => {
          this.sources = ''
          this.sources = await inspectSources(this.getUIContext().getHostContext() as common.UIAbilityContext)
        })
      })
      if (this.sources) { Text(this.sources).fontColor(muted).fontSize(14).width('100%') }
    }
    if (this.connected) { this.settingsPanel() }
  }

  @Builder
  accountFooter() {
    Button('退出并移除凭据').enabled(!this.busy).fontSize(14).fontColor('#A43F44').backgroundColor(Color.Transparent)
      .onClick(() => { this.task(async () => { await this.disconnect() }) })
  }

  @Builder
  overview() {
    Scroll() {
      Column({space:14}) {
        this.accountPane()
        if (this.viewing && this.selected) {
          this.personPanel(this.selected)
        } else if (this.connected) {
          this.compactCalendar()
          if (CONTACT_GROUP) { this.contactsPanel() }
          this.accountFooter()
        } else if (!this.restoring) {
          this.loginPanel()
        }
      }.width('100%').constraintSize({maxWidth:600})
    }.width('100%').height('100%')
      .align(Alignment.Top).scrollBar(BarState.Auto)
  }

  @Builder
  compactCalendar() {
    Column({space:14}) {
      this.calendarHeading()
      Column({space:4}) { this.calendarRows() }.width('100%')
      this.syncButton()
    }.alignItems(HorizontalAlign.Start).padding(18).backgroundColor(Color.White).borderRadius(20).width('100%')
  }

  build() {
    Stack() {
      this.overview()
    }.width('100%').height('100%').padding(16).backgroundColor(paper)
  }
}
