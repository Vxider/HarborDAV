import type { Appointment, Person, Item } from './model'

const unescape = (s: string) => s.replace(/\\([nN,;\\])/g, (_, v) => (/[nN]/.test(v) ? '\n' : v))
const escape = (s: string) => s.replace(/([\\,;])/g, '\\$1').replace(/\r\n?|\n/g, '\\n')
const name = (s: string) => s.split(/[;:]/, 1)[0].split('.').pop()!.toUpperCase()
const value = (s: string) => s.slice(s.indexOf(':') + 1)
const find = (lines: string[], key: string) => lines.find((l) => name(l) === key) || ''
const read = (lines: string[], key: string) => unescape(value(find(lines, key)))
function lines(body: string) {
  return body
    .replace(/\r\n?/g, '\n')
    .replace(/\n[ \t]/g, '')
    .trim()
    .split('\n')
}
function serialize(rows: string[]): string {
  return (
    rows
      .map((line) => {
        let out = '',
          bytes = 0
        for (const ch of line) {
          const code = ch.codePointAt(0)!
          const size = code < 128 ? 1 : code < 2048 ? 2 : code < 65536 ? 3 : 4
          if (bytes + size > 75) {
            out += '\r\n '
            bytes = 1
          }
          out += ch
          bytes += size
        }
        return out
      })
      .join('\r\n') + '\r\n'
  )
}
function put(rows: string[], key: string, val: string, header = key) {
  const at = rows.findIndex((l) => name(l) === key)
  if (at < 0) rows.push(header + ':' + val)
  else rows[at] = header + ':' + val
}

export function parsePerson(item: Item): Person {
  const rows = lines(item.body)
  if (
    rows[0].toUpperCase() !== 'BEGIN:VCARD' ||
    rows[rows.length - 1].toUpperCase() !== 'END:VCARD' ||
    rows.filter((l) => /^BEGIN:VCARD$/i.test(l)).length !== 1 ||
    /group/i.test(read(rows, 'KIND') + read(rows, 'X-ADDRESSBOOKSERVER-KIND')) ||
    !['3.0', '4.0'].includes(read(rows, 'VERSION')) ||
    /ENCODING=QUOTED-PRINTABLE/i.test(item.body)
  )
    throw Error('暂不支持此名片')
  return {
    url: item.url,
    name: read(rows, 'FN'),
    phone: read(rows, 'TEL').replace(/^tel:/i, ''),
    email: read(rows, 'EMAIL')
  }
}

export function personData(old: Item | undefined, person: Person, uuid: string): string {
  if (!person.name.trim() || /[\r\n]/.test(person.name + person.email + person.phone))
    throw Error('请填写有效的姓名和联系方式')
  const prev = old ? parsePerson(old) : undefined
  const rows = old ? lines(old.body).slice(0, -1) : ['BEGIN:VCARD', 'VERSION:3.0', 'UID:' + uuid]
  if (person.name !== prev?.name) {
    put(rows, 'FN', escape(person.name))
    // A single display name is insufficient to replace an existing structured name.
    const current = find(rows, 'N')
    if (!current || (prev && value(current) === ';' + escape(prev.name) + ';;;'))
      put(rows, 'N', ';' + escape(person.name) + ';;;')
  }
  const update = (key: string, s: string, def: string) => {
    const line = find(rows, key)
    if (!s) {
      if (line) {
        rows.splice(rows.indexOf(line), 1)
        const group = /^([^.;:]+)\./.exec(line)
        if (group) {
          const label = rows.findIndex((l) => l.startsWith(group[1] + '.') && name(l) === 'X-ABLABEL')
          if (label >= 0) rows.splice(label, 1)
        }
      }
      return
    }
    const uri = key === 'TEL' && (/^tel:/i.test(value(line)) || /;VALUE=uri/i.test(line))
    put(rows, key, (uri ? 'tel:' : '') + escape(s), line ? line.slice(0, line.indexOf(':')) : def)
  }
  if (person.phone !== prev?.phone) update('TEL', person.phone, 'TEL;TYPE=CELL')
  if (person.email !== prev?.email) update('EMAIL', person.email, 'EMAIL;TYPE=INTERNET')
  put(rows, 'REV', stamp(Date.now()))
  return serialize([...rows, 'END:VCARD'])
}

function stamp(ms: number, day = false): string {
  const iso = new Date(ms).toISOString().replace(/[-:]/g, '')
  return day ? iso.slice(0, 8) : iso.slice(0, 15) + 'Z'
}
function time(line: string): number {
  const raw = value(line)
  const m = /^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)(Z)?)?$/.exec(raw)
  if (!m) throw Error('日期格式不支持')
  const [y, mo, d, h, mi, s] = m.slice(1, 7).map((x) => Number(x || 0))
  const utc = Date.UTC(y, mo - 1, d, h, mi, s)
  if (stamp(utc, !m[4]).replace(/Z$/, '') !== raw.replace(/Z$/, '')) throw Error('无效日期')
  if (!m[4] || m[7]) return utc
  const zone = /;TZID="?([^";:]+)/i.exec(line)?.[1]
  if (!zone) return new Date(y, mo - 1, d, h, mi, s).getTime()
  if (zone === 'Asia/Shanghai' && y >= 1992) return utc - 8 * 3600000
  const fmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  })
  let instant = utc
  for (let i = 0; i < 4; i++) {
    const p = fmt.formatToParts(instant)
    const n = (kind: string) => Number(p.find((t) => t.type === kind)?.value)
    const diff = utc - Date.UTC(n('year'), n('month') - 1, n('day'), n('hour') % 24, n('minute'), n('second'))
    if (!diff) return instant
    instant += diff
  }
  throw Error('无法转换时区')
}

