import { common } from '@kit.AbilityKit'
import { workScheduler } from '@kit.BackgroundTasksKit'
import { AddressBook, Book, Cache, Contacts, Dav, CalendarSync, syncGroup } from '../core/index'
import { AppleWire, Login } from './Cloud'
import { openVault } from './Vault'
import { openGroup } from './Group'
import { openCalendar } from './Calendar'
import { CONTACT_GROUP } from './Mode'

export const JOB: number = 39107
export async function schedule(ctx: common.Context, enabled: boolean): Promise<void> {
  const tasks = await workScheduler.obtainAllWorks()
  const current = tasks.find((w: workScheduler.WorkInfo) => w.workId === JOB)
  if (!enabled && current) workScheduler.stopWork(current, true)
  if (enabled && !current) {
    workScheduler.startWork({ workId: JOB, bundleName: ctx.applicationInfo.name, abilityName: 'SyncWorker',
      networkType: workScheduler.NetworkType.NETWORK_TYPE_ANY, repeatCycleTime: 7200000, isRepeat: true, isPersisted: true })
  }
}

export interface CachedBook { user: string; book: Book; time: number }
export interface View { data: AddressBook; status: string }
export function cached(cache: Cache, login: Login, book: Book): AddressBook {
  const client = new Contacts(book, new AppleWire(login))
  return client.restore(cache.load(login.user, book))
}

export async function refreshContacts(ctx: common.Context, login: Login, book: Book, wire: AppleWire, bind: boolean): Promise<View> {
  const cache = await openVault(ctx)
  const client = new Contacts(book, wire)
  const before = cache.load(login.user, book)
  client.restore(before)
  let data = await client.refresh()
  const prior = client.items()
  wire.ensureActive()
  cache.replace(login.user, book, before, prior)
  let status = '加密缓存已更新'
  if (CONTACT_GROUP && (bind || login.groupUrl === book.url)) {
    const group = await openGroup(ctx, bind, () => { wire.ensureActive() })
    const report = await syncGroup(cache, login.user, book, data.people, group, client)
    if (report.pushed > 0) {
      data = await client.refresh()
      cache.replace(login.user, book, prior, client.items())
    }
    status = '系统分组 · 下载 ' + report.pulled + '  回写 ' + report.pushed + '  冲突 ' + report.conflicts +
      '  缺失 ' + report.missing + '  跳过 ' + report.skipped
  }
  return {data:data, status:status}
}

export async function backgroundRefresh(ctx: common.Context, wire: AppleWire, login: Login): Promise<void> {
  const cache = await openVault(ctx)
  const dav = new Dav(wire)
  const report: string[] = []
  if (login.contactUrl) {
    try {
      const books = await dav.discover(true, login.china)
      const book = books.find((b: Book) => b.url === login.contactUrl)
      if (!book) throw new Error('未发现通讯录')
      const view = await refreshContacts(ctx, login, book, wire, false)
      report.push('通讯录 ' + view.data.people.length + ' 人 · ' + view.status)
    } catch (e) { report.push('通讯录未完成，请在前台重试') }
  }
  if (login.calendarUrl) {
    try {
      const books = await dav.discover(false, login.china)
      const book = books.find((b: Book) => b.url === login.calendarUrl)
      if (!book || book.readOnly) throw new Error('未发现可写日历')
      const session = await openCalendar(ctx,login.user,book,true)
      const sync = new CalendarSync(login.user,book,wire,session.calendar,session.store)
      const r = await sync.run(session.state)
      report.push('日历下载 ' + r.pulled + '  回写 ' + r.pushed + '  冲突 ' + r.conflicts)
    } catch (e) { report.push('日历未完成，请在前台重试') }
  }
  cache.set('background', new Date().toLocaleString() + '  ' + report.join(' / '))
}
