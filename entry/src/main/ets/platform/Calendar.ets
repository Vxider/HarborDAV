import { calendarManager } from '@kit.CalendarKit'
import { BusinessError } from '@kit.BasicServicesKit'
import { abilityAccessCtrl, common, Permissions } from '@kit.AbilityKit'
import { openVault } from './Vault'
import { util } from '@kit.ArkTS'
import { Cache, Appointment, Binding, NativeCalendar, Book, StateStore, Snapshot, accountKey, titleFor, newSnapshot } from '../core/index'
import { FULL_CALENDAR } from './Mode'

const frequencies: string[] = ['YEARLY', 'MONTHLY', 'WEEKLY', 'DAILY']

function calendarError(step: string, err: BusinessError): Error {
  const code = err.code ? '（' + err.code + '）' : ''
  return new Error(step + '失败' + code + '：' + (err.message || '请检查日历权限'))
}

function recurrence(rule?: calendarManager.RecurrenceRule): string {
  if (!rule) return ''
  // Calendar Kit can return a non-repeating placeholder for a single event.
  // Zero is a real yearly recurrence. Keep unfamiliar rules protected.
  const frequency: number = rule.recurrenceFrequency
  if (frequency === -1 && !rule.count && !rule.interval && !rule.expire &&
    !rule.excludedDates?.length && !rule.daysOfWeek?.length && !rule.daysOfMonth?.length &&
    !rule.daysOfYear?.length && !rule.weeksOfMonth?.length && !rule.weeksOfYear?.length &&
    !rule.monthsOfYear?.length) return ''
  if (!frequencies[frequency]) return 'FREQ=UNKNOWN'
  let text = 'FREQ=' + frequencies[rule.recurrenceFrequency]
  if (rule.interval && rule.interval > 1) text += ';INTERVAL=' + rule.interval
  if (rule.count && rule.count > 0) text += ';COUNT=' + rule.count
  return text
}

function toSystem(e: Appointment): calendarManager.Event {
  const out: calendarManager.Event = {
    type: calendarManager.EventType.NORMAL, title: e.title, startTime: e.start, endTime: e.end,
    isAllDay: e.allDay, identifier: e.uid, description: e.notes
  }
  if (e.place || e.id > 0) out.location = { location: e.place }
  if (e.reminder.length || e.id > 0) out.reminderTime = e.reminder
  if (e.id > 0) out.id = e.id
  if (e.allDay) out.timeZone = 'UTC'
  if (e.repeat) {
    const parts = e.repeat.split(';')
    const freq = frequencies.indexOf(parts[0].split('=')[1])
    if (freq < 0) throw new Error('未知重复规则')
    const rule: calendarManager.RecurrenceRule = {
      recurrenceFrequency: freq as calendarManager.RecurrenceFrequency
    }
    for (const part of parts) {
      if (part.startsWith('INTERVAL=')) rule.interval = Number(part.split('=')[1])
      if (part.startsWith('COUNT=')) rule.count = Number(part.split('=')[1])
    }
    out.recurrenceRule = rule
  }
  return out
}

class IsolatedCalendar implements NativeCalendar {
  private calendar: calendarManager.Calendar
  private key: string
  private accountType: calendarManager.CalendarType
  private accountName: string
  private id: number
  constructor(calendar: calendarManager.Calendar, key: string, accountName: string, accountType: calendarManager.CalendarType) {
    this.calendar = calendar
    this.key = key
    this.accountName = accountName
    this.accountType = accountType
    this.id = calendar.id
    this.binding()
  }
  binding(): Binding {
    const account = this.calendar.getAccount()
    if (this.calendar.id <= 0 || this.calendar.id !== this.id ||
      account.type !== this.accountType || account.name !== this.accountName) {
      throw new Error('系统日历身份不匹配，已停止同步')
    }
    // The sync ledger always identifies a collection, even under a shared OS account.
    return { key: this.key, type: account.type, id: this.id }
  }
  async list(): Promise<Appointment[]> {
    this.binding()
    let rows: calendarManager.Event[]
    try {
      // The no-argument overload lists all events. Recurrence is not a default field.
      rows = await this.calendar.getEvents()
      for (let i = 0; i < rows.length; i += 100) {
        const batch = rows.slice(i, i + 100)
        const ids = batch.map((row: calendarManager.Event) => row.id ?? 0)
        if (ids.some((id: number) => id <= 0)) throw new Error('缺少日程 ID')
        const filter = calendarManager.EventFilter.filterById(ids)
        const rules = await this.calendar.getEvents(filter, ['id', 'recurrenceRule'])
        const byId = new Map<number, calendarManager.Event>()
        for (const item of rules) byId.set(item.id ?? 0, item)
        for (const row of batch) {
          const item = byId.get(row.id ?? 0)
          if (!item) throw new Error('日程已变化，请重试')
          if (item.recurrenceRule) row.recurrenceRule = item.recurrenceRule
        }
      }
    } catch (e) { throw calendarError('读取系统日程', e as BusinessError) }
    const result: Appointment[] = []
    for (const row of rows) {
      const repeat = recurrence(row.recurrenceRule)
      const event: Appointment = {
        id: row.id ?? 0, uid: row.identifier ?? '', title: row.title ?? '', start: row.startTime,
        end: row.endTime, allDay: row.isAllDay ?? false, notes: row.description ?? '',
        place: row.location?.location ?? '', repeat: repeat,
        reminder: row.reminderTime ?? [], protectedFields: !!row.attendee?.length || repeat.length > 0
      }
      result.push(event)
    }
    return result
  }
  async insert(event: Appointment): Promise<number> {
    this.binding()
    try { return await this.calendar.addEvent(toSystem(event)) }
    catch (e) { throw calendarError('添加系统日程', e as BusinessError) }
  }
  async update(event: Appointment): Promise<void> {
    this.binding()
    try { await this.calendar.updateEvent(toSystem(event)) }
    catch (e) { throw calendarError('更新系统日程', e as BusinessError) }
  }
  async remove(id: number): Promise<void> {
    this.binding()
    await this.calendar.deleteEvent(id)
  }
}

