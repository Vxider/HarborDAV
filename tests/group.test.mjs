import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import {
  Cache,
  ContactReview,
  Contacts,
  parsePerson,
  personData,
  syncGroup
} from '../entry/src/main/ets/core/index.js'

const user = 'test@example.org'
const book = {
  title: 'Contacts',
  url: 'https://contacts.icloud.com/88/cards/',
  contacts: true,
  readOnly: false
}
const body = [
  'BEGIN:VCARD',
  'VERSION:3.0',
  'UID:stable-id',
  'N:李;宁;;;',
  'FN:李宁',
  'NICKNAME:小李',
  'TITLE:工程师',
  'ORG:示例;部门',
  'NOTE:第一行\\n第二行',
  'BDAY:19910605',
  'item1.TEL;TYPE=CELL:13000000000',
  'item1.X-ABLabel:短信',
  'TEL;TYPE=WORK:123',
  'EMAIL;TYPE=HOME:a@example.org',
  'EMAIL;TYPE=WORK:b@example.org',
  'ADR;TYPE=HOME:;;大街\\;一号;上海;上海;200000;中国',
  'URL:https://example.org',
  'PHOTO;ENCODING=b;TYPE=JPEG:/9j/',
  ' AA==',
  'X-TEST:preserved',
  'END:VCARD'
].join('\r\n')
const item = { url: book.url + 'a.vcf', body, etag: '"v1"' }
const p = parsePerson(item)
function setup() {
  const sql = new DatabaseSync(':memory:')
  const vault = readFileSync('entry/src/main/ets/platform/Vault.ets', 'utf8')
  sql.exec(vault.match(/'((?:CREATE TABLE IF NOT EXISTS blocks)[^']+)'/)[1])
  const cache = new Cache({
    execute: (q, args) => sql.prepare(q).run(...args),
    values: (q, args) =>
      sql
        .prepare(q)
        .all(...args)
        .map((x) => Object.values(x)[0]),
    atomic: (fn) => {
      sql.exec('BEGIN')
      try {
        fn()
        sql.exec('COMMIT')
      } catch (e) {
        sql.exec('ROLLBACK')
        throw e
      }
    }
  })
  const members = [],
    updates = [],
    writes = []
  const device = {
    groupId: 77,
    read: async (key, id) => structuredClone(members.find((m) => m.id === id && m.key === key)),
    list: async () => structuredClone(members),
    add: async (person) => {
      const m = {
        key: 'key' + members.length,
        id: members.length + 1,
        person: structuredClone({ ...person, photo: '' })
      }
      members.push(m)
      return m
    },
    update: async (m, person) => {
      updates.push(person)
      members[m.id - 1].person = structuredClone({ ...person, photo: '' })
      return members[m.id - 1]
    }
  }
  const writer = {
    save: async (person) => {
      writes.push(person)
      return '"v2"'
    }
  }
  const run = (people = [p]) => syncGroup(cache, user, book, people, device, writer)
  return { cache, members, updates, writes, device, writer, run }
}
test('inline images, birthday, custom SMS label, address, note, organization and email list', () => {
  assert.equal(p.photo, 'data:image/jpeg;base64,/9j/AA==')
  assert.equal(p.birthday, '1991-06-05')
  assert.deepEqual(p.phoneLabels, ['短信', '工作'])
  assert.equal(p.nickname, '小李')
  assert.equal(p.note, '第一行\n第二行')
  assert.equal(p.job, '工程师')
  assert.equal(p.addresses[0][2], '大街;一号')
  assert.deepEqual(p.emails, ['a@example.org', 'b@example.org'])
  assert.equal(
    parsePerson({ ...item, body: body.replace(/PHOTO;.*\r\n AA==/, 'PHOTO:https://example.org/a.png') })
      .photo,
    ''
  )
  assert.equal(
    parsePerson({ ...item, body: body.replace(/PHOTO;.*\r\n AA==/, 'PHOTO:data:image/png;base64,iVBORw==') })
      .photo,
    'data:image/png;base64,iVBORw=='
  )
})
test('system edits go through actual CardDAV with original ETag and opaque fields preserved', async () => {
  const { cache, members, device, run } = setup()
  assert.equal((await run()).pulled, 1)
  assert.equal((await run()).pushed, 0)
  const m = members[0].person
  m.note = '中文\n多行,备注'
  m.birthday = '1999-08-01'
  m.phones[1] = '456'
  m.emails[1] = 'changed@example.org'
  m.phoneLabels[0] = '新短信号码'
  m.addresses[0][3] = '南京'
  m.websites.push('https://example.net')
  m.job = '经理'
  m.photo = 'not-uploaded'
  const requests = []
  const client = new Contacts(book, {
    send: async (...args) => {
      requests.push(args)
      return { status: 204, etag: '"v2"' }
    }
  })
  client.restore([item])
  assert.equal((await syncGroup(cache, user, book, [p], device, client)).pushed, 1)
  assert.equal(requests.length, 1)
  const [url, method, , content, etag] = requests[0]
  assert.equal(method, 'PUT')
  assert.equal(url, item.url)
  assert.equal(etag, item.etag)
  const saved = parsePerson({ ...item, body: content })
  for (const k of ['note', 'birthday', 'phones', 'emails', 'phoneLabels', 'addresses', 'websites', 'job'])
    assert.deepEqual(saved[k], m[k])
  assert.equal(saved.photo, p.photo)
  assert.match(content, /X-TEST:preserved/)
  assert.match(content, /UID:stable-id/)
  assert.equal((await run([{ ...saved, etag: '"v2"' }])).pushed, 0)
})
test('system avatar alone does not trigger upload, cloud update does update native contact', async () => {
  const f = setup()
  await f.run()
  f.members[0].person.photo = 'system-new'
  assert.equal((await f.run()).pushed, 0)
  const updated = { ...p, photo: 'data:image/png;base64,iVBORw==', etag: '"v2"' }
  assert.equal((await f.run([updated])).pulled, 1)
  assert.equal(f.updates[0].photo, updated.photo)
})
test('refuses occupied group at binding and refuses alternate user, book or group later', async () => {
  const f = setup()
  f.members.push({ key: 'other', id: 30, person: p })
  await assert.rejects(f.run(), /空分组/)
  f.members.length = 0
  await f.run()
  await assert.rejects(syncGroup(f.cache, 'other', book, [p], f.device, f.writer))
  await assert.rejects(syncGroup(f.cache, user, { ...book, url: book.url + 'x/' }, [p], f.device, f.writer))
  f.device.groupId = 88
  await assert.rejects(f.run())
  assert.equal(f.writes.length, 0)
})
test('missing member, unknown member and simultaneous edits never overwrite or delete', async () => {
  const f = setup()
  await f.run()
  const first = f.members.pop()
  f.members.push({ id: 22, key: 'unlinked', person: p })
  assert.equal((await f.run()).missing, 1)
  first.person.note = 'local'
  f.members.push(first)
  assert.equal((await f.run([{ ...p, note: 'remote', etag: '"v2"' }])).conflicts, 1)
  await f.run([])
  assert.equal(f.writes.length, 0)
  assert.equal(f.updates.length, 0)
})
test('interrupted import is quarantined without recreating the same contact', async () => {
  const f = setup()
  const add = f.device.add
  f.device.add = async (p) => {
    await add(p)
    throw Error('interruption')
  }
  await assert.rejects(f.run())
  f.device.add = add
  assert.equal((await f.run()).conflicts, 1)
  assert.equal(f.members.length, 1)
})
test('cache survives chunk boundaries, isolates identities, rolls back partial updates and clears on sign-out', () => {
  const { cache } = setup()
  const long = 'a'.repeat(65535) + '📷' + '照'.repeat(140000)
  cache.set('legacy:cal-1.json', long)
  assert.equal(cache.get('legacy:cal-1.json'), long)
  const large = { ...item, body: item.body + long }
  cache.replace(user, book, [], [large])
  assert.deepEqual(cache.load(user, book), [large])
  assert.deepEqual(cache.load('other', book), [])
  assert.throws(() =>
    cache.replace(
      user,
      book,
      [large],
      [
        { ...item, etag: '"changed"' },
        { ...item, url: 'invalid' }
      ]
    )
  )
  assert.deepEqual(cache.load(user, book), [large])
  cache.set('member:' + item.url, 'private')
  cache.clearContacts()
  assert.deepEqual(cache.load(user, book), [])
  assert.equal(cache.get('member:' + item.url), undefined)
  assert.equal(cache.get('legacy:cal-1.json'), long)
})
test('app schedules background work, encrypts storage and routes contact changes through review', () => {
  const manifest = JSON.parse(readFileSync('entry/src/main/module.json5')).module
  assert.ok(manifest.extensionAbilities.some((a) => a.type === 'workScheduler' && !a.exported))
  const root = 'entry/src/main/ets/'
  const read = (s) => readFileSync(root + s + '.ets', 'utf8')
  assert.match(read('platform/Vault'), /encrypt: true/)
  assert.doesNotMatch(
    read('pages/Index'),
    /submit\(|contacts\.(remove|save)\(|删除联系人|新建联系人|编辑联系人/
  )
  assert.match(read('pages/Index'), /review\.deleteOne\(diff\.id, fresh\.people, fresh\.skipped/)
  assert.match(
    read('platform/Group'),
    /await this\.read\(member\.key, member\.id\)[\s\S]*?contact\.deleteContact\(this\.ctx, member\.key\)/
  )
  assert.match(read('platform/Refresh'), /isRepeat: true/)
  assert.match(read('entryability/SyncWorker'), /login\?\.background/)
})

test('removing first phone and email preserves the remaining vCard types', async () => {
  const f = setup()
  await f.run()
  const m = f.members[0].person
  for (const key of ['phones', 'phoneLabels', 'emails', 'emailLabels']) m[key].shift()
  await f.run()
  const body = personData(item, f.writes[0], 'mapped')
  assert.match(body, /TEL;TYPE=WORK:123/)
  assert.match(body, /EMAIL;TYPE=WORK:b@example.org/)
  assert.doesNotMatch(body, /item1\.|TYPE=CELL/)
})
test('membership and edits are rechecked immediately before upload', async () => {
  const f = setup()
  await f.run()
  f.members[0].person.note = 'changed'
  f.device.read = async () => ({ ...f.members[0], key: 'different' })
  assert.equal((await f.run()).conflicts, 1)
  assert.equal(f.writes.length, 0)
})

test('deleting on the phone requires a fresh unchanged card and complete cloud scan', async () => {
  const { cache, device, members } = setup()
  const member = await device.add({ ...p, url: '', etag: '' })
  const review = new ContactReview(cache, user, book, device)
  const removed = []
  device.remove = async (m) => removed.push(m.key)
  const [diff] = await review.preview([], [])
  assert.equal(diff.kind, '仅手机')
  assert.equal(diff.canDelete, true)
  const remove = (people = [], skipped = 0) => review.deleteOne(diff.id, people, skipped, assert.fail)
  await assert.rejects(remove([], 1), /无法确认/)
  await assert.rejects(remove([p]), /无法确认/)
  members[0].person.job = '新职位'
  await assert.rejects(remove(), /已变化/)
  assert.deepEqual(removed, [])
  members[0].person.job = p.job
  await remove()
  assert.deepEqual(removed, [member.key])
  await assert.rejects(remove(), /无法确认/)
})

test('cloud deletion checks the current ETag, phone matches and address book permissions', async () => {
  const { cache, device } = setup()
  const review = new ContactReview(cache, user, book, device)
  const removed = []
  const remove = (person) => review.deleteOne(p.url, [person], 0, async (...args) => removed.push(args))
  const [diff] = await review.preview([p], [item])
  assert.equal(diff.canDelete, true)
  await assert.rejects(remove({ ...p, etag: '"v2"' }), /已变化/)
  await device.add(p)
  await assert.rejects(remove(p), /已有此人/)
  assert.deepEqual(removed, [])
  device.list = async () => []
  const readOnly = new ContactReview(cache, user, { ...book, readOnly: true }, device)
  assert.equal((await readOnly.preview([p], [item]))[0].canDelete, false)
  await assert.rejects(readOnly.deleteOne(p.url, [p], 0, assert.fail), /无法确认/)
  await remove(p)
  assert.deepEqual(removed, [[p.url, p.etag]])
})

test('one-sided additions fill missing data without overwriting the phone website', async () => {
  const { cache, device, writer, writes, updates } = setup()
  await device.add({ ...p, url: '', etag: '', company: '', websites: ['https://phone.example'] })
  const review = new ContactReview(cache, user, book, device)
  await review.preview([p], [item])
  assert.deepEqual(review.additions(), [p.url])
  const tags = new Map([[p.url, p.etag]])
  assert.equal(await review.applyAddition(p.url, tags, writer), 'phone')
  assert.equal(updates[0].company, p.company)
  assert.deepEqual(updates[0].websites, ['https://phone.example'])
  assert.deepEqual(writes, [])
  assert.deepEqual(await review.preview([p], [item]), [])
})

test('paired contacts require a conflict choice before merging and cannot be deleted', async () => {
  const { cache, device, writer, writes, updates } = setup()
  await device.add({ ...p, url: '', etag: '', company: '手机公司', job: '' })
  const review = new ContactReview(cache, user, book, device)
  const [diff] = await review.preview([p], [item])
  assert.deepEqual(review.additions(), [])
  assert.equal(diff.canDelete, false)
  assert.equal(diff.canMerge, true)
  const tags = new Map([[p.url, p.etag]])
  const merge = (choices) => review.applyOne(diff.id, 'merge', tags, writer, 'uuid', choices)
  await assert.rejects(merge([]), /冲突字段/)
  assert.equal(writes.length + updates.length, 0)
  await merge(['company:phone'])
  assert.equal(writes[0].company, '手机公司')
  assert.equal(updates[0].job, p.job)
})
