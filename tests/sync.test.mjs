import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  accountKey,
  Dav,
  CalendarSync,
  newSnapshot,
  Contacts,
  parseEvent,
  eventData,
  personData,
  parsePerson,
  matchesPerson
} from '../entry/src/main/ets/core/index.js'

const user = 'private@example.com'
const book = {
  url: 'https://p42-caldav.icloud.com/44/calendars/test/',
  title: '测试',
  contacts: false,
  readOnly: false
}
const cards = {
  url: 'https://contacts.icloud.com.cn/44/addressbooks/default/',
  title: '联系人',
  contacts: true,
  readOnly: false
}
const event =
  'BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nUID:abc\nDTSTART;TZID=Asia/Shanghai:20261223T100000\nDTEND;TZID=Asia/Shanghai:20261223T110000\nSUMMARY:早餐\nX-APPLE-TRAVEL-ADVISORY-BEHAVIOR:AUTOMATIC\nEND:VEVENT\nEND:VCALENDAR'
const card =
  'BEGIN:VCARD\nVERSION:3.0\nUID:p\nFN:张三\nN:张;三;;;\nitem1.TEL;TYPE=HOME:123\nitem1.X-ABLabel:家\nTEL:456\nPHOTO;ENCODING=b:YWJj\n XQ==\nEND:VCARD'
const row = (url, fields) =>
  '<D:response><D:href>' +
  url +
  '</D:href><D:propstat><D:prop>' +
  fields +
  '</D:prop><D:status>HTTP/1.1 200 OK</D:status></D:propstat></D:response>'
