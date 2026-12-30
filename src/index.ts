import { Dav } from './dav'
import { parseEvent, eventData, parsePerson, personData, confirmsCreation } from './formats'
import type {
  NativeCalendar,
  Appointment,
  StateStore,
  Book,
  Snapshot,
  Link,
  Item,
  Person,
  AddressBook,
  CalendarReport,
  Transport
} from './model'
export * from './model'
export * from './cache'
export * from './group'
export { Dav } from './dav'
export { parseEvent, eventData, parsePerson, personData, matchesPerson } from './formats'

export function accountKey(user: string, book: Book): string {
  if (book.contacts || !user.trim()) throw Error('日历账户无效')
  return 'HarborDAV/' + encodeURIComponent(user.trim().toLowerCase()) + '/' + encodeURIComponent(book.url)
}
export function titleFor(book: Book): string {
  return ('iCloud · ' + book.title).slice(0, 64)
}
function fingerprint(e: Appointment) {
  return JSON.stringify([
    e.title,
    e.start,
    e.end,
    e.allDay,
    e.place,
    e.notes,
    e.repeat,
    [...e.reminder].sort(),
    e.protectedFields
  ])
}
function assertCalendar(user: string, book: Book, cal: NativeCalendar, state: Snapshot) {
  const key = accountKey(user, book)
  const b = cal.binding()
  if (
    book.readOnly ||
    (b.type !== 'caldav' && b.type !== 'local') ||
    b.type !== (state.calendarType ?? 'caldav') ||
    key !== b.key ||
    key !== state.key ||
    b.id <= 0 ||
    state.calendarId !== b.id
  )
    throw Error('独立 iCloud 日历身份不匹配，已停止')
}
export function newSnapshot(user: string, book: Book, cal: NativeCalendar): Snapshot {
  const binding = cal.binding()
  const s: Snapshot = {
    key: accountKey(user, book),
    calendarId: binding.id,
    calendarType: binding.type === 'local' ? 'local' : 'caldav',
    links: [],
    pending: []
  }
  assertCalendar(user, book, cal, s)
  return s
}

