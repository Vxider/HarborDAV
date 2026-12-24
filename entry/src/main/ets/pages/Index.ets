import { inspectSources } from '../platform/Sources'
import { common } from '@kit.AbilityKit'
import { util } from '@kit.ArkTS'
import { Book, CalendarSync, Dav, Person, Link, titleFor, matchesPerson } from '../core/index'
import { AppleWire, Login, remember, recall, forget } from '../platform/Cloud'
import { openCalendar, Session } from '../platform/Calendar'
import { exclusive, openVault } from '../platform/Vault'
import { schedule, refreshContacts, cached, CachedBook } from '../platform/Refresh'
import { FULL_CALENDAR, CONTACT_PROBE, CONTACT_GROUP } from '../platform/Mode'

const ink = '#11364A'
const teal = '#08766B'
const muted = '#496471'
const paper = '#F0F5F5'

@Entry
@Component
struct Index {
  @State user: string = ''
  @State password: string = ''
  @State china: boolean = true
  @State connected: boolean = false
  @State busy: boolean = false
  @State calendarNotice: string = ''
  @State notice: string = ''
  @State error: boolean = false
  @State calendars: Book[] = []
  @State addresses: Book[] = []
  @State active: string = ''
  @State pending: Link[] = []
  @State people: Person[] = []
  @State search: string = ''
  @State contactsTitle: string = ''
  @State viewing: boolean = false
  @State selected: Person | undefined = undefined
  @State sources: string = ''
  @State autoSync: boolean = false
  @State backgroundStatus: string = ''
  @State contactStatus: string = ''
  @State groupUrl: string = ''
  @State online: boolean = false
  @State deletion: string = ''
  @State adding: boolean = false
  @State eventTitle: string = ''
  @State eventTime: string = ''
  @State duration: string = '60'
  private draftId: string = ''
  @State page: number = 0
  private account?: Login
  private wire?: AppleWire
  private current?: Book
  private activeAddress?: Book
  private session?: Session
  private sync?: CalendarSync
  private last: number = 0

  aboutToAppear(): void {
    this.task(async () => {
      const login = await recall()
      if (login) {
        this.user = login.user
        this.china = login.china
        this.account = login
        this.wire = new AppleWire(login)
        this.connected = true
        this.groupUrl = login.groupUrl ?? ''
        this.autoSync = !!login.background
        const cache = await openVault(this.ctx())
        const saved = cache.get('contacts')
        if (saved && login.contactUrl) {
          const info = JSON.parse(saved) as CachedBook
          if (info.user === login.user && info.book.url === login.contactUrl) {
            this.useCache(info.book, login)
            this.people = cached(cache,login,info.book).people
            this.contactStatus = '加密缓存 · ' + new Date(info.time).toLocaleString()
          }
        }
        if (login.background) {
          try { await schedule(this.ctx(), true) }
          catch (e) { this.backgroundStatus = '后台调度注册失败，请重新开启' }
        }
        await this.connect(login, false)
      }
    })
  }

  onPageShow(): void {
    if (this.connected && !this.busy && !this.viewing && !this.adding && !this.deletion && Date.now() - this.last > 30000) {
      this.task(async () => {
        if (!this.online && this.account) await this.connect(this.account, false)
        else await this.refreshSelected(this.current, this.activeAddress)
      })
    }
  }

  private async task(action: () => Promise<void>): Promise<void> {
    if (this.busy) return
    this.busy = true
    this.error = false
    this.notice = ''
    try {
      await exclusive(this.ctx(), async () => {
        const cache = await openVault(this.ctx())
        this.backgroundStatus = cache.get('background') ?? ''
        await action()
      })
      this.last = Date.now()
    } catch (e) {
      this.error = true
      this.notice = (e as Error).message || '同步未完成，请检查网络和权限'
    } finally {
      this.busy = false
    }
  }

  private async connect(login: Login, save: boolean): Promise<void> {
    if (!login.user.includes('@') || login.user.includes(':') ||
        !/^[a-zA-Z]{4}(-?[a-zA-Z]{4}){3}$/.test(login.password)) {
      throw new Error('请输入 Apple 账户邮箱和 16 位 App 专用密码。请勿输入账户主密码。')
    }
    this.online = false
    this.calendars = []
    this.addresses = []
    const wire = new AppleWire(login)
    const dav = new Dav(wire)
    let calendarError = ''
    let addressError = ''
    try { this.calendars = await dav.discover(false,login.china) }
    catch (e) { calendarError = '日历 · ' + (e as Error).message }
    try { this.addresses = await dav.discover(true,login.china) }
    catch (e) { addressError = '通讯录 · ' + (e as Error).message }
    if (!this.calendars.length && !this.addresses.length) throw new Error(calendarError + '\n' + addressError)
    if (save) await remember(login)
    this.password = ''
    this.online = true
    this.account = login
    this.wire = wire
    this.connected = true
    this.notice = calendarError || addressError || '请选择要同步的 iCloud 日历或通讯录'
    this.error = !!calendarError || !!addressError
    const selected = this.calendars.find((b:Book) => b.url === login.calendarUrl)
    const address = this.addresses.find((b:Book) => b.url === login.contactUrl)
    await this.refreshSelected(selected, address)
    if (calendarError || addressError) this.notice = calendarError || addressError
  }