function eventParts(body: string) {
  const all = lines(body)
  const at = all.findIndex((s) => /^BEGIN:VEVENT$/i.test(s))
  const end = all.findIndex((s) => /^END:VEVENT$/i.test(s))
  if (
    at < 1 ||
    end <= at ||
    all.filter((l) => /^BEGIN:VEVENT$/i.test(l)).length !== 1 ||
    !/^BEGIN:VCALENDAR$/i.test(all[0]) ||
    !/^END:VCALENDAR$/i.test(all[all.length - 1])
  )
    throw Error('无法安全处理日程系列')
  const rows: string[] = [],
    alarms: string[] = []
  let alarm = false
  for (const line of all.slice(at + 1, end)) {
    if (/^BEGIN:VALARM$/i.test(line)) alarm = true
    ;(alarm ? alarms : rows).push(line)
    if (/^END:VALARM$/i.test(line)) alarm = false
  }
  return { head: all.slice(0, at + 1), rows, alarms, tail: all.slice(end) }
}
export function parseEvent(body: string): Appointment {
  const { rows, alarms } = eventParts(body)
  const uid = read(rows, 'UID')
  const dt = find(rows, 'DTSTART')
  const allDay = value(dt).length === 8
  const start = time(dt)
  const end = find(rows, 'DTEND') ? time(find(rows, 'DTEND')) : allDay ? start + 86400000 : start
  const repeat = read(rows, 'RRULE')
  if (
    !uid ||
    end <= start ||
    rows.some((l) => ['EXDATE', 'RDATE', 'RECURRENCE-ID', 'DURATION'].includes(name(l))) ||
    (repeat && !/^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;INTERVAL=[1-9]\d*)?(;COUNT=[1-9]\d*)?$/.test(repeat))
  )
    throw Error('暂不支持该日程规则')
  const reminder: number[] = []
  for (const l of alarms.filter((l) => name(l) === 'TRIGGER')) {
    const m = /^-?P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(value(l))
    if (m && (value(l).startsWith('-') || value(l) === 'PT0M'))
      reminder.push(1440 * +(m[1] || 0) + 60 * +(m[2] || 0) + +(m[3] || 0))
  }
  return {
    id: 0,
    uid,
    title: read(rows, 'SUMMARY'),
    start,
    end,
    allDay,
    place: read(rows, 'LOCATION'),
    notes: read(rows, 'DESCRIPTION'),
    repeat,
    reminder,
    protectedFields: !!(find(rows, 'ATTENDEE') || find(rows, 'ORGANIZER') || repeat)
  }
}
export function eventData(old: string, event: Appointment): string {
  if (
    !event.uid ||
    /[\r\n]/.test(event.uid) ||
    event.end <= event.start ||
    event.protectedFields ||
    event.repeat ||
    (event.allDay && (event.start % 86400000 || event.end % 86400000))
  )
    throw Error('无法无损回写该日程')
  const prev = old ? parseEvent(old) : undefined
  if (prev && (prev.uid !== event.uid || prev.protectedFields)) throw Error('受保护的日程')
  const parts = old
    ? eventParts(old)
    : {
        head: ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HarborDAV//HarmonyOS//ZH', 'BEGIN:VEVENT'],
        rows: ['UID:' + escape(event.uid)],
        alarms: [] as string[],
        tail: ['END:VEVENT', 'END:VCALENDAR']
      }
  const { rows } = parts
  put(rows, 'DTSTAMP', stamp(Date.now()))
  put(rows, 'LAST-MODIFIED', stamp(Date.now()))
  if (prev?.title !== event.title) put(rows, 'SUMMARY', escape(event.title))
  if (prev?.place !== event.place) put(rows, 'LOCATION', escape(event.place))
  if (prev?.notes !== event.notes) put(rows, 'DESCRIPTION', escape(event.notes))
  if (!prev || prev.start !== event.start || prev.end !== event.end || prev.allDay !== event.allDay) {
    for (const k of ['DTSTART', 'DTEND'])
      put(
        rows,
        k,
        stamp(k === 'DTSTART' ? event.start : event.end, event.allDay),
        k + (event.allDay ? ';VALUE=DATE' : '')
      )
  }
  if (JSON.stringify(prev?.reminder || []) !== JSON.stringify(event.reminder)) {
    if (
      parts.alarms.some((l) => /^ACTION:(?!DISPLAY)/i.test(l)) ||
      parts.alarms.filter((l) => name(l) === 'TRIGGER').length !== (prev?.reminder.length || 0)
    )
      throw Error('复杂提醒暂不回写')
    parts.alarms = event.reminder.flatMap((n) => [
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'DESCRIPTION:Reminder',
      'TRIGGER:-PT' + n + 'M',
      'END:VALARM'
    ])
  }
  return serialize([...parts.head, ...rows, ...parts.alarms, ...parts.tail])
}