export class CalendarSync {
  private dav: Dav
  private observed = ''
  constructor(
    private user: string,
    private book: Book,
    wire: Transport,
    private cal: NativeCalendar,
    private store: StateStore
  ) {
    this.dav = new Dav(wire)
  }
  // Create directly in the selected iCloud collection, then pull through the normal sync path.
  async create(state: Snapshot, title: string, when: string, minutes: number, uuid: string): Promise<void> {
    assertCalendar(this.user, this.book, this.cal, state)
    const m = /^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d)$/.exec(when)
    if (
      !m ||
      !title.trim() ||
      !Number.isInteger(minutes) ||
      minutes <= 0 ||
      minutes > 1440 ||
      !/^[a-zA-Z0-9-]+$/.test(uuid)
    )
      throw Error('请填写标题、当地时间 YYYY-MM-DD HH:mm 和 1–1440 分钟的时长')
    const date = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5])
    if (
      [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes()].some(
        (n, i) => n !== +m[i + 1]
      )
    )
      throw Error('该日期或时间不存在')
    const start = date.getTime()
    const data = eventData('', {
      uid: uuid,
      id: 0,
      title: title.trim(),
      start,
      end: start + minutes * 60000,
      allDay: false,
      place: '',
      notes: '',
      repeat: '',
      reminder: [],
      protectedFields: false
    })
    await this.dav.write(this.book, this.book.url + uuid + '.ics', '*', data)
  }
  // A missing local row is only a candidate. Never infer an iCloud DELETE from a scan.
  async confirmDeletion(state: Snapshot, url: string): Promise<void> {
    assertCalendar(this.user, this.book, this.cal, state)
    const row = state.pending.find((p) => p.url === url)
    const link = state.links.find((p) => p.url === url)
    if (
      !row ||
      !link ||
      link.etag !== row.etag ||
      link.id !== row.id ||
      !link.etag ||
      (await this.cal.list()).some((e) => e.id === row.id || e.uid === row.uid)
    )
      throw Error('删除条件已变化，请重新同步')
    const [item] = await this.dav.fetch(this.book, [url])
    const remote = parseEvent(item.body)
    if (remote.protectedFields || remote.uid !== link.uid || item.etag !== link.etag)
      throw Error('日程已变更或受保护，未删除')
    await this.dav.write(this.book, url, item.etag, '')
    state.links = state.links.filter((p) => p.url !== url)
    state.pending = state.pending.filter((p) => p.url !== url)
    this.store.save(state)
  }
  // Only compare local rows. Repeated unsupported rows must not trigger a DAV loop.
  private localVersion(rows: Appointment[]): string {
    return JSON.stringify(rows.slice().sort((a, b) => a.id - b.id).map((e) => [e.id, e.uid, fingerprint(e)]))
  }
  async localChanged(state: Snapshot): Promise<boolean> {
    assertCalendar(this.user, this.book, this.cal, state)
    return this.localVersion(await this.cal.list()) !== this.observed
  }
  async run(state: Snapshot, enabled: () => boolean = () => true): Promise<CalendarReport> {
    const checkEnabled = () => {
      if (!enabled()) throw Error('日历同步已暂停')
    }
    checkEnabled()
    assertCalendar(this.user, this.book, this.cal, state)
    const locals = await this.cal.list()
    const counts: CalendarReport = {
      pulled: 0, pushed: 0, skipped: 0, conflicts: 0, missing: 0,
      localRows: locals.length, unlinkedRows: 0, remoteUnsupported: 0, editUnsupported: 0,
      identifiedRows: 0, protectedRows: 0, invalidRows: 0
    }
    const byId = new Map(locals.map((e) => [e.id, e]))
    const byUrl = new Map(state.links.map((l) => [l.url, l]))
    const used = new Set(state.links.map((l) => l.id))
    if (
      byId.size !== locals.length ||
      locals.some((e) => e.id <= 0) ||
      used.size !== state.links.length ||
      byUrl.size !== state.links.length
    )
      throw Error('重复日程映射，未执行同步')
    checkEnabled()
    const index = await this.dav.index(this.book)
    const need: string[] = []
    for (const [url, tag] of index) {
      const link = byUrl.get(url)
      const local = link && byId.get(link.id)
      if (!link || link.etag !== tag || (local && fingerprint(local) !== link.base)) need.push(url)
    }
    checkEnabled()
    const changes = await this.dav.fetch(this.book, need)
    // A DAV round trip may take seconds. Stop if the user changed any row while it ran.
    checkEnabled()
    const check = await this.cal.list()
    assertCalendar(this.user, this.book, this.cal, state)
    if (
      check.length !== locals.length ||
      check.some((e) => {
        const before = byId.get(e.id)
        return !before || before.uid !== e.uid || fingerprint(before) !== fingerprint(e)
      })
    )
      throw Error('同步期间系统日历有变化，请重试')
    state.pending = []
    const remove = (l: Link) => {
      state.links = state.links.filter((x) => x !== l)
      this.store.save(state)
    }
    for (const link of [...state.links]) {
      const local = byId.get(link.id)
      if (local?.uid && local.uid !== link.uid) {
        counts.conflicts++
        continue
      }
      if (!index.has(link.url)) {
        if (!link.etag) {
          // An interrupted creation keeps its original URL so a retry cannot create a second event.
          checkEnabled()
          if (!local || local.uid || !(await this.dav.gone(this.book, link.url))) {
            counts.conflicts++
            continue
          }
          const retry = eventData('', { ...local, uid: link.uid })
          checkEnabled()
          link.etag = await this.dav.write(this.book, link.url, '*', retry)
          link.base = fingerprint(local)
          this.store.save(state)
          counts.pushed++
          continue
        }
        checkEnabled()
        if ((local && fingerprint(local) !== link.base) || !(await this.dav.gone(this.book, link.url))) {
          counts.conflicts++
          continue
        }
        if (local) {
          assertCalendar(this.user, this.book, this.cal, state)
          checkEnabled()
          const latest = (await this.cal.list()).find((e) => e.id === local.id)
          if (!latest || fingerprint(latest) !== link.base || latest.uid !== local.uid) {
            counts.conflicts++
            continue
          }
          checkEnabled()
          await this.cal.remove(local.id)
          byId.delete(local.id)
          counts.pulled++
        }
        remove(link)
        continue
      }
      if (!local) {
        if (index.get(link.url) === link.etag && !locals.some((e) => e.uid === link.uid))
          state.pending.push(link)
        else counts.conflicts++
      }
    }
    const seen = new Set(state.links.map((l) => l.uid))
    const unlinked = new Map<string, Appointment[]>()
    const unlinkedExact = new Map<string, Appointment[]>()
    for (const e of locals) {
      if (used.has(e.id)) continue
      if (e.uid) unlinked.set(e.uid, [...(unlinked.get(e.uid) || []), e])
      unlinkedExact.set(fingerprint(e), [...(unlinkedExact.get(fingerprint(e)) || []), e])
    }
    for (const item of changes) {
      const link = byUrl.get(item.url)
      const local = link && byId.get(link.id)
      if (link && (!local || (local.uid && local.uid !== link.uid))) continue
      let event: Appointment
      try {
        event = parseEvent(item.body)
      } catch {
        counts.remoteUnsupported++
        continue
      }
      if (link && local) {
        if (event.uid !== link.uid) {
          counts.conflicts++
          continue
        }
        const changed = fingerprint(local) !== link.base
        if (changed && fingerprint(local) === fingerprint(event)) {
          link.etag = item.etag
          link.base = fingerprint(local)
        } else if (changed) {
          if (item.etag !== link.etag) {
            counts.conflicts++
            continue
          }
          let data: string
          try {
            data = eventData(item.body, { ...local, uid: link.uid })
          } catch {
            counts.editUnsupported++
            continue
          }
          assertCalendar(this.user, this.book, this.cal, state)
          checkEnabled()
          link.etag = await this.dav.write(this.book, item.url, link.etag, data)
          link.base = fingerprint(local)
          counts.pushed++
        } else if (fingerprint(event) === link.base) {
          link.etag = item.etag
        } else {
          assertCalendar(this.user, this.book, this.cal, state)
          event.id = link.id
          checkEnabled()
          await this.cal.update(event)
          byId.set(event.id, event)
          link.base = fingerprint(event)
          link.etag = item.etag
          counts.pulled++
        }
      } else {
        if (seen.has(event.uid)) {
          counts.conflicts++
          continue
        }
        const matches = unlinked.get(event.uid) || []
        const exactMatches = unlinkedExact.get(fingerprint(event)) || []
        if (matches.length > 1 || (matches.length && fingerprint(matches[0]) !== fingerprint(event)) ||
          (!matches.length && exactMatches.length > 1)) {
          counts.conflicts++
          continue
        }
        const existing = matches[0] || exactMatches[0]
        if (existing && used.has(existing.id)) {
          counts.conflicts++
          continue
        }
        assertCalendar(this.user, this.book, this.cal, state)
        checkEnabled()
        const id = existing?.id || (await this.cal.insert(event))
        if (id <= 0 || used.has(id)) throw Error('系统未确认新日程')
        if (!existing) byId.set(id, { ...event, id })
        seen.add(event.uid)
        used.add(id)
        state.links.push({ url: item.url, etag: item.etag, uid: event.uid, id, base: fingerprint(event) })
        counts.pulled++
      }
    }
    this.store.save(state)
    for (const local of locals) {
      if (used.has(local.id)) continue
      counts.unlinkedRows++
      if (local.repeat || local.protectedFields) {
        counts.protectedRows++
        continue
      }
      if (local.uid) {
        counts.identifiedRows++
        continue
      }
      assertCalendar(this.user, this.book, this.cal, state)
      // Stable name and UID survive a successful PUT followed by an interrupted save.
      const uid = 'hd-' + state.calendarId + '-' + local.id + '-' + this.store.uuid()
      const url = this.book.url + uid + '.ics'
      let data: string
      try {
        data = eventData('', { ...local, uid })
      } catch {
        counts.invalidRows++
        continue
      }
      const row: Link = { url, uid, id: local.id, base: fingerprint(local), etag: '' }
      state.links.push(row)
      this.store.save(state)
      checkEnabled()
      row.etag = await this.dav.write(this.book, url, '*', data)
      this.store.save(state)
      counts.pushed++
    }
    counts.skipped = counts.remoteUnsupported + counts.editUnsupported + counts.identifiedRows +
      counts.protectedRows + counts.invalidRows
    counts.missing = state.pending.length
    this.store.save(state)
    this.observed = this.localVersion([...byId.values()])
    return counts
  }
}

