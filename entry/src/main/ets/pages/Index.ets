import { inspectSources } from '../platform/Sources'
import { common } from '@kit.AbilityKit'
import { util } from '@kit.ArkTS'
import { Book, CalendarSync, Contacts, Dav, Person, Link, titleFor, matchesPerson } from '../core/index'
import { AppleWire, Login, remember, recall, forget } from '../platform/Cloud'
import { openCalendar, Session } from '../platform/Calendar'
import { FULL_CALENDAR, CONTACT_PROBE } from '../platform/Mode'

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
  @State writable: boolean = false
  @State editing: boolean = false
  @State fullName: string = ''
  @State family: string = ''
  @State given: string = ''
  @State company: string = ''
  @State phones: string[] = []
  @State emails: string[] = []
  @State phoneLabels: string[] = []
  @State emailLabels: string[] = []
  @State sources: string = ''
  private version: string = ''
  @State editUrl: string = ''
  @State deletion: string = ''
  @State adding: boolean = false
  @State eventTitle: string = ''
  @State eventTime: string = ''
  @State duration: string = '60'
  private draftId: string = ''
  @State page: number = 0
  private account?: Login
  private wire?: AppleWire
  private contacts?: Contacts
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
        await this.connect(login, false)
      }
    })
  }

  onPageShow(): void {
    if (this.connected && !this.busy && !this.editing && !this.adding && !this.deletion && Date.now() - this.last > 30000) {
      this.task(async () => {
        await this.refreshSelected(this.current, this.activeAddress)
      })
    }
  }

  private async task(action: () => Promise<void>): Promise<void> {
    if (this.busy) return
    this.busy = true
    this.error = false
    this.notice = ''
    try {
      await action()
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
    await this.sync.create(this.session.state, this.eventTitle, this.eventTime, Number(this.duration), this.draftId)
    this.adding = false
    await this.syncBook(this.current)
  }

  private async deleteDay(url: string): Promise<void> {
    if (!this.sync || !this.session) return
    this.deletion = ''
    await this.sync.confirmDeletion(this.session.state, url)
    this.pending = this.session.state.pending.slice()
    this.notice = '已从 iCloud 删除该日程'
  }

  private async openPeople(book: Book): Promise<void> {
    if (!this.wire || !this.account) return
    if (book.url !== this.activeAddress?.url) {
      this.contacts = new Contacts(book, this.wire)
      this.activeAddress = book
      this.contactsTitle = book.title
      this.people = []
      this.search = ''
      this.writable = !book.readOnly
      this.editing = false
    }
    await this.readPeople()
    if (this.account.contactUrl !== book.url) {
      this.account.contactUrl = book.url
      await remember(this.account)
    }
  }

  private async readPeople(): Promise<void> {
    if (!this.contacts) return
    const result = await this.contacts.refresh()
    this.people = result.people
    this.notice = '已读取 ' + this.people.length + ' 位联系人，跳过 ' + result.skipped + ' 条群组或不支持的名片'
    this.page = 0
  }

  private edit(p?: Person): void {
    this.draftId = util.generateRandomUUID()
    this.editUrl = p?.url ?? ''
    this.fullName = p?.name ?? ''
    this.family = p?.family ?? ''
    this.given = p?.given ?? ''
    this.company = p?.company ?? ''
    this.version = p?.etag ?? ''
    this.phones = p?.phones.length ? p.phones.slice() : ['']
    this.emails = p?.emails.length ? p.emails.slice() : ['']
    this.phoneLabels = p?.phoneLabels.slice() ?? []
    this.emailLabels = p?.emailLabels.slice() ?? []
    this.deletion = ''
    this.editing = true
  }

  private async submit(remove: boolean): Promise<void> {
    if (!this.contacts || !this.writable) return
    const p: Person = {
      url: this.editUrl, etag: this.version, name: this.fullName.trim() || this.family.trim() + this.given.trim(),
      family: this.family.trim(), given: this.given.trim(), company: this.company.trim(),
      phones: this.phones.map((v: string) => v.trim()), emails: this.emails.map((v: string) => v.trim()),
      phoneLabels: this.phoneLabels, emailLabels: this.emailLabels
    }
    this.deletion = ''
    if (remove) await this.contacts.remove(p.url, p.etag)
    else await this.contacts.save(p, this.draftId)
    this.editing = false
    this.people = this.people.filter((v: Person) => v.url !== p.url)
    try { await this.readPeople() }
    catch (e) { throw new Error('iCloud 已确认提交，列表刷新失败。请点「打开或刷新」，无需重复提交。') }
  }

  private async disconnect(): Promise<void> {
    await forget()
    this.wire = undefined
    this.account = undefined
    this.contacts = undefined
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
    this.editUrl = ''
    this.draftId = ''
    this.search = ''
    this.fullName = ''
    this.phones = []
    this.emails = []
    this.phoneLabels = []
    this.emailLabels = []
    this.family = ''
    this.given = ''
    this.company = ''
    this.sources = ''
    this.version = ''
    this.deletion = ''
    this.editing = false
    this.connected = false
    this.notice = '已移除登录凭据。系统中的独立日历与同步记录保留。'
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
      Text(p.name.slice(0,1) || '·').fontColor(teal).fontSize(18).width(42).height(42)
        .textAlign(TextAlign.Center).backgroundColor('#E1F3EF').borderRadius(21)
      Column({space:3}) {
        Text(p.name || '未命名').fontColor(ink).fontWeight(FontWeight.Medium)
        Text(p.phones[0] || p.emails[0] || p.company).fontSize(13).fontColor(muted)
      }.alignItems(HorizontalAlign.Start).layoutWeight(1)
      Text('›').fontColor(muted).fontSize(24)
    }.width('100%').onClick(() => { this.edit(p) })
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
      this.heading('独立通讯录', '联系人只在此应用内显示，保存时直接更新 iCloud。')
      ForEach(this.addresses,(book:Book) => {
        this.addressRow(book)
      },(book:Book) => book.url)
      if (this.contactsTitle.length > 0) {
        Row() {
          Text(this.contactsTitle + ' · ' + this.people.length).layoutWeight(1).fontColor(muted)
          if (this.writable) {
            Button('＋ 新建').backgroundColor(teal).onClick(() => { this.edit() })
          }
        }.width('100%')
        TextInput({placeholder:'搜索姓名、公司、号码或邮箱',text:this.search})
          .onChange((s:string) => { this.search = s; this.page = 0 })
        ForEach(this.filtered().slice(this.page*30,this.page*30+30),(p:Person) => {
          this.personRow(p)
        },(p:Person) => JSON.stringify(p))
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

  @Builder
  fieldRow(index: number, phone: boolean) {
    Row({space:8}) {
      Text(phone ? (this.phoneLabels[index] || '电话') : (this.emailLabels[index] || '邮箱'))
        .width(62).fontSize(13).fontColor(muted).maxLines(2)
      TextInput({placeholder:phone ? '电话号码' : '邮箱地址', text:phone ? this.phones[index] : this.emails[index]})
        .type(phone ? InputType.PhoneNumber : InputType.Email).enabled(this.writable).layoutWeight(1)
        .onChange((v:string) => {
          this.deletion = ''
          if (phone) this.phones[index] = v
          else this.emails[index] = v
        })
    }.width('100%')
  }

  @Builder
  editPanel() {
    Column({space:14}) {
      this.heading(this.editUrl ? '联系人详情' : '新建联系人','iCloud · ' + this.contactsTitle +
        (this.writable ? '  /  清空号码或邮箱并保存会移除该项。' : '  /  只读'))
      TextInput({placeholder:'显示姓名（留空时使用姓和名）',text:this.fullName}).enabled(this.writable)
        .onChange((v:string) => { this.fullName = v; this.deletion = '' })
      Row({space:8}) {
        TextInput({placeholder:'姓',text:this.family}).layoutWeight(1).enabled(this.writable)
          .onChange((v:string) => { this.family = v; this.deletion = '' })
        TextInput({placeholder:'名',text:this.given}).layoutWeight(1).enabled(this.writable)
          .onChange((v:string) => { this.given = v; this.deletion = '' })
      }
      TextInput({placeholder:'公司',text:this.company}).enabled(this.writable)
        .onChange((v:string) => { this.company = v; this.deletion = '' })
      ForEach(this.phones, (v:string, i:number) => {
        this.fieldRow(i, true)
      }, (v:string, i:number) => 'phone-' + i)
      if (this.writable) {
        Button('＋ 添加电话').fontColor(teal).backgroundColor(paper)
          .onClick(() => { this.phones.push(''); this.deletion = '' })
      }
      ForEach(this.emails, (v:string, i:number) => {
        this.fieldRow(i, false)
      }, (v:string, i:number) => 'mail-' + i)
      if (this.writable) {
        Button('＋ 添加邮箱').fontColor(teal).backgroundColor(paper)
          .onClick(() => { this.emails.push(''); this.deletion = '' })
        Button('保存到 iCloud').width('100%').backgroundColor(teal)
          .onClick(() => { this.task(async () => { await this.submit(false) }) })
        if (this.editUrl.length > 0) {
          Button(this.deletion === this.editUrl ? '再次点击确认从 iCloud 删除' : '删除联系人')
            .fontColor('#9D3225').backgroundColor('#FCEAE8').width('100%')
            .onClick(() => {
              if (this.deletion === this.editUrl) this.task(async () => { await this.submit(true) })
              else this.deletion = this.editUrl
            })
        }
      }
      Button('返回').fontColor(ink).backgroundColor(paper).onClick(() => { this.editing = false; this.deletion = '' })
    }.width('100%').backgroundColor(Color.White).borderRadius(20).padding(20)
  }

  build() {
    Scroll() {
      Column({space:16}) {
        Column({space:8}) {
          Text('HarborDAV').fontSize(31).fontColor(Color.White).fontWeight(FontWeight.Bold)
          Text(this.connected ? this.user : '日历与联系人  /  iCloud').fontSize(15).fontColor('#A8E9DF')
          Text('独立日历账户  ·  通讯录应用内隔离').fontSize(13).fontColor('#DFEDEB')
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
        if (CONTACT_PROBE && !this.editing && !this.adding) {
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
        } else if (this.editing) {
          this.editPanel()
        } else {
          this.calendarPanel()
          this.contactsPanel()
          Text('回到前台时刷新上次选择的日历和通讯录。退出后保留系统中的独立日历及本机同步记录。')
            .fontColor(muted).fontSize(13).lineHeight(20)
          Button('退出并移除凭据').fontColor(ink).backgroundColor('#DFEAEC')
            .onClick(() => { this.task(async () => { await this.disconnect() }) })
        }
      }.enabled(!this.busy).width('100%').padding({left:16,right:16,top:20,bottom:36})
    }.backgroundColor(paper).width('100%').height('100%')
  }
}
