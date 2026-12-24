import { BusinessError } from '@kit.BasicServicesKit'
import { hilog } from '@kit.PerformanceAnalysisKit'
import { common } from '@kit.AbilityKit'
import { workScheduler } from '@kit.BackgroundTasksKit'
import { AddressBook, Book, Cache, Contacts, Dav, CalendarSync, syncGroup } from '../core/index'
import { AppleWire, Login } from './Cloud'
import { openVault } from './Vault'
import { openCalendar } from './Calendar'

import { openGroup } from './Group'
import { CONTACT_GROUP } from './Mode'

export const JOB: number = 39107
export const INTERVALS: number[] = [15, 30, 60, 120, 240, 360, 720]
export const DEFAULT_INTERVAL: number = 120

export function isCalendarJob(id: number): boolean {
  return id === JOB || id === JOB + 1
}

// Verify the replacement before retiring the old task. Reusing an ID immediately
// after stopWork can race with removal by the scheduler.
export async function schedule(ctx: common.Context, enabled: boolean, minutes: number = DEFAULT_INTERVAL): Promise<number> {
  if (!INTERVALS.includes(minutes)) throw new Error('不支持此同步间隔')
  const tasks = (await workScheduler.obtainAllWorks()).filter((w: workScheduler.WorkInfo) => isCalendarJob(w.workId))
  if (!enabled) {
    for (const w of tasks) workScheduler.stopWork(w, true)
    return 0
  }
  const requested = Math.max(30, minutes)
  const same = tasks.find((w: workScheduler.WorkInfo) => w.repeatCycleTime === requested * 60000)
  const current = same ?? tasks[0]
  for (const w of tasks) {
    if (w.workId !== current.workId) workScheduler.stopWork(w, true)
  }
  if (same) return requested
  const id = current?.workId === JOB ? JOB + 1 : JOB
  const work: workScheduler.WorkInfo = {
    workId: id, bundleName: ctx.applicationInfo.name, abilityName: 'SyncWorker',
    networkType: workScheduler.NetworkType.NETWORK_TYPE_ANY, repeatCycleTime: requested * 60000,
    isRepeat: true, isPersisted: true
  }
  let started = false
  try {
    workScheduler.startWork(work)
    started = true
    const registered = await workScheduler.getWorkStatus(id)
    const actual = (registered.repeatCycleTime ?? 0) / 60000
    if (registered.workId !== id || !INTERVALS.includes(actual)) throw new Error('未能核实系统任务')
    if (current) workScheduler.stopWork(current, true)
    hilog.info(0x0001, 'HDCalendarJob', 'registered minutes=%{public}d', actual)
    return actual
  } catch (e) {
    if (started) workScheduler.stopWork(work, true)
    const code = (e as BusinessError).code ?? 0
    hilog.warn(0x0001, 'HDCalendarJob', 'minutes=%{public}d code=%{public}d', requested, code)
    if (current?.repeatCycleTime) return current.repeatCycleTime / 60000
    if (!started && requested < DEFAULT_INTERVAL && (code === 9700005 || code === 9700004 || code === 401)) {
      return schedule(ctx, true, DEFAULT_INTERVAL)
    }
    throw new Error('后台任务未注册（' + code + '），请检查系统后台运行设置')
  }
}

// Store the URL list in the encrypted vault, outside the size-limited login asset.
export function calendarSelectionKey(login: Login): string {
  return 'calendar-selection:' + login.user.trim().toLowerCase()
}

export function calendarTimeKey(login: Login): string {
  return 'last-calendar-sync:' + login.user.trim().toLowerCase()
}

function catalogKey(login: Login, contacts: boolean): string {
  const kind = contacts ? (login.china ? 'contacts-cn' : 'contacts') : 'calendars'
  return 'catalog-v1:' + kind + ':' + login.user.trim().toLowerCase()
}

export function addressChoiceKey(login: Login): string {
  return 'selected:' + catalogKey(login, true)
}

// Cached metadata is for display only. Confirm the collection and its access
// rights with DAV before allowing a new binding or a contact review.
export function cachedBooks(cache: Cache, login: Login, contacts: boolean): Book[] {
  const data = cache.get(catalogKey(login, contacts))
  if (!data) return []
  try {
    const books = JSON.parse(data) as Book[]
    if (!Array.isArray(books)) return []
    const seen = new Set<string>()
    for (const book of books) {
      if (!book || book.contacts !== contacts || typeof book.readOnly !== 'boolean' ||
        typeof book.title !== 'string' || typeof book.url !== 'string' ||
        !book.url.startsWith('https://') || seen.has(book.url) ||
        (book.color !== undefined && !/^#[0-9a-f]{6}$/i.test(book.color))) return []
      seen.add(book.url)
    }
    return books
  } catch (e) { return [] }
}

export function saveBooks(cache: Cache, login: Login, contacts: boolean, books: Book[]): void {
  if (!books.length) return
  const key = catalogKey(login, contacts)
  const data = JSON.stringify(books)
  if (cache.get(key) !== data) cache.set(key, data)
}

export function clearCatalogs(cache: Cache, login: Login): void {
  cache.drop(catalogKey(login, false))
  cache.drop(catalogKey(login, true))
  cache.drop(addressChoiceKey(login))
}

export function selectedCalendars(cache: Cache, login: Login): string[] {
  const saved = cache.get(calendarSelectionKey(login))
  if (saved === undefined) return login.calendarUrl ? [login.calendarUrl] : []
  const urls = JSON.parse(saved) as string[]
  return Array.from(new Set<string>(urls))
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
  const urls = selectedCalendars(cache, login)
  if (urls.length > 0) {
    const books = await dav.discover(false, login.china)
    saveBooks(cache, login, false, books)
    let done = 0
    for (const url of urls) {
      wire.ensureActive()
      const book = books.find((b: Book) => b.url === url)
      if (!book || book.readOnly) continue
      try {
        const session = await openCalendar(ctx, login.user, book, true)
        const sync = new CalendarSync(login.user, book, wire, session.calendar, session.store)
        await sync.run(session.state)
        done++
      } catch (e) { wire.ensureActive() }
    }
    if (done === urls.length) cache.set(calendarTimeKey(login), String(Date.now()))
  }
}