export class Ledger implements StateStore {
  private cache: Cache
  private key: string
  constructor(cache: Cache, id: number) {
    this.cache = cache
    this.key = 'legacy:cal-' + id + '.json'
  }
  load(): Snapshot | undefined {
    const data = this.cache.get(this.key)
    return data ? JSON.parse(data) as Snapshot : undefined
  }
  uuid(): string { return util.generateRandomUUID() }
  save(state: Snapshot): void { this.cache.set(this.key, JSON.stringify(state)) }
}

export interface Session {
  calendar: NativeCalendar
  store: Ledger
  state: Snapshot
}

// Find only calendars that already have a verifiable binding to this iCloud
// collection. Never infer ownership from a display title alone.
export async function matchingExistingCalendars(ctx: common.Context, user: string, books: Book[],
  cache: Cache): Promise<string[]> {
  if (!books.length) return []
  const required: Permissions[] = FULL_CALENDAR ?
    ['ohos.permission.READ_WHOLE_CALENDAR', 'ohos.permission.WRITE_WHOLE_CALENDAR'] :
    ['ohos.permission.READ_CALENDAR', 'ohos.permission.WRITE_CALENDAR']
  const result = await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(
    ctx as common.UIAbilityContext, required)
  if (result.authResults.length !== required.length || result.authResults.some((n: number) => n !== 0)) {
    throw new Error('缺少日历读写授权，无法检查已有系统日历')
  }
  const manager = calendarManager.getCalendarManager(ctx)
  let calendars: calendarManager.Calendar[]
  try { calendars = await manager.getAllCalendars() }
  catch (e) { throw calendarError('查询系统日历账户', e as BusinessError) }

  const matches: string[] = []
  for (const book of books) {
    if (book.contacts || book.readOnly) continue
    const key = accountKey(user, book)
    const savedId = cache.get('grouped-calendar:' + key)
    const useLocal = cache.get('use-local:' + key) === '1'
    const pin = cache.get('local-calendar:' + key)
    const accountMatches = calendars.filter((c: calendarManager.Calendar) => {
      const account = c.getAccount()
      return account.type === calendarManager.CalendarType.CALDAV && account.name === key
    })
    if (useLocal || (savedId === undefined && accountMatches.length === 0 && pin !== undefined)) {
      const parts = pin?.match(/^(single|group):(\d+)$/)
      if (!parts) continue
      const target = calendars.find((c: calendarManager.Calendar) => c.id === Number(parts[2]))
      if (!target) continue
      const account = target.getAccount()
      const grouped = parts[1] === 'group'
      const expectedName = grouped ? 'iCloud · ' + user.trim().toLowerCase() : 'Local/' + key
      const expectedDisplay = book.title.trim().slice(0, 64)
      if (account.type === calendarManager.CalendarType.LOCAL && account.name === expectedName &&
        (!grouped || account.displayName === expectedDisplay)) matches.push(book.url)
      continue
    }
    if (savedId !== undefined) continue
    if (accountMatches.length === 1) matches.push(book.url)
  }
  return matches
}

