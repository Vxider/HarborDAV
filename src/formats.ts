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

// In vCard 4 a quoted parameter (e.g. a custom label) may contain a colon.
function separator(line: string): number {
  let quoted = false
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '"') quoted = !quoted
    if (line[i] === ':' && !quoted) return i
  }
  throw Error('名片属性缺少分隔符')
}
function header(line: string) {
  return line.slice(0, separator(line))
}
function cardValue(line: string) {
  return line.slice(separator(line) + 1)
}
function group(line: string) {
  return /^([^. ;:]+)\./.exec(line)?.[1].toLowerCase()
}
function parts(raw: string) {
  const fields = ['']
  for (let i = 0; i < raw.length; i++) {
    if (raw[i] === ';') fields.push('')
    else if (raw[i] === '\\' && i + 1 < raw.length) fields[fields.length - 1] += raw[i] + raw[++i]
    else fields[fields.length - 1] += raw[i]
  }
  return fields
}
function contactValue(line: string) {
  const raw = cardValue(line)
  if (name(line) === 'TEL' && /^tel:/i.test(raw)) return raw.slice(4)
  return unescape(raw)
}

function inlinePhoto(line: string): string {
  if (!line) return ''
  const body = cardValue(line).replace(/\s/g, '')
  const raw = body.replace(/^data:image\/(?:jpeg|jpg|png|gif|webp);base64,/i, '')
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(raw) || raw.length > 8 * 1024 * 1024) return ''
  const type = raw.startsWith('/9j/')
    ? 'jpeg'
    : raw.startsWith('iVBOR')
      ? 'png'
      : raw.startsWith('R0lGOD')
        ? 'gif'
        : raw.startsWith('UklGR')
          ? 'webp'
          : ''
  return type ? 'data:image/' + type + ';base64,' + raw : ''
}
export function parsePerson(item: Item): Person {
  const rows = lines(item.body)
  if (
    rows[0].toUpperCase() !== 'BEGIN:VCARD' ||
    rows[rows.length - 1].toUpperCase() !== 'END:VCARD' ||
    rows.filter((l) => /^(BEGIN|END):/i.test(l)).length !== 2 ||
    /group/i.test(read(rows, 'KIND') + read(rows, 'X-ADDRESSBOOKSERVER-KIND')) ||
    !['3.0', '4.0'].includes(read(rows, 'VERSION')) ||
    /ENCODING=QUOTED-PRINTABLE/i.test(item.body)
  )
    throw Error('暂不支持此名片')
  const labels = new Map<string, string>()
  for (const row of rows) {
    const prefix = group(row)
    if (prefix && name(row) === 'X-ABLABEL') labels.set(prefix, contactValue(row))
  }
  const label = (line: string) => {
    const tag = labels.get(group(line) || '') || /;TYPE="?([^";,]+)/i.exec(header(line))?.[1] || ''
    const plain = tag.replace(/^_\$!<(.+)>!\$_$/, '$1')
    const known = new Map([
      ['cell', '手机'],
      ['mobile', '手机'],
      ['work', '工作'],
      ['home', '住宅'],
      ['internet', '邮箱'],
      ['sms', '短信'],
      ['iphone', 'iPhone'],
      ['pager', '寻呼机'],
      ['fax', '传真'],
      ['voice', '电话']
    ])
    return known.get(plain.toLowerCase()) || plain
  }
  const tel = rows.filter((l) => name(l) === 'TEL')
  const mail = rows.filter((l) => name(l) === 'EMAIL')
  const field = (key: string) => {
    const l = find(rows, key)
    return l ? cardValue(l) : ''
  }
  const structured = parts(field('N'))
  return {
    url: item.url,
    etag: item.etag,
    name: unescape(field('FN')),
    family: unescape(structured[0]),
    given: unescape(structured[1] || ''),
    company: unescape(parts(field('ORG'))[0]),
    job: unescape(field('TITLE')),
    nickname: unescape(field('NICKNAME')),
    note: unescape(field('NOTE')),
    birthday: field('BDAY')
      .replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3')
      .replace(/^--(\d\d)(\d\d)$/, '--$1-$2'),
    photo: inlinePhoto(find(rows, 'PHOTO')),
    addresses: rows.filter((l) => name(l) === 'ADR').map((l) => parts(cardValue(l)).map(unescape)),
    addressLabels: rows.filter((l) => name(l) === 'ADR').map(label),
    websites: rows.filter((l) => name(l) === 'URL').map(contactValue),
    phones: tel.map(contactValue),
    emails: mail.map(contactValue),
    phoneLabels: tel.map(label),
    emailLabels: mail.map(label)
  }
}