export class Contacts {
  private cache = new Map<string, Item>()
  private dav: Dav
  constructor(
    private book: Book,
    wire: Transport
  ) {
    if (!book.contacts) throw Error('请选择独立的 iCloud 通讯录')
    this.dav = new Dav(wire)
  }
  items(): Item[] {
    return Array.from(this.cache.values())
  }
  restore(items: Item[]): AddressBook {
    const next = new Map<string, Item>()
    for (const item of items) {
      if (!item.url.startsWith(this.book.url) || next.has(item.url)) throw Error('通讯录缓存归属不匹配')
      next.set(item.url, item)
    }
    const people: Person[] = []
    let skipped = 0
    for (const item of items) {
      try {
        people.push(parsePerson(item))
      } catch {
        skipped++
      }
    }
    this.cache = next
    return { people: people.sort((a, b) => a.name.localeCompare(b.name)), skipped }
  }
  async refresh(): Promise<AddressBook> {
    const index = await this.dav.index(this.book)
    const need = [...index.keys()].filter((u) => index.get(u) !== this.cache.get(u)?.etag)
    const next = new Map<string, Item>()
    const fresh = await this.dav.fetch(this.book, need)
    for (const i of fresh) next.set(i.url, i)
    return this.restore([...index.keys()].map((url) => next.get(url) || this.cache.get(url)!))
  }
  async save(person: Person, uuid: string): Promise<string> {
    const old = this.cache.get(person.url)
    if ((person.url && !old) || !/^[a-zA-Z0-9-]+$/.test(uuid)) throw Error('请刷新当前通讯录')
    const url = old?.url || this.book.url + uuid + '.vcf'
    const body = personData(old, person, uuid)
    let tag = ''
    try {
      tag = await this.dav.write(this.book, url, old?.etag || '*', body)
    } catch (failure) {
      if (old || this.book.readOnly) throw failure
      // Do not issue another PUT or accept an unrelated card at the same URL.
      const observed = await this.dav.fetch(this.book, [url]).catch(() => [])
      if (!observed.length || !confirmsCreation(observed[0].body, body)) throw failure
      tag = observed[0].etag
    }
    this.cache.delete(url)
    return tag
  }
  async remove(url: string, etag: string): Promise<void> {
    const old = this.cache.get(url)
    if (!old || old.etag !== etag) throw Error('联系人已变化，请刷新')
    await this.dav.write(this.book, url, old.etag, '')
    this.cache.delete(url)
  }
}