export async function openCalendar(ctx: common.Context, user: string, book: Book, background: boolean = false,
  switchToLocal: boolean = false): Promise<Session> {
  if (book.contacts || book.readOnly) throw new Error('仅能绑定可写的日历')
  const required: Permissions[] = FULL_CALENDAR ?
    ['ohos.permission.READ_WHOLE_CALENDAR', 'ohos.permission.WRITE_WHOLE_CALENDAR'] :
    ['ohos.permission.READ_CALENDAR', 'ohos.permission.WRITE_CALENDAR']
  if (background) {
    for (const p of required) {
      if (abilityAccessCtrl.createAtManager().checkAccessTokenSync(ctx.applicationInfo.accessTokenId, p) !== 0) {
        throw new Error('后台日历权限不足')
      }
    }
  } else {
    const result = await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(ctx as common.UIAbilityContext, required)
    if (result.authResults.length !== required.length || result.authResults.some((n: number) => n !== 0)) {
      throw new Error('缺少日历读写授权，未同步')
    }
  }
  const key = accountKey(user, book)
  const cache = await openVault(ctx)
  const groupKey = 'grouped-calendar:' + key
  const savedId = cache.get(groupKey)
  const groupName = 'iCloud · ' + user.trim().toLowerCase()
  const manager = calendarManager.getCalendarManager(ctx)
  let calendars: calendarManager.Calendar[]
  try { calendars = await manager.getAllCalendars() }
  catch (e) { throw calendarError('查询系统日历账户', e as BusinessError) }
  const matches = calendars.filter((c: calendarManager.Calendar) => {
    const a = c.getAccount()
    return a.type === calendarManager.CalendarType.CALDAV && a.name === key
  })
  if (matches.length > 1) throw new Error('存在多个同名账户，请检查系统日历')
  const localKey = 'local-calendar:' + key
  const pin = cache.get(localKey)
  const legacy = savedId !== undefined || matches.length > 0
  const local = switchToLocal || !legacy || cache.get('use-local:' + key) === '1'
  const type = local ? calendarManager.CalendarType.LOCAL : calendarManager.CalendarType.CALDAV
  const grouped = local ? pin?.startsWith('group:') === true : savedId !== undefined
  const name = grouped ? groupName : local ? 'Local/' + key : key
  const displayName = grouped ? book.title.trim().slice(0, 64) :
    (local && legacy ? ('iCloud 本地 · ' + book.title).slice(0, 64) : titleFor(book))
  const pinnedId = local ? (pin ? pin.split(':')[1] : undefined) : savedId
  const existing = pinnedId !== undefined ?
    calendars.find((c: calendarManager.Calendar) => c.id === Number(pinnedId)) :
    (local ? undefined : matches[0])
  if ((pinnedId !== undefined && !existing) || (!local && savedId !== undefined && matches.length)) {
    throw new Error('找不到原来的系统日历，已停止同步以保护现有记录')
  }
  if (!existing && (background || !local || pin !== undefined || cache.get('use-local:' + key) === '1')) {
    throw new Error('缺少原有日历绑定，已停止同步')
  }
  const account: calendarManager.CalendarAccount = { name: name, type: type, displayName: displayName }
  if (!existing && (!displayName || calendars.some((c: calendarManager.Calendar) => {
    const a = c.getAccount()
    return a.type === type && a.name === name && (!grouped || a.displayName === displayName)
  }))) throw new Error('已存在同名日历但缺少绑定，未使用现有日历')
  let target: calendarManager.Calendar
  try { target = existing ?? await manager.createCalendar(account) }
  catch (e) { throw calendarError('创建本地日历', e as BusinessError) }
  if (!existing) {
    if (calendars.some((c: calendarManager.Calendar) => c.id === target.id)) {
      throw new Error('系统复用了已有日历，已停止写入')
    }
    const refreshed = await manager.getAllCalendars()
    const created = refreshed.find((c: calendarManager.Calendar) => c.id === target.id)
    if (!created || (grouped && created.getAccount().displayName !== displayName)) {
      throw new Error('系统未返回可区分的日历，已停止写入')
    }
    target = created
  }
  const calendar = new IsolatedCalendar(target, key, name, type)
  const store = new Ledger(cache, target.id)
  let state = store.load()
  if (state && (state.key !== key || state.calendarId !== target.id ||
      (state.calendarType ?? 'caldav') !== type || !existing)) throw new Error('日历绑定冲突，已停止同步')
  if (pinnedId !== undefined && !state) throw new Error('日历缺少同步记录，已停止同步')
  if (!state) {
    if ((await calendar.list()).length > 0) throw new Error('已有日程但缺少映射，为避免混入未执行同步')
    state = newSnapshot(user, book, calendar)
    store.save(state)
  }
  if (!existing) cache.set(localKey, 'single:' + target.id)
  if (!existing && book.color) {
    // Respect subsequent color changes made in the system calendar.
    try { await target.setConfig({ color: book.color }) }
    catch (e) { /* The system default color is also usable. */ }
  }
  return { calendar: calendar, store: store, state: state }
}
