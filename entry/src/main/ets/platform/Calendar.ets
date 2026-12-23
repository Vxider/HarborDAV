import { calendarManager } from '@kit.CalendarKit'
import { abilityAccessCtrl, common, Permissions } from '@kit.AbilityKit'
import { fileIo as fs } from '@kit.CoreFileKit'
import { util } from '@kit.ArkTS'
import { Appointment, Binding, NativeCalendar, Book, StateStore, Snapshot, accountKey, titleFor, newSnapshot } from '../core/index'
import { FULL_CALENDAR } from './Mode'

const frequencies: string[] = ['YEARLY', 'MONTHLY', 'WEEKLY', 'DAILY']

function recurrence(rule: calendarManager.RecurrenceRule): string {
  let text = 'FREQ=' + frequencies[rule.recurrenceFrequency]
  if (rule.interval && rule.interval > 1) text += ';INTERVAL=' + rule.interval
  if (rule.count && rule.count > 0) text += ';COUNT=' + rule.count
  return text
}

function toSystem(e: Appointment): calendarManager.Event {
  const place: calendarManager.Location = { location: e.place }
  const out: calendarManager.Event = {
    type: calendarManager.EventType.NORMAL, title: e.title, startTime: e.start, endTime: e.end,
    isAllDay: e.allDay, identifier: e.uid, description: e.notes, location: place, reminderTime: e.reminder
  }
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
  private id: number
  constructor(calendar: calendarManager.Calendar, key: string) {
    this.calendar = calendar
    this.key = key
    this.id = calendar.id
    this.binding()
  }
  binding(): Binding {
    const account = this.calendar.getAccount()
    if (this.calendar.id <= 0 || this.calendar.id !== this.id ||
      account.type !== calendarManager.CalendarType.CALDAV || account.name !== this.key) {
      throw new Error('系统未返回对应的独立 CalDAV 账户')
    }
    return { key: account.name, type: account.type, id: this.id }
  }
  async list(): Promise<Appointment[]> {
    this.binding()
    const rows = await this.calendar.getEvents(undefined, ['id','title','startTime','endTime','isAllDay',
      'identifier','description','location','reminderTime','recurrenceRule','attendee'])
    const result: Appointment[] = []
    for (const row of rows) {
      const event: Appointment = {
        id: row.id ?? 0, uid: row.identifier ?? '', title: row.title ?? '', start: row.startTime,
        end: row.endTime, allDay: row.isAllDay ?? false, notes: row.description ?? '',
        place: row.location?.location ?? '', repeat: row.recurrenceRule ? recurrence(row.recurrenceRule) : '',
        reminder: row.reminderTime ?? [], protectedFields: !!row.attendee?.length || !!row.recurrenceRule
      }
      result.push(event)
    }
    return result
  }
  async insert(event: Appointment): Promise<number> {
    this.binding()
    return this.calendar.addEvent(toSystem(event))
  }
  async update(event: Appointment): Promise<void> {
    this.binding()
    await this.calendar.updateEvent(toSystem(event))
  }
  async remove(id: number): Promise<void> {
    this.binding()
    await this.calendar.deleteEvent(id)
  }
}

export class Ledger implements StateStore {
  private path: string
  constructor(dir: string, id: number) {
    this.path = dir + '/cal-' + id + '.json'
  }
  load(): Snapshot | undefined {
    if (!fs.accessSync(this.path)) return undefined
    return JSON.parse(fs.readTextSync(this.path)) as Snapshot
  }
  uuid(): string { return util.generateRandomUUID() }
  save(state: Snapshot): void {
    const temp = this.path + '.tmp'
    const f = fs.openSync(temp, fs.OpenMode.CREATE | fs.OpenMode.TRUNC | fs.OpenMode.WRITE_ONLY)
    try {
      const bytes = util.TextEncoder.create().encodeInto(JSON.stringify(state))
      if (fs.writeSync(f.fd, bytes.buffer as ArrayBuffer) !== bytes.byteLength) throw new Error('无法保存完整同步记录')
      fs.fsyncSync(f.fd)
    } finally {
      fs.closeSync(f)
    }
    fs.renameSync(temp, this.path)
  }
}

export interface Session {
  calendar: NativeCalendar
  store: Ledger
  state: Snapshot
}

export async function openCalendar(ctx: common.UIAbilityContext, user: string, book: Book): Promise<Session> {
  if (book.contacts || book.readOnly) throw new Error('仅能绑定可写的日历')
  const required: Permissions[] = FULL_CALENDAR ?
    ['ohos.permission.READ_WHOLE_CALENDAR', 'ohos.permission.WRITE_WHOLE_CALENDAR'] :
    ['ohos.permission.READ_CALENDAR', 'ohos.permission.WRITE_CALENDAR']
  const result = await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(ctx, required)
  if (result.authResults.length !== required.length || result.authResults.some((n: number) => n !== 0)) {
    throw new Error('缺少日历读写授权，未同步')
  }
  const key = accountKey(user, book)
  const manager = calendarManager.getCalendarManager(ctx)
  const matches = (await manager.getAllCalendars()).filter((c: calendarManager.Calendar) => {
    const a = c.getAccount()
    return a.type === calendarManager.CalendarType.CALDAV && a.name === key
  })
  if (matches.length > 1) throw new Error('存在多个同名账户，请检查系统日历')
  const account: calendarManager.CalendarAccount = {
    name: key, type: calendarManager.CalendarType.CALDAV, displayName: titleFor(book)
  }
  const target = matches.length === 1 ? matches[0] : await manager.createCalendar(account)
  const calendar = new IsolatedCalendar(target, key)
  const store = new Ledger(ctx.filesDir, target.id)
  let state = store.load()
  if (!state) {
    if ((await calendar.list()).length > 0) throw new Error('已有日程但缺少映射，为避免混入未执行同步')
    state = newSnapshot(user, book, calendar)
    store.save(state)
  }
  return { calendar: calendar, store: store, state: state }
}