  private async refreshSelected(calendar?: Book, address?: Book): Promise<void> {
    const failures: string[] = []
    if (calendar && !calendar.readOnly) {
      try { await this.syncBook(calendar) }
      catch (e) { failures.push('日历 · ' + (e as Error).message) }
    }
    if (address) {
      try { await this.openPeople(address) }
      catch (e) { failures.push('通讯录 · ' + (e as Error).message) }
    }
    if (failures.length > 0) throw new Error(failures.join('\n'))
  }

  private async syncBook(book: Book): Promise<void> {
    if (!this.wire || !this.account) return
    const ctx = this.getUIContext().getHostContext() as common.UIAbilityContext
    const session = await openCalendar(ctx, this.user, book)
    const sync = new CalendarSync(this.user, book, this.wire, session.calendar, session.store)
    this.pending = []
    this.deletion = ''
    this.session = session
    this.sync = sync
    this.current = book
    this.active = book.url
    this.calendarNotice = ''
    const report = await sync.run(session.state)
    if (this.account.calendarUrl !== book.url) {
      this.account.calendarUrl = book.url
      await remember(this.account)
    }
    this.pending = session.state.pending.slice()
    this.calendarNotice = book.title + ' · 下载 ' + report.pulled + '  上传 ' + report.pushed +
      '  跳过 ' + report.skipped + '  冲突 ' + report.conflicts
    if (report.conflicts > 0) this.calendarNotice += '\n有同时修改的日程，已保留两端版本。'
  }

  private startEvent(): void {
    this.eventTitle = ''
    const next = new Date(Date.now() + 3600000)
    this.eventTime = next.getFullYear() + '-' + String(next.getMonth() + 1).padStart(2, '0') + '-' +
      String(next.getDate()).padStart(2, '0') + ' ' + String(next.getHours()).padStart(2, '0') + ':00'
    this.duration = '60'
    this.draftId = util.generateRandomUUID()
    this.adding = true
  }

  private async addEvent(): Promise<void> {
    if (!this.sync || !this.session || !this.current) return
    if (JSON.stringify(this.session.store.load()) !== JSON.stringify(this.session.state)) {
      throw new Error('日历已更新，请先重新同步并核对日程')
    }
    await this.sync.create(this.session.state, this.eventTitle, this.eventTime, Number(this.duration), this.draftId)
    this.adding = false
    await this.syncBook(this.current)
  }

