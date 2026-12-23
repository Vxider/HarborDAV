import type { Book, Person, Report } from './model'
import type { Cache } from './cache'

export const GROUP_TITLE = 'HarborDAV · iCloud'
export interface Member {
  id: number
  key: string
  person: Person
}
interface Mapping {
  id: number
  key: string
  etag: string
  base: Person
}
export interface DeviceGroup {
  groupId: number
  list(): Promise<Member[]>
  read(key: string, id: number): Promise<Member>
  add(person: Person): Promise<Member>
  update(member: Member, person: Person): Promise<Member>
}
export interface ContactWriter {
  save(person: Person, uuid: string): Promise<string>
}
const comparable = (p: Person): Person => ({ ...p, photo: '', url: '', etag: '' })
const equal = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
function patch(remote: Person, base: Person, edited: Person): Person {
  const out = { ...remote }
  for (const field of ['name', 'family', 'given', 'company', 'nickname', 'note', 'birthday', 'job'] as const)
    if (base[field] !== edited[field]) out[field] = edited[field]
  for (const field of ['phones', 'emails', 'addresses'] as const) {
    const labels = field === 'phones' ? 'phoneLabels' : field === 'emails' ? 'emailLabels' : 'addressLabels'
    if (equal(base[field], edited[field]) && equal(base[labels], edited[labels])) continue
    if (base[field].length !== remote[field].length) throw Error('系统名片未完整保留该字段，请手动核对')
    // Keep the original vCard property (TYPE, group and extensions) with its value.
    const slots = base[field].map(() => -1)
    const free = new Set(edited[field].map((_, i) => i))
    for (const match of ['both', 'value', 'label', 'any']) {
      for (let i = 0; i < slots.length; i++) {
        if (slots[i] !== -1) continue
        for (const j of free) {
          if ((match === 'both' || match === 'value') && !equal(base[field][i], edited[field][j])) continue
          if ((match === 'both' || match === 'label') && base[labels][i] !== edited[labels][j]) continue
          slots[i] = j
          free.delete(j)
          break
        }
      }
    }
    slots.push(...free)
    out[labels] = slots.map((j, i) =>
      j < 0
        ? ''
        : i < base[field].length && edited[labels][j] === base[labels][i]
          ? remote[labels][i]
          : edited[labels][j]
    )
    if (field === 'addresses') out.addresses = slots.map((j) => (j < 0 ? [] : edited.addresses[j]))
    else out[field] = slots.map((j) => (j < 0 ? '' : edited[field][j]))
  }
  if (!equal(base.websites, edited.websites)) out.websites = edited.websites
  return out
}

// Only members imported by this app can cause a PUT. Neither a missing row nor a removed group implies DELETE.
export async function syncGroup(
  cache: Cache,
  user: string,
  book: Book,
  people: Person[],
  device: DeviceGroup,
  writer: ContactWriter
): Promise<Report> {
  if (!book.contacts || book.readOnly || !device.groupId || !user.trim())
    throw Error('请选择可写通讯录和专用分组')
  const binding = JSON.stringify([user.toLowerCase().trim(), book.url, device.groupId])
  const owner = cache.get('group')
  if (owner && owner !== binding) throw Error('分组已绑定其他账户或通讯录，请检查原绑定')
  const members = await device.list()
  const local = new Map(members.map((m) => [m.key, m]))
  if (local.size !== members.length || members.some((m) => !m.key || m.id <= 0))
    throw Error('系统联系人标识不唯一')
  if (!owner) {
    if (members.length) throw Error('首次绑定需要空分组，请先移出已有联系人')
    cache.set('group', binding)
  }
  const counts: Report = { pulled: 0, pushed: 0, missing: 0, conflicts: 0, skipped: 0 }

  const seen = new Set<string>()
  const linked = new Set<string>()
  for (const person of people) {
    if (!person.url.startsWith(book.url) || !person.etag || seen.has(person.url))
      throw Error('异常的云端名片来源')
    seen.add(person.url)
    const key = 'member:' + person.url
    const raw = cache.get(key)
    const prior: Mapping | undefined = raw ? JSON.parse(raw) : undefined
    const save = (m: Member, etag: string) => {
      if (!m.key || m.id <= 0 || linked.has(m.key)) throw Error('系统合并了联系人，已暂停')
      cache.set(key, JSON.stringify({ id: m.id, key: m.key, etag, base: comparable(m.person) }))
      linked.add(m.key)
    }
    if (!prior) {
      if (!person.name && !person.family && !person.given && !person.company) {
        counts.skipped++
        continue
      }
      // Quarantine just the uncertain resource if a previous run stopped between add and readback.
      if (cache.get('pending:' + person.url)) {
        counts.conflicts++
        continue
      }
      cache.set('pending:' + person.url, '1')
      const m = await device.add(person)
      if (local.has(m.key)) throw Error('系统合并了联系人，已暂停')
      save(m, person.etag)
      cache.drop('pending:' + person.url)
      counts.pulled++
      continue
    }
    const current = local.get(prior.key)
    if (!current || current.id !== prior.id) {
      counts.missing++
      continue
    }
    if (linked.has(current.key)) throw Error('多个映射指向同一系统联系人')
    const changed = !equal(comparable(current.person), prior.base)
    if (changed && prior.etag !== person.etag) {
      counts.conflicts++
      continue
    }
    if (changed) {
      const latest = await device.read(current.key, current.id)
      if (
        latest.key !== current.key ||
        latest.id !== current.id ||
        !equal(comparable(latest.person), comparable(current.person))
      ) {
        counts.conflicts++
        continue
      }
      const update = patch(person, prior.base, current.person)
      if (!update.name.trim()) {
        counts.skipped++
        continue
      }
      const tag = await writer.save(update, 'mapped')
      save(current, tag || '')
      counts.pushed++
    } else if (prior.etag !== person.etag) {
      const after = await device.update(current, person)
      if (after.key !== current.key || after.id !== current.id) throw Error('联系人归属发生变化')
      save(after, person.etag)
      counts.pulled++
    } else linked.add(current.key)
  }
  return counts
}