const multi = (rows) => ({
  status: 207,
  text:
    '<D:multistatus xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav" xmlns:A="urn:ietf:params:xml:ns:carddav">' +
    rows.join('') +
    '</D:multistatus>'
})
class Server {
  constructor(b = book) {
    this.book = b
    this.requests = []
    this.items = new Map()
    this.version = 0
    this.url = b.url + (b.contacts ? 'abc.vcf' : 'abc.ics')
    this.put(this.url, b.contacts ? card : event)
  }
  put(url, body) {
    const etag = '"' + ++this.version + '"'
    this.items.set(url, { body, etag })
    return etag
  }
  async send(url, method, depth, body, match, mime) {
    this.requests.push({ url, method, depth, body, match, mime })
    const item = this.items.get(url)
    if (method === 'PROPFIND')
      return multi([
        row(url, '<D:resourcetype><D:collection/></D:resourcetype>'),
        ...[...this.items].map(([k, v]) => row(k, '<D:getetag>' + v.etag + '</D:getetag>'))
      ])
    if (method === 'REPORT') {
      const tag = this.book.contacts ? 'A:address-data' : 'C:calendar-data'
      return multi(
        [...this.items]
          .filter(([k]) => body.includes(new URL(k).pathname))
          .map(([k, v]) =>
            row(
              k,
              '<D:getetag>' + v.etag + '</D:getetag><' + tag + '><![CDATA[' + v.body + ']]></' + tag + '>'
            )
          )
      )
    }
    if (method === 'GET') return { status: item ? 200 : 404 }
    if (match !== (item?.etag ?? '*')) return { status: 412 }
    if (method === 'PUT') return { status: 201, etag: this.put(url, body) }
    if (method === 'DELETE') {
      this.items.delete(url)
      return { status: 204 }
    }
    throw Error('unexpected method')
  }
}
function fixture(type = 'caldav') {
  const wire = new Server()
  let next = 0
  const binding = { id: 5, type, key: accountKey(user, book) }
  const cal = {
    rows: new Map(),
    binding: () => binding,
    list: async () => [...cal.rows.values()].map((v) => structuredClone(v)),
    insert: async (e) => {
      const id = ++next
      cal.rows.set(id, { ...e, id })
      return id
    },
    update: async (e) => {
      assert.ok(cal.rows.has(e.id))
      cal.rows.set(e.id, e)
    },
    remove: async (id) => cal.rows.delete(id)
  }
  const state = newSnapshot(user, book, cal)
  const store = {
    uuid: () => 'random',
    save: (s) => {
      store.saved = structuredClone(s)
    }
  }
  const sync = new CalendarSync(user, book, wire, cal, store)
  return { wire, cal, binding, state, store, sync, run: () => sync.run(state) }
}
test('Apple principal and sharded calendar discovery, filters tasks', async () => {
  const answers = [
    multi([row('/', '<D:current-user-principal><D:href>/44/principal/</D:href></D:current-user-principal>')]),
    multi([
      row(
        '/44/principal/',
        '<C:calendar-home-set><D:href>https://p42-caldav.icloud.com/44/calendars/</D:href></C:calendar-home-set>'
      )
    ]),
    multi([
      row(
        '/44/calendars/test/',
        '<D:resourcetype><C:calendar/></D:resourcetype><D:displayname>测试</D:displayname>'
      ),
      row(
        '/44/calendars/tasks/',
        '<D:resourcetype><C:calendar/></D:resourcetype><C:supported-calendar-component-set><C:comp name="VTODO"/></C:supported-calendar-component-set>'
      )
    ])
  ]
  const urls = []
  const books = await new Dav({
    send: async (url) => {
      urls.push(url)
      return answers.shift()
    }
  }).discover(false, false)
  assert.deepEqual(books, [book])
  assert.equal(urls[1], 'https://caldav.icloud.com/44/principal/')
})
test('mainland CardDAV home and read-only flag', async () => {
  const replies = [
    multi([row('/', '<A:addressbook-home-set><D:href>/44/addressbooks/</D:href></A:addressbook-home-set>')]),
    multi([
      row(
        cards.url,
        '<D:resourcetype><A:addressbook/></D:resourcetype><D:current-user-privilege-set><D:privilege><D:read/></D:privilege></D:current-user-privilege-set>'
      )
    ])
  ]
  const [result] = await new Dav({
    send: async (url) => {
      assert.ok(url.startsWith('https://contacts.icloud.com.cn/'))
      return replies.shift()
    }
  }).discover(true, true)
  assert.equal(result.readOnly, true)
})
test('foreign redirects and paths outside the collection fail before any write', async () => {
  let n = 0
  const dav = new Dav({
    send: async () => {
      n++
      return { status: 302, location: 'https://caldav.icloud.com.fake.invalid/' }
    }
  })
  await assert.rejects(dav.discover(false, true))
  for (const u of [
    'https://contacts.icloud.com.cn/elsewhere/a.vcf',
    cards.url + '%2e%2e',
    cards.url + '../other/abc',
    cards.url + '%2fb'
  ])
    await assert.rejects(dav.write(cards, u, '*', 'body'))
  assert.equal(n, 1)
})
test('identity includes Apple ID, calendar path, type and native id', async () => {
  for (const patch of [
    { key: 'local' },
    { type: 'local' },
    { key: accountKey('other@example.net', book) },
    { id: 9 },
    { key: accountKey(user, { ...book, url: book.url + 'other/' }) }
  ]) {
    const f = fixture()
    Object.assign(f.binding, patch)
    await assert.rejects(f.run())
    assert.equal(f.wire.requests.length, 0)
  }
  assert.throws(() => accountKey(user, cards))
})
test('pull, incremental no-op, edit locally, edit remotely and remove remotely', async () => {
  const { run, cal, wire } = fixture()
  assert.equal((await run()).pulled, 1)
  const first = cal.rows.get(1)
  assert.equal(first.start, Date.parse('2026-12-23T02:00Z'))
  assert.equal((await run()).pulled, 0)
  assert.equal(wire.requests.filter((r) => r.method === 'REPORT').length, 1)
  first.title = '修改，测试; 中文'
  assert.equal((await run()).pushed, 1)
  assert.equal(wire.requests.at(-1).match, '"1"')
  const body = wire.items.get(wire.url).body
  assert.equal(parseEvent(body).title, first.title)
  assert.match(body, /X-APPLE-TRAVEL/)
  assert.match(body, /TZID=Asia\/Shanghai/)
  wire.put(wire.url, event.replace('早餐', '下午茶'))
  assert.equal((await run()).pulled, 1)
  assert.equal(cal.rows.get(1).title, '下午茶')
  wire.items.clear()
  assert.equal((await run()).pulled, 1)
  assert.equal(cal.rows.size, 0)
})
test('only new events in the bound calendar are created using If-None-Match', async () => {
  const f = fixture()
  await f.run()
  await f.cal.insert({ ...parseEvent(event), uid: '', title: '新日程' })
  assert.equal((await f.run()).pushed, 1)
  assert.equal(f.wire.requests.at(-1).match, '*')
  assert.equal((await f.run()).pushed, 0)
  assert.equal(f.wire.items.size, 2)
})
test('conflicting cloud edit does not overwrite either endpoint', async () => {
  const f = fixture()
  await f.run()
  f.cal.rows.get(1).title = '本地修改'
  f.wire.put(f.wire.url, event.replace('早餐', '云端修改'))
  assert.equal((await f.run()).conflicts, 1)
  assert.equal(f.cal.rows.get(1).title, '本地修改')
  assert.equal(parseEvent(f.wire.items.get(f.wire.url).body).title, '云端修改')
})
test('empty local scan never automatically deletes the cloud copy', async () => {
  const f = fixture()
  await f.run()
  f.cal.rows.clear()
  assert.equal((await f.run()).missing, 1)
  assert.equal(f.wire.items.size, 1)
  await f.sync.confirmDeletion(f.state, f.wire.url)
  assert.equal(f.wire.items.size, 0)
  assert.equal(f.wire.requests.at(-1).match, '"1"')
})
test('stale delete confirmation refused', async () => {
  const f = fixture()
  await f.run()
  f.cal.rows.clear()
  await f.run()
  f.wire.put(f.wire.url, event)
  await assert.rejects(f.sync.confirmDeletion(f.state, f.wire.url))
  assert.equal(f.wire.items.size, 1)
})
test('partial XML or an absent collection cannot remove any event', async () => {
  const f = fixture()
  await f.run()
  for (const reply of [{ status: 207, text: '<D:multistatus>' }, multi([]), { status: 403 }]) {
    f.wire.send = async () => reply
    await assert.rejects(f.run())
    assert.equal(f.cal.rows.size, 1)
  }
})
test('all-day time, simple repeat and unsafe repeat exceptions', () => {
  const all = event.replace(/DTSTART.*\nDTEND.*/, 'DTSTART;VALUE=DATE:20261223\nDTEND;VALUE=DATE:20261224')
  const e = parseEvent(all)
  assert.ok(e.allDay)
  assert.equal(e.end - e.start, 86400000)
  assert.equal(parseEvent(eventData('', e)).start, e.start)
  const recurring = parseEvent(all.replace('UID:abc', 'UID:abc\nRRULE:FREQ=DAILY;COUNT=4'))
  assert.throws(() => eventData('', recurring))
  assert.throws(() => parseEvent(all.replace('UID:abc', 'UID:abc\nEXDATE:20261224')))
})
test('vCard preserves grouped fields, second number, photo, folding and structured name', () => {
  const item = { url: 'a', body: card, etag: '"1"' }
  const p = parsePerson(item)
  const body = personData(item, { ...p, phones: ['888', '456'], name: '李'.repeat(80) }, 'x')
  for (const part of ['item1.TEL;TYPE=HOME:888', 'TEL:456', 'N:张;三;;;', 'YWJjXQ=='])
    assert.ok(body.includes(part))
  assert.equal(parsePerson({ ...item, body }).name, '李'.repeat(80))
  assert.ok(body.split('\r\n').every((line) => Buffer.byteLength(line) <= 75))
})
test('isolated contact CRUD and stale etag protection', async () => {
  const wire = new Server(cards),
    contacts = new Contacts(cards, wire)
  const [p] = (await contacts.refresh()).people
  wire.put(wire.url, card)
  await assert.rejects(contacts.save({ ...p, phones: ['988', '456'] }, 'key'), /云端/)
  const [fresh] = (await contacts.refresh()).people
  await assert.rejects(contacts.save({ ...p, name: '过期' }, 'key'), /云端/)
  await assert.rejects(contacts.remove(p.url, p.etag), /已变化/)
  await contacts.save({ ...fresh, phones: ['987', '456'] }, 'key')
  const [saved] = (await contacts.refresh()).people
  assert.equal(saved.phones[0], '987')
  await contacts.save({ ...p, url: '', name: '小蓝' }, 'abc2')
  assert.equal((await contacts.refresh()).people.length, 2)
  await contacts.remove(p.url, saved.etag)
  assert.equal((await contacts.refresh()).people.length, 1)
  assert.throws(() => new Contacts(book, wire))
})
test('calendar and contact permissions match the selected build mode', () => {
  const manifest = JSON.parse(readFileSync('entry/src/main/module.json5'))
  const config = readFileSync('entry/src/main/ets/platform/Mode.ets', 'utf8')
  const enabled = (name) => {
    const flag = config.match(new RegExp(name + ': boolean = (true|false)'))
    assert.ok(flag, 'Missing build flag ' + name)
    return flag[1] === 'true'
  }
  const contacts = enabled('CONTACT_SYNC')
  const probe = enabled('CONTACT_PROBE')
  assert.ok(!(contacts && probe))
  const calendar = enabled('FULL_CALENDAR') ? 'WHOLE_CALENDAR' : 'CALENDAR'
  const expected = ['INTERNET', 'READ_' + calendar, 'WRITE_' + calendar]
  if (contacts || probe) expected.push('READ_CONTACTS')
  if (contacts) expected.push('WRITE_CONTACTS')
  assert.deepEqual(
    manifest.module.requestPermissions.map((p) => p.name).sort(),
    expected.map((name) => 'ohos.permission.' + name).sort()
  )
})