// A lost PUT acknowledgement is recoverable only if the server has this exact draft.
export function confirmsCreation(actual: string, expected: string): boolean {
  const stable = (body: string) =>
    lines(body)
      .filter((line) => name(line) !== 'REV')
      .join('\n')
  return stable(actual) === stable(expected)
}

export function matchesPerson(person: Person, query: string): boolean {
  const key = query.trim().toLowerCase()
  if (!key) return true
  const fields = [
    person.name,
    person.family + person.given,
    person.given + ' ' + person.family,
    person.company,
    person.nickname,
    person.job,
    ...person.addresses.flat(),
    ...person.emails,
    ...person.phones
  ]
  if (fields.some((x) => x.toLowerCase().includes(key))) return true
  const digits = key.replace(/\D/g, '')
  return (
    !!digits && /^[+\d\s().-]+$/.test(key) && person.phones.some((p) => p.replace(/\D/g, '').includes(digits))
  )
}

export function personData(old: Item | undefined, person: Person, uuid: string): string {
  const fields = [
    person.name,
    person.family,
    person.given,
    person.company,
    ...person.phones,
    ...person.emails,
    person.job,
    person.birthday,
    person.nickname,
    ...person.websites,
    ...person.addresses.flat(),
    ...person.phoneLabels,
    ...person.emailLabels,
    ...person.addressLabels
  ]
  if (
    /[\0]/.test(person.note) ||
    !person.name.trim() ||
    fields.some((s) => /[\r\n\0]/.test(s)) ||
    !/^[a-zA-Z0-9-]+$/.test(uuid)
  )
    throw Error('请填写有效的姓名和联系方式')
  const prev = old ? parsePerson(old) : undefined
  if (prev && (person.etag !== prev.etag || person.url !== prev.url))
    throw Error('云端名片已更新，请重新打开联系人')
  const rows = old ? lines(old.body).slice(0, -1) : ['BEGIN:VCARD', 'VERSION:3.0', 'UID:' + uuid]
  const replace = (key: string, s: string) => {
    const l = find(rows, key)
    put(rows, key, s, l ? header(l) : key)
  }
  if (prev?.name !== person.name) replace('FN', escape(person.name))
  const current = find(rows, 'N')
  const automatic =
    prev &&
    current &&
    cardValue(current) === ';' + escape(prev.name) + ';;;' &&
    !person.family &&
    person.given === prev.given
  if (!current || person.family !== prev?.family || person.given !== prev?.given || automatic) {
    const values = current ? parts(cardValue(current)) : ['', '', '', '', '']
    while (values.length < 5) values.push('')
    if (!current || person.family !== prev?.family) values[0] = escape(person.family)
    if (!current || person.given !== prev?.given || automatic)
      values[1] = escape(
        automatic || (!person.family && !person.given && !current) ? person.name : person.given
      )
    replace('N', values.join(';'))
  }
  if (person.company !== (prev?.company || '')) {
    const org = find(rows, 'ORG')
    const values = org ? parts(cardValue(org)) : []
    values[0] = escape(person.company)
    replace('ORG', values.join(';'))
  }
  // Empty slots remove just that occurrence. Never slide another value into its label.
  const removed = new Set<string>()
  const drop = (line: string) => {
    const prefix = group(line)
    if (prefix) removed.add(prefix)
    rows.splice(rows.indexOf(line), 1)
  }
  for (const [key, next, before] of [
    ['NOTE', person.note, prev?.note],
    ['TITLE', person.job, prev?.job],
    ['BDAY', person.birthday, prev?.birthday],
    ['NICKNAME', person.nickname, prev?.nickname]
  ] as const) {
    if (next === (before || '')) continue
    const l = find(rows, key)
    if (!next) {
      if (l) drop(l)
      continue
    }
    if (key === 'BDAY') {
      if (!/^(?:\d{4}-|--)\d\d-\d\d$/.test(next)) throw Error('不支持的生日格式')
      replace(
        key,
        read(rows, 'VERSION') === '4.0'
          ? next.replace(/^(\d{4}|-)-(\d\d)-(\d\d)$/, '$1$2$3').replace(/^-(\d{4})$/, '--$1')
          : next
      )
    } else replace(key, escape(next))
  }
  const modifyRows = (key: string, values: string[], previous: string[]) => {
    const original = rows.filter((l) => name(l) === key)
    original.forEach((line, i) => {
      if (i >= values.length || (key === 'ADR' && !values[i])) drop(line)
      else if (values[i] !== previous[i]) rows[rows.indexOf(line)] = header(line) + ':' + values[i]
    })
    for (let i = original.length; i < values.length; i++) {
      rows.push(key + ':' + values[i])
    }
  }
  const addr = (a: string[]) => a.map(escape).join(';')
  modifyRows('ADR', person.addresses.map(addr), prev?.addresses.map(addr) || [])
  modifyRows('URL', person.websites, prev?.websites || [])

  const update = (key: string, values: string[], def: string) => {
    let index = 0
    for (let i = 0; i < rows.length; i++) {
      const line = rows[i]
      if (name(line) !== key) continue
      const next = values[index++]
      if (next === undefined) throw Error('名片字段不完整，请刷新后重试')
      if (next === contactValue(line)) continue
      if (!next) {
        const prefix = group(line)
        if (prefix) removed.add(prefix)
        rows.splice(i--, 1)
        continue
      }
      const uri = key === 'TEL' && (/^tel:/i.test(cardValue(line)) || /;VALUE=uri/i.test(header(line)))
      rows[i] = header(line) + ':' + (uri ? 'tel:' + next.replace(/^tel:/i, '') : escape(next))
    }
    for (const s of values.slice(index)) if (s) rows.push(def + ':' + escape(s))
  }
  update('TEL', person.phones, 'TEL;TYPE=CELL')
  update('EMAIL', person.emails, 'EMAIL;TYPE=INTERNET')
  for (const prefix of removed) {
    if (rows.some((l) => group(l) === prefix && name(l) !== 'X-ABLABEL')) continue
    for (let i = rows.length - 1; i >= 0; i--)
      if (group(rows[i]) === prefix && name(rows[i]) === 'X-ABLABEL') rows.splice(i, 1)
  }
  let suffix = 0
  function applyLabels(key: string, labels: string[], before: string[], values: string[]) {
    const entries = rows.filter((l) => name(l) === key)
    let k = 0
    for (let i = 0; i < values.length; i++) {
      if (!values[i]) continue
      const line = entries[k++]
      if (!line || !labels[i] || labels[i] === before[i]) continue
      let prefix = group(line)
      if (!prefix) {
        do {
          prefix = 'item' + ++suffix
        } while (rows.some((row) => group(row) === prefix))
        rows[rows.indexOf(line)] = prefix + '.' + line
      }
      const idx = rows.findIndex((l) => group(l) === prefix && name(l) === 'X-ABLABEL')
      const text = prefix + '.X-ABLabel:' + escape(labels[i])
      if (idx === -1) rows.push(text)
      else rows[idx] = text
    }
  }
  applyLabels('TEL', person.phoneLabels, prev?.phoneLabels || [], person.phones)
  applyLabels('EMAIL', person.emailLabels, prev?.emailLabels || [], person.emails)
  applyLabels('ADR', person.addressLabels, prev?.addressLabels || [], person.addresses.map(addr))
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