  private async deleteDay(url: string): Promise<void> {
    if (!this.sync || !this.session) return
    this.deletion = ''
    if (JSON.stringify(this.session.store.load()) !== JSON.stringify(this.session.state)) {
      throw new Error('日历已更新，请先重新同步并核对日程')
    }
    await this.sync.confirmDeletion(this.session.state, url)
    this.pending = this.session.state.pending.slice()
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

  private async switchBackground(): Promise<void> {
    if (!this.account) return
    const enabled = !this.autoSync
    await schedule(this.ctx(), enabled)
    this.account.background = enabled
    try { await remember(this.account) }
    catch (e) {
      this.account.background = !enabled
      await schedule(this.ctx(), !enabled)
      throw new Error('无法更新安全存储，后台设置未保存')
    }
    this.autoSync = enabled
  }

  private async disconnect(): Promise<void> {
    if (this.autoSync) await schedule(this.ctx(), false)
    const cache = await openVault(this.ctx())
    await forget()
    cache.clearContacts()
    this.autoSync = false
    this.online = false
    this.groupUrl = ''
    this.backgroundStatus = ''
    this.contactStatus = ''
    this.selected = undefined
    this.wire = undefined
    this.account = undefined
    this.current = undefined
    this.activeAddress = undefined
    this.sync = undefined
    this.session = undefined
    this.people = []
    this.pending = []
    this.addresses = []
    this.calendars = []
    this.contactsTitle = ''
    this.active = ''
    this.calendarNotice = ''
    this.user = ''
    this.password = ''
    this.eventTitle = ''
    this.eventTime = ''
    this.draftId = ''
    this.search = ''
    this.sources = ''
    this.deletion = ''
    this.viewing = false
    this.connected = false
    this.notice = '凭据和联系人缓存已移除。系统分组联系人、独立日历及日历映射保留。'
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
        .type(InputType.Email).onChange((v:string) => { this.user = v })
      TextInput({placeholder:'xxxx-xxxx-xxxx-xxxx',text:this.password})
        .type(InputType.Password).onChange((v:string) => { this.password = v })
      Row() {
        Text('中国大陆 iCloud 通讯录').fontColor(ink).layoutWeight(1)
        Toggle({type:ToggleType.Switch,isOn:this.china}).selectedColor(teal)
          .onChange((v:boolean) => { this.china = v })
      }.width('100%')
      Button('发现日历与通讯录').width('100%').backgroundColor(teal).height(48)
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
    Row({space:10}) {
      Circle().width(10).height(10).fill(this.active === book.url ? teal : '#BDCDCF')
      Text(titleFor(book)).fontColor(ink).fontSize(16).layoutWeight(1)
      Button(book.readOnly ? '只读' : this.active === book.url ? '立即同步' : '启用同步')
        .enabled(!book.readOnly).backgroundColor('#E1F3EF').fontColor(teal).fontSize(14)
        .onClick(() => { this.task(async () => { await this.syncBook(book) }) })
    }.width('100%')
  }

  @Builder
  pendingRow(link:Link) {
    Column({space:8}) {
      Text((JSON.parse(link.base) as string[])[0]).fontColor(ink)
      if (this.deletion === link.url) {
        Button('确认从 iCloud 删除').backgroundColor('#A33C35')
          .onClick(() => { this.task(async () => { await this.deleteDay(link.url) }) })
        Button('取消').onClick(() => { this.deletion = '' })
      } else {
        Button('申请删除').backgroundColor('#FBEBE7').fontColor('#973422').onClick(() => { this.deletion = link.url })
      }
    }
  }

  @Builder
  addressRow(book:Book) {
    Row({space:10}) {
      Text(book.title).fontColor(ink).layoutWeight(1)
      Button('打开或刷新').fontSize(14).backgroundColor('#E1F3EF').fontColor(teal)
        .onClick(() => { this.task(async () => { await this.openPeople(book) }) })
    }.width('100%')
  }

  @Builder
  personRow(p:Person) {
    Row({space:12}) {
      if (p.photo) {
        Image(p.photo).width(42).height(42).borderRadius(21).objectFit(ImageFit.Cover).syncLoad(false)
      } else {
        Text(p.name.slice(0,1) || '·').fontColor(teal).fontSize(18).width(42).height(42)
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
  calendarPanel() {
    Column({space:14}) {
      this.heading('系统日历', FULL_CALENDAR ? '同步所选的独立 iCloud 日历。新建时请选择对应的 iCloud 账户。' :
        '基础权限版 · 同步应用写入的日程。系统中新建的日程需要完整权限版。')
      if (this.calendarNotice) {
        Text(this.calendarNotice).fontSize(14).fontColor(teal).lineHeight(20)
      }
      ForEach(this.calendars,(book:Book) => {
        this.calendarRow(book)
      },(book:Book) => book.url)
      if (this.active.length > 0) {
        Button('＋ 新建 iCloud 日程').backgroundColor(teal).onClick(() => { this.startEvent() })
      }
      if (this.pending.length > 0) {
        Text('这些日程未在系统中读到。只有逐条确认后才会从 iCloud 删除。').fontColor('#994023').fontSize(14)
        ForEach(this.pending,(link:Link) => {
          this.pendingRow(link)
        },(link:Link) => link.url)
      }
    }.alignItems(HorizontalAlign.Start).padding(18).backgroundColor(Color.White).borderRadius(20).width('100%')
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
          Button('立即同步').fontSize(14).backgroundColor(teal)
            .onClick(() => { this.task(async () => { if (this.activeAddress) await this.openPeople(this.activeAddress) }) })
        }.width('100%')
        Text(this.contactStatus).fontSize(13).fontColor(muted)
        if (CONTACT_GROUP) {
          Text('首次启用请先在系统联系人中创建空分组「HarborDAV · iCloud」。本机副本可能进入华为云。系统中修改已关联的名片会回写 iCloud。')
            .fontSize(13).fontColor(muted).lineHeight(20)
          Button(this.groupUrl ? '暂停系统分组同步' : '启用本机分组双向同步')
            .backgroundColor(this.groupUrl ? ink : teal).enabled(this.online)
            .onClick(() => { this.task(async () => { await this.switchGroup() }) })
        }
        TextInput({placeholder:'搜索姓名、公司、号码或邮箱',text:this.search})
          .onChange((s:string) => { this.search = s; this.page = 0 })
        ForEach(this.filtered().slice(this.page*30,this.page*30+30),(p:Person) => {
          this.personRow(p)
        },(p:Person) => p.url + p.etag)
        Row({space:10}) {
          if (this.page>0) { Button('上一页').backgroundColor(ink).onClick(() => { this.page-- }) }
          if (this.filtered().length>(this.page+1)*30) { Button('下一页').backgroundColor(teal).onClick(() => { this.page++ }) }
        }
      }
    }.padding(18).backgroundColor(Color.White).borderRadius(20).width('100%')
  }

  @Builder
  eventPanel() {
    Column({space:14}) {
      this.heading('新建日程', 'iCloud · ' + (this.current?.title ?? '') + '  /  使用设备当地时间')
      TextInput({placeholder:'日程标题', text:this.eventTitle}).onChange((v:string) => { this.eventTitle = v })
      TextInput({placeholder:'YYYY-MM-DD HH:mm', text:this.eventTime}).onChange((v:string) => { this.eventTime = v })
      Row() {
        TextInput({text:this.duration}).layoutWeight(1).type(InputType.Number).onChange((v:string) => { this.duration = v })
        Text(' 分钟').fontColor(muted)
      }
      Button('保存到 iCloud').width('100%').backgroundColor(teal)
        .onClick(() => { this.task(async () => { await this.addEvent() }) })
      Button('取消').backgroundColor(paper).fontColor(ink).onClick(() => { this.adding = false })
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
      Button('返回通讯录').backgroundColor(teal).onClick(() => { this.viewing = false; this.selected = undefined })
    }.padding(20).width('100%').backgroundColor(Color.White).borderRadius(20)
  }

  @Builder
  settingsPanel() {
    Column({space:12}) {
      this.heading('后台自动同步', '联网后约每两小时由系统调度，可能延迟。开启后，重启首次解锁即允许锁屏后台使用专用密码。')
      Button(this.autoSync ? '关闭后台同步' : '开启后台同步').backgroundColor(this.autoSync ? ink : teal)
        .onClick(() => { this.task(async () => { await this.switchBackground() }) })
      if (this.backgroundStatus) { Text(this.backgroundStatus).fontSize(13).fontColor(muted) }
      if (!this.online) {
        Button('重新连接 iCloud').backgroundColor(teal).onClick(() => {
          this.task(async () => { if (this.account) await this.connect(this.account, false) })
        })
      }
    }.padding(18).width('100%').backgroundColor(Color.White).borderRadius(20)
  }

  build() {
    Scroll() {
      Column({space:16}) {
        Column({space:8}) {
          Text('HarborDAV').fontSize(31).fontColor(Color.White).fontWeight(FontWeight.Bold)
          Text(this.connected ? this.user : '日历与联系人  /  iCloud').fontSize(15).fontColor('#A8E9DF')
          Text('独立日历账户  ·  iCloud 通讯录同步').fontSize(13).fontColor('#DFEDEB')
        }.alignItems(HorizontalAlign.Start).width('100%').padding(22).backgroundColor(ink).borderRadius(22)
        if (this.busy) {
          Row({space:10}) {
            LoadingProgress().width(24).height(24).color(teal)
            Text('正在处理，请保持应用打开').fontColor(ink).fontSize(14)
          }
        }
        if (this.notice.length>0) {
          Text(this.notice).fontColor(this.error ? '#9D3225' : teal).fontSize(14).lineHeight(22).width('100%')
        }
        if (CONTACT_PROBE && !this.viewing && !this.adding) {
          Button('只读检测系统联系人来源').backgroundColor(ink).onClick(() => {
            this.task(async () => {
              this.sources = ''
              this.sources = await inspectSources(this.getUIContext().getHostContext() as common.UIAbilityContext)
            })
          })
          if (this.sources) { Text(this.sources).fontColor(muted).fontSize(14).width('100%') }
        }
        if (!this.connected) {
          this.loginPanel()
        } else if (this.adding) {
          this.eventPanel()
        } else if (this.viewing && this.selected) {
          this.personPanel(this.selected)
        } else {
          this.settingsPanel()
          this.calendarPanel()
          this.contactsPanel()
          Text('回到前台时刷新上次选择的日历和通讯录。退出会清除名片缓存及关联，系统联系人和日历副本保留。')
            .fontColor(muted).fontSize(13).lineHeight(20)
          Button('退出并移除凭据').fontColor(ink).backgroundColor('#DFEAEC')
            .onClick(() => { this.task(async () => { await this.disconnect() }) })
        }
      }.enabled(!this.busy).width('100%').padding({left:16,right:16,top:20,bottom:36})
    }.backgroundColor(paper).width('100%').height('100%')
  }
}