test('a local calendar syncs only through its own binding and notices subsequent edits', async () => {
  const source = readFileSync('entry/src/main/ets/platform/Calendar.ets', 'utf8')
  assert.doesNotMatch(source, /\.getCalendar\(|\.deleteCalendar\(/)
  const { run, sync, state, cal, binding, wire } = fixture('local')
  assert.equal(state.calendarType, 'local')
  assert.equal((await run()).pulled, 1)
  assert.equal(await sync.localChanged(state), false)
  cal.rows.get(1).title = '手机修改'
  assert.equal(await sync.localChanged(state), true)
  assert.equal((await run()).pushed, 1)
  assert.equal(await sync.localChanged(state), false)
  binding.type = 'caldav'
  wire.requests.length = 0
  await assert.rejects(run(), /身份不匹配/)
  assert.equal(wire.requests.length, 0)
})

test('turning off a calendar during download stops pending local writes', async () => {
  const { wire, sync, state, cal } = fixture('local')
  let enabled = true
  const send = wire.send.bind(wire)
  wire.send = async (...args) => {
    if (args[1] === 'REPORT') enabled = false
    return send(...args)
  }
  await assert.rejects(
    sync.run(state, () => enabled),
    /已暂停/
  )
  assert.equal(cal.rows.size, 0)
  assert.deepEqual(state.links, [])
})
for (const committed of [true, false])
  test('interrupted PUT resumes without duplicate, accepted=' + committed, async () => {
    const f = fixture()
    await f.run()
    await f.cal.insert({ ...parseEvent(event), uid: '', title: '离线编辑' })
    const send = f.wire.send.bind(f.wire)
    f.wire.send = async (...a) => {
      if (a[1] === 'PUT') {
        if (committed) await send(...a)
        throw Error('timeout')
      }
      return send(...a)
    }
    await assert.rejects(f.run(), /timeout/)
    f.wire.send = send
    const saved = structuredClone(f.store.saved)
    await f.sync.run(saved)
    assert.equal(f.wire.items.size, 2)
    assert.equal(f.cal.rows.size, 2)
    assert.equal(f.wire.requests.filter((r) => r.method === 'PUT').length, 1)
    assert.equal((await f.sync.run(saved)).pushed, 0)
  })
test('creation starts in cloud, only then pulls to the chosen account', async () => {
  const f = fixture()
  await assert.rejects(f.sync.create(f.state, '日期', '2026-02-29 11:00', 30, 'draft'))
  assert.equal(f.wire.requests.length, 0)
  await f.sync.create(f.state, '新日程', '2026-12-23 16:00', 30, 'draft')
  assert.equal(f.wire.requests[0].url, book.url + 'draft.ics')
  assert.equal(f.cal.rows.size, 0)
  await f.run()
  assert.equal(f.cal.rows.size, 2)
  assert.equal([...f.cal.rows.values()].find((e) => e.uid === 'draft').title, '新日程')
})
test('simultaneous phone edit during REPORT aborts before changing calendar', async () => {
  const f = fixture()
  await f.run()
  const send = f.wire.send.bind(f.wire)
  f.wire.put(f.wire.url, event.replace('早餐', 'cloud'))
  f.wire.send = async (...args) => {
    if (args[1] === 'REPORT') f.cal.rows.get(1).title = 'phone'
    return send(...args)
  }
  await assert.rejects(f.run(), /重试/)
  assert.equal(f.cal.rows.get(1).title, 'phone')
})
test('readonly calendar or contact book cannot be written', async () => {
  const f = fixture()
  await assert.rejects(new Dav(f.wire).write({ ...cards, readOnly: true }, cards.url + 'a.vcf', '*', card))
  assert.throws(() => newSnapshot(user, { ...book, readOnly: true }, f.cal))
  assert.equal(f.wire.requests.length, 0)
})

test('multiple phone numbers and emails keep their exact group labels when slots are cleared', () => {
  const source = {
    url: 'a',
    etag: '"2"',
    body: card.replace(
      'TEL:456',
      [
        'item2.TEL;TYPE=WORK:456',
        'item2.X-ABLabel:_$!<Work>!$_',
        'item2.EMAIL;TYPE=work:work@example.org',
        'EMAIL;TYPE=home:home@example.org'
      ].join('\n')
    )
  }
  const person = parsePerson(source)
  assert.deepEqual(person.phoneLabels, ['家', '工作'])
  const body = personData(
    source,
    { ...person, phones: ['', '789', '102'], emails: ['', 'abc@example.org', 'new@example.org'] },
    'x'
  )
  assert.ok(!body.includes('item1.'))
  assert.match(body, /item2.TEL;TYPE=WORK:789/)
  assert.ok(body.includes('item2.X-ABLabel:_$!<Work>!$_'))
  assert.match(body, /EMAIL;TYPE=home:abc@example.org/)
  const result = parsePerson({ ...source, body })
  assert.deepEqual(result.phones, ['789', '102'])
  assert.deepEqual(result.emails, ['abc@example.org', 'new@example.org'])
  assert.ok(matchesPerson(result, '102'))
  assert.ok(matchesPerson(result, 'NEW@EXAMPLE'))
  assert.throws(() => personData(source, { ...person, phones: ['123'] }, 'x'), /不完整/)
})
test('vCard 4 keeps quoted parameters, tel URI extensions, structured names and departments', () => {
  const source = {
    url: 'a',
    etag: '"2"',
    body: [
      'BEGIN:VCARD',
      'VERSION:4.0',
      'UID:id',
      'FN:Smith',
      'N;LANGUAGE=en:Smith;Lee;M;Dr.;Jr.',
      'ORG:Acme\\;Co;Lab;Team',
      'TEL;VALUE=uri;X-REF="a:b":tel:+1-333-555;ext=12',
      'END:VCARD'
    ].join('\r\n')
  }
  const p = parsePerson(source)
  assert.equal(p.company, 'Acme;Co')
  assert.equal(p.phones[0], '+1-333-555;ext=12')
  assert.ok(matchesPerson(p, '333555'))
  assert.ok(matchesPerson(p, 'acme'))
  const result = personData(
    source,
    { ...p, company: 'New;Co', family: 'Jones', phones: ['+1-333-556;ext=13'] },
    'x'
  )
  assert.ok(result.includes('N;LANGUAGE=en:Jones;Lee;M;Dr.;Jr.'))
  assert.ok(result.includes('TEL;VALUE=uri;X-REF="a:b":tel:+1-333-556;ext=13'))
  assert.ok(result.includes('ORG:New\\;Co;Lab;Team'))
  assert.throws(() => personData(source, { ...p, company: 'a\nEND:VCARD' }, 'x'))
})
test('refresh handles server additions, remote edit and removal; unchanged cards need no REPORT', async () => {
  const wire = new Server(cards),
    c = new Contacts(cards, wire)
  await c.refresh()
  const n = wire.requests.length
  await c.refresh()
  assert.deepEqual(
    wire.requests.slice(n).map((r) => r.method),
    ['PROPFIND']
  )
  wire.put(cards.url + 'second.vcf', card.replace('UID:p', 'UID:q').replace('张三', '另一个'))
  wire.put(wire.url, card.replace('456', '789'))
  const { people } = await c.refresh()
  assert.equal(people.length, 2)
  assert.equal(people.find((p) => p.url === wire.url).phones[1], '789')
  wire.items.delete(wire.url)
  assert.equal((await c.refresh()).people.length, 1)
  assert.equal(
    wire.requests.some((r) => ['PUT', 'DELETE'].includes(r.method)),
    false
  )
})
test('CardDAV writes stay inside one address book, never affect another cache', async () => {
  const wire = new Server(cards),
    a = new Contacts(cards, wire)
  const [p] = (await a.refresh()).people
  const b = { ...cards, url: cards.url + 'other/' }
  const otherWire = new Server(b),
    other = new Contacts(b, otherWire)
  await other.refresh()
  await assert.rejects(other.save(p, 'x'))
  await assert.rejects(other.remove(p.url, p.etag))
  assert.equal(
    otherWire.requests.some((r) => ['PUT', 'DELETE'].includes(r.method)),
    false
  )
})
test('diagnostics only count sources and never read or write contact records', () => {
  const code = readFileSync('entry/src/main/ets/platform/Sources.ets', 'utf8')
  assert.match(code, /contact\.queryHolders\(ctx\)/)
  assert.doesNotMatch(code, /contact\.(add|delete|update|queryContact)|WRITE_CONTACTS|console\.|hilog\./)
})
test('new contact recovers a lost acknowledgement using only the exact draft and UID', async () => {
  const wire = new Server(cards)
  const c = new Contacts(cards, wire)
  const [p] = (await c.refresh()).people
  const draft = { ...p, url: '', name: '新名片' }
  const send = wire.send.bind(wire)
  wire.send = async (...a) => {
    const result = await send(...a)
    if (a[1] === 'PUT' && result.status === 201) throw Error('lost response')
    return result
  }
  await c.save(draft, 'draft-id')
  assert.equal(wire.items.size, 2)
  assert.equal(wire.requests.filter((r) => r.method === 'PUT').length, 1)
  await assert.rejects(c.save({ ...draft, name: '不同内容' }, 'draft-id'), /云端/)
  assert.equal(parsePerson({ ...wire.items.get(cards.url + 'draft-id.vcf'), url: '' }).name, '新名片')
})
test('failed contact refresh retains the last complete, versioned cache', async () => {
  const wire = new Server(cards),
    c = new Contacts(cards, wire)
  const [p] = (await c.refresh()).people
  wire.put(wire.url, card.replace('123', '321'))
  const send = wire.send.bind(wire)
  wire.send = async (...a) => (a[1] === 'REPORT' ? multi([]) : send(...a))
  await assert.rejects(c.refresh())
  await assert.rejects(c.remove(p.url, p.etag), /云端/)
  wire.send = send
  assert.equal((await c.refresh()).people[0].phones[0], '321')
})
