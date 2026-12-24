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
export interface DeviceGroup extends SystemContacts {
  groupId: number
}
export interface SystemContacts {
  list(): Promise<Member[]>
  read(key: string, id: number): Promise<Member>
  remove(member: Member): Promise<void>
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

export interface ContactDiff {
  id: string
  paired: boolean
  title: string
  kind: string
  status: string
  phone: string[]
  cloud: string[]
  canUpload: boolean
  canDownload: boolean
  canMerge: boolean
  canDelete: boolean
  duplicateHint: string
  conflicts: ContactConflict[]
}
export interface ContactConflict {
  key: string
  label: string
  phone: string
  cloud: string
}
interface Change {
  remote?: Person
  local?: Member
  upload?: Person
  addition?: Person
  orphanUrl?: string
  diff: ContactDiff
}
// Only discard visual separators. Preserve prefixes, extensions and dial controls.
export function compactPhone(value: string): string {
  return value.replace(/[\s\u200b\u2060\u00ad\u2010-\u2015\u2212\ufe63\uff0d()（）.-]/g, '')
}

function phoneKey(value: string): string {
  return compactPhone(value).replace(/^(?:\+86|0086)(?=1[3-9]\d{9}$)/, '')
}

function normalized(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase()
}

// System labels vary by locale. Keep meaningful categories and custom labels distinct.
function phoneLabelKey(value: string): string {
  const label = normalized(value)
  switch (label) {
    case '手机': case '电话': case '移动电话': case '移动': case '手机号码':
    case 'cell': case 'mobile': case 'cellular': case 'voice': case 'iphone':
    case 'other': case '其他': case '其它': case '默认': case 'pref':
      return ''
    case '住宅电话': case '家庭电话': case '家庭': case 'home':
      return '住宅'
    case '工作电话': case 'work':
      return '工作'
    case 'main': case '主要':
      return '主号码'
    default:
      return label
  }
}

// FN is optional in some CardDAV responses. Keep the raw N components for round trips.
export function contactName(p: Person): string {
  const full = p.name.trim()
  const family = p.family.trim(), given = p.given.trim()
  // Some iCloud clients format FN in given-name-first order even for Han names.
  // Require both structured parts and an exact match to avoid dropping aliases.
  if (family && given && /^[\u3400-\u9fff\uf900-\ufaff]+$/.test(family + given)) {
    const compact = full.replace(/\s/g, '')
    if (compact === given + family || compact === family + given) return family + given
  }
  if (full && !/^[-–—]$/.test(full)) return full
  if (!family && !given) return p.company.trim()
  if (/[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/.test(family + given)) return family + given
  return [given, family].filter(Boolean).join(' ')
}

function nameKey(p: Person): string {
  return normalized(contactName(p)).replace(/\s/g, '')
}

// Contacts Kit can split a single display name into given/family names, reorder
// values and localize default labels. Compare the content users actually see.
function reviewFacts(p: Person): string[] {
  const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort()
  const name = nameKey(p)
  // The number and its specific label are separate facts. An unlabeled value
  // can gain a label, but 'work' can never silently replace 'home'.
  const labeled = (values: string[], labels: string[], labelKey: (label: string) => string) => unique(values.flatMap((value, i) => {
    if (!value) return []
    const label = labelKey(labels[i] || '')
    const base = JSON.stringify([value])
    return label ? [base, JSON.stringify([value, label])] : [base]
  }))
  const values = [
    name, p.nickname.trim(), p.company.trim(), p.job.trim(), p.birthday.trim(),
    p.note.trim().replace(/\r\n?/g, '\n'),
    labeled(p.phones.map(phoneKey), p.phoneLabels, phoneLabelKey),
    labeled(p.emails.map(normalized), p.emailLabels, emailLabelKey),
    labeled(p.addresses.map(addressKey), p.addressLabels, addressLabelKey)
  ]
  return values.flatMap((value, index) => (Array.isArray(value) ? value : [value])
    .filter(Boolean).map(item => JSON.stringify([index, item])))
}

function emailLabelKey(value: string): string {
  const label = normalized(value)
  return ['邮箱', '电子邮件', 'email', 'internet'].includes(label) ? '' : label
}

function addressLabelKey(value: string): string {
  return normalized(value) === '地址' ? '' : normalized(value)
}

function addressKey(value: string[]): string {
  return normalized(value.join(' '))
}

function reviewSignature(p: Person): string {
  return JSON.stringify(reviewFacts(p))
}

function onlyPhoneLabelsDiffer(a: Person, b: Person): boolean {
  return reviewSignature({ ...a, phoneLabels: [] }) === reviewSignature({ ...b, phoneLabels: [] })
}

function includesFacts(full: Person, part: Person): boolean {
  const values = new Set(reviewFacts(full))
  return reviewFacts(part).every(value => values.has(value))
}

// Only append missing data. Never change a destination value, label or portrait.
function supplement(target: Person, source: Person): Person | undefined {
  if (!includesFacts(source, target) || includesFacts(target, source)) return
  const out = { ...target }
  for (const k of [...singleKeys, 'note'] as const) {
    if (!out[k].trim() && source[k].trim()) out[k] = source[k]
  }
  const keepLabel = () => 'keep'
  const phones = union(target.phones, source.phones, target.phoneLabels, source.phoneLabels, phoneKey, keepLabel)
  out.phones = phones.values
  out.phoneLabels = phones.labels
  const emails = union(target.emails, source.emails, target.emailLabels, source.emailLabels, normalized, keepLabel)
  out.emails = emails.values
  out.emailLabels = emails.labels
  const addresses = union(target.addresses, source.addresses, target.addressLabels, source.addressLabels, addressKey, keepLabel)
  out.addresses = addresses.values
  out.addressLabels = addresses.labels
  if (out.url && !out.name.trim()) out.name = contactName(target)
  if (reviewSignature(out) === reviewSignature(source)) return out
}

function namedNumbers(p: Person): string[] {
  const name = nameKey(p)
  return name ? p.phones.map(phoneKey).filter(Boolean).map(n => JSON.stringify([name, n])) : []
}

function duplicateReason(p: Person, phone: Map<string, Member[]>, cloud: Map<string, Person[]>, source: 'phone' | 'cloud'): string {
  const reasons = new Set<string>()
  for (const token of identity(p)) {
    const label = token.startsWith('tel:') ? '电话' : token.startsWith('mail:') ? '邮箱' : '姓名'
    if ((phone.get(token)?.length ?? 0) > (source === 'phone' ? 1 : 0)) reasons.add('手机有相同' + label)
    if ((cloud.get(token)?.length ?? 0) > (source === 'cloud' ? 1 : 0)) reasons.add('iCloud 有相同' + label)
  }
  return [...reasons].join('、')
}

function identity(p: Person): string[] {
  const display = contactName(p) || p.company
  return [
    ...p.phones.map(phoneKey).filter(Boolean).map(v => 'tel:' + v),
    ...p.emails.map(v => v.trim().toLowerCase()).filter(Boolean).map(v => 'mail:' + v),
    display.trim() ? 'name:' + display.replace(/\s/g, '').toLowerCase() : ''
  ].filter(Boolean)
}

function fields(p?: Person): Record<string, string> {
  if (!p) return {}
  const labels = (values: string[], names: string[]) =>
    values.map((v, i) => v && (names[i] ? names[i] + ' ' : '') + v).filter(Boolean).join('\n')
  return {
    姓名: contactName(p), 昵称: p.nickname, 公司: p.company, 职位: p.job,
    电话: labels(p.phones.map(compactPhone), p.phoneLabels), 邮箱: labels(p.emails, p.emailLabels),
    地址: labels(p.addresses.map(a => a.join(' ').trim()), p.addressLabels),
    生日: p.birthday, 备注: p.note, 头像: p.photo ? '包含头像' : ''
  }
}

function sameContent(a: Person, b: Person): boolean {
  const left = comparable(a), right = comparable(b)
  left.websites = right.websites = []
  left.phones = left.phones.map(compactPhone)
  right.phones = right.phones.map(compactPhone)
  return (Object.keys(left) as (keyof Person)[]).every(k => equal(left[k], right[k]))
}

function displayName(p: Person): string {
  return contactName(p) || p.company || p.nickname || compactPhone(p.phones[0] || '') || p.emails[0] || ''
}

const singleFields = {
  nickname: '昵称', company: '公司', job: '职位', birthday: '生日'
}
const singleKeys = Object.keys(singleFields) as (keyof typeof singleFields)[]

function conflictsFor(local: Person, remote: Person): ContactConflict[] {
  const conflicts: ContactConflict[] = singleKeys.filter(k => local[k].trim() && remote[k].trim() && local[k].trim() !== remote[k].trim())
    .map(key => ({ key, label: singleFields[key], phone: local[key], cloud: remote[key] }))
  if (nameKey(local) && nameKey(remote) && nameKey(local) !== nameKey(remote)) {
    conflicts.unshift({ key: 'name', label: '姓名', phone: contactName(local), cloud: contactName(remote) })
  }
  return conflicts
}

// Keep existing vCard entries in order so their labels and extensions stay attached.
function union<T>(cloud: T[], phone: T[], cloudLabels: string[], phoneLabels: string[],
  token: (v: T) => string, labelKey: (v: string) => string = normalized) {
  const values = cloud.slice()
  const labels = cloud.map((_, i) => cloudLabels[i] || '')
  const seen = new Map(values.map((v, i) => [token(v), i]))
  phone.forEach((value, i) => {
    const id = token(value)
    if (!id) return
    const at = seen.get(id)
    if (at === undefined) {
      seen.set(id, values.length)
      values.push(value)
      labels.push(phoneLabels[i] || '')
    } else if (!labelKey(labels[at]) && labelKey(phoneLabels[i] || '')) labels[at] = phoneLabels[i]
  })
  return { values, labels }
}

function mergePerson(local: Person, remote: Person, choices: string[]): Person {
  const out = { ...remote }
  if (nameKey(local) && nameKey(local) !== nameKey(remote)) {
    if (!nameKey(remote) || choices.includes('name:phone')) {
      out.name = contactName(local)
      out.family = local.family
      out.given = local.given
    } else if (!choices.includes('name:cloud')) throw Error('请先选择要保留的姓名')
  }
  for (const k of singleKeys) {
    const phone = local[k].trim(), cloud = remote[k].trim()
    if (!phone) continue
    if (!cloud || choices.includes(k + ':phone')) out[k] = local[k]
    else if (phone !== cloud && !choices.includes(k + ':cloud')) throw Error('请先选择冲突字段')
  }
  const phones = union(remote.phones, local.phones, remote.phoneLabels, local.phoneLabels, phoneKey, phoneLabelKey)
  out.phones = phones.values
  out.phoneLabels = phones.labels
  const mail = union(remote.emails, local.emails, remote.emailLabels, local.emailLabels, normalized, emailLabelKey)
  out.emails = mail.values
  out.emailLabels = mail.labels
  const addresses = union(remote.addresses, local.addresses, remote.addressLabels, local.addressLabels,
    a => a.map(v => v.trim()).join(';').replace(/;+$/, ''), addressLabelKey)
  out.addresses = addresses.values
  out.addressLabels = addresses.labels
  const note = local.note.trim()
  const cloudNote = remote.note.trim()
  if (note && !('\n\n' + cloudNote + '\n\n').includes('\n\n' + note + '\n\n')) {
    out.note = !cloudNote || ('\n\n' + note + '\n\n').includes('\n\n' + cloudNote + '\n\n')
      ? local.note : remote.note + '\n\n' + local.note
  }
  if (!out.name.trim() || /^[-–—]$/.test(out.name.trim())) {
    out.name = displayName(out)
  }
  return out
}

function indexPeople<T>(items: T[], person: (item: T) => Person) {
  const result = new Map<string, T[]>()
  for (const item of items) {
    for (const token of new Set(identity(person(item)))) {
      if (!result.has(token)) result.set(token, [])
      result.get(token)!.push(item)
    }
  }
  return result
}

// Keep both snapshots private. A UI action can only commit one reviewed pair.
export class ContactReview {
  private changes = new Map<string, Change>()
  private scope: string
  private legacy: boolean
  private versions = new Map<string, string>()
  private uploaded = new Set<string>()
  private mappingUrl(key: string): string | undefined {
    if (key.startsWith(this.scope)) return key.slice(this.scope.length)
    if (this.legacy && key.startsWith('member:' + this.book.url)) return key.slice('member:'.length)
    return undefined
  }

  private forgetMapping(url: string): void {
    this.cache.drop(this.scope + url)
    if (this.legacy) this.cache.drop('member:' + url)
  }
  constructor(private cache: Cache, user: string, private book: Book, private device: SystemContacts) {
    if (!book.contacts || !user.trim()) throw Error('通讯录无效')
    const binding = cache.get('group')
    const owner = binding ? JSON.parse(binding) : []
    this.legacy = owner[0] === user.trim().toLowerCase() && owner[1] === book.url
    this.scope = 'member:' + JSON.stringify([user.trim().toLowerCase(), book.url]) + ':'
  }

  private card(remote?: Person, local?: Member, status = '', blocked = false, prior?: Mapping, duplicateHint = '', uncertain = false,
    uniqueMatch = false): ContactDiff {
    const paired = !!(remote && local)
    const kind = uncertain || blocked ? '待核对' : paired ? '两端都有' : remote ? '仅 iCloud' : '仅手机'
    const id = remote?.url || 'local:' + local!.id
    const title = (local && displayName(local.person)) || (remote && displayName(remote)) || '未命名'
    const phone: string[] = [], cloud: string[] = []
    const left = fields(local?.person), right = fields(remote)
    const matched = !!(remote && local && !prior && !blocked)
    let hasChanges = false
    for (const field of new Set([...Object.keys(left), ...Object.keys(right)])) {
      const changed = field === '姓名' && local && remote ? nameKey(local.person) !== nameKey(remote) :
        (left[field] || '') !== (right[field] || '')
      if (!changed && !(left[field] && (field === '姓名' || (matched && ['电话', '邮箱'].includes(field))))) continue
      if (changed && field !== '头像') hasChanges = true
      if (local) phone.push(field + '  ' + (left[field] || '—'))
      if (remote) cloud.push(field + '  ' + (right[field] || '—'))
    }
    let upload: Person | undefined
    if (local && !this.book.readOnly && !blocked && displayName(local.person)) {
      // URLs stay on their original side, even during explicit replacement.
      const source = {...local.person, name: displayName(local.person), websites: remote?.websites ?? []}
      // Align value/label slots with the CURRENT remote vCard for an explicit overwrite.
      upload = remote ? patch(remote, remote, source) : source
      if (remote) {
        if (nameKey(remote) && nameKey(remote) === nameKey(local.person)) {
          // Keep the server's FN spelling when only other fields are being edited.
          upload.name = remote.name.trim() ? remote.name : contactName(remote)
          upload.family = remote.family
          upload.given = remote.given
        }
        upload.phones = upload.phones.map((value, i) =>
          value && compactPhone(value) === compactPhone(remote.phones[i] || '') ? remote.phones[i] : value)
      }
    }
    const diff: ContactDiff = {
      id, paired, title, kind, phone, cloud, status, duplicateHint,
      canDelete: !blocked && !uncertain && (remote ? !local && !this.book.readOnly && /^"[^"\r\n]+"$/.test(remote.etag) : !!local),
      canUpload: !!upload && (!remote || hasChanges),
      canDownload: !blocked && !!remote && !!displayName(remote) && (!local || hasChanges || !!remote.photo),
      canMerge: !!(local && remote && upload && hasChanges && !blocked),
      conflicts: local && remote ? conflictsFor(local.person, remote) : []
    }
    if (this.book.readOnly && !blocked) diff.status = remote ? diff.status + ' · iCloud 只读' : 'iCloud 只读，无法上传'
    if (remote && local && !blocked && !uncertain && onlyPhoneLabelsDiffer(local.person, remote)) {
      diff.status = '已匹配同一联系人，仅电话标签不同' + (this.book.readOnly ? ' · iCloud 只读' : '')
      diff.canMerge = false
    }
    const change: Change = {remote, local, upload, diff}
    if (local && remote && (prior || uniqueMatch) && !blocked && !uncertain && !duplicateHint && nameKey(local.person) &&
      nameKey(local.person) === nameKey(remote) &&
      (!prior || (includesFacts(local.person, prior.base) && includesFacts(remote, prior.base))) &&
      !this.cache.get('pending:' + remote.url) && !this.cache.get('pending:' + this.scope + local.key)) {
      if (diff.canDownload) change.addition = supplement(local.person, remote)
      if (!change.addition && diff.canUpload && /^"[^"\r\n]+"$/.test(remote.etag)) {
        change.addition = supplement(remote, local.person)
      }
    }
    this.changes.set(id, change)
    return diff
  }

  async preview(
    people: Person[],
    items: {url: string; etag: string}[],
    onCompare?: () => Promise<void>
  ): Promise<ContactDiff[]> {
    this.changes.clear()
    this.uploaded.clear()
    this.versions = new Map(items.map(i => [i.url, i.etag]))
    const members = await this.device.list()
    await onCompare?.()
    const byKey = new Map(members.map(m => [m.key, m]))
    if (members.length !== byKey.size) throw Error('系统联系人标识重复')
    const existing = indexPeople(members, m => m.person)
    const cloud = indexPeople(people, p => p)
    const cloudContent = new Set(people.map(reviewSignature))
    const phoneContent = new Set(members.map(m => reviewSignature(m.person)))
    const reserved = new Set<string>()
    const missingCloud = new Map<string, string>()
    for (const [key, raw] of this.cache.memberRecords()) {
      const m: Mapping = JSON.parse(raw)
      const url = this.mappingUrl(key)
      if (url && !this.versions.has(url) && byKey.get(m.key)?.id === m.id &&
          (!missingCloud.has(m.key) || missingCloud.get(m.key) === url)) {
        missingCloud.set(m.key, url)
      } else reserved.add(m.key)
    }
    const results: ContactDiff[] = []
    const used = new Set<string>()
    const matched = new Map<string, Member>()
    const candidates = new Map<string, string[]>()
    const phonePairs = new Map<string, Member[]>()
    const cloudPairs = new Map<string, number>()
    for (const member of members) {
      for (const key of new Set(namedNumbers(member.person))) {
        phonePairs.set(key, [...(phonePairs.get(key) || []), member])
      }
    }
    for (const person of people) {
      for (const key of new Set(namedNumbers(person))) cloudPairs.set(key, (cloudPairs.get(key) || 0) + 1)
    }
    const exact = new Set<string>()
    const uniqueMatches = new Set<string>()
    const nameOnly = new Set<string>()
    const ambiguous = new Set<string>()
    const contacts = (p: Person) => identity(p).filter(t => !t.startsWith('name:'))
    for (const remote of people) {
      const pairs = new Set<Member>()
      for (const key of namedNumbers(remote)) {
        const local = phonePairs.get(key)
        if (local?.length === 1 && cloudPairs.get(key) === 1) pairs.add(local[0])
      }
      const keys = new Set(contacts(remote).flatMap(t => existing.get(t) || []))
      // A unique name without shared contact details is a suggestion only.
      // Never pair two disjoint sets of phone numbers solely by name.
      if (!keys.size && nameKey(remote)) {
        const name = 'name:' + nameKey(remote)
        const locals = existing.get(name)
        if (locals?.length === 1 && cloud.get(name)?.length === 1 &&
            (!contacts(remote).length || !contacts(locals[0].person).length) &&
            !contacts(locals[0].person).some(t => cloud.has(t)) &&
            !reserved.has(locals[0].key) && !missingCloud.has(locals[0].key)) {
          matched.set(remote.url, locals[0])
          nameOnly.add(remote.url)
        }
        continue
      }
      if (pairs.size > 1 || (!pairs.size && keys.size !== 1)) continue
      const member = pairs.size ? [...pairs][0] : [...keys][0]
      if (reserved.has(member.key) || missingCloud.has(member.key)) continue
      if (pairs.size) exact.add(remote.url)
      const reverse = new Set(contacts(member.person).flatMap(t => cloud.get(t) || []))
      if (keys.size === 1 && reverse.size === 1 && contacts(remote).some(t =>
        cloud.get(t)?.length === 1 && existing.get(t)?.length === 1)) {
        uniqueMatches.add(remote.url)
      } else ambiguous.add(remote.url)
      matched.set(remote.url, member)
      candidates.set(member.key, [...(candidates.get(member.key) || []), remote.url])
    }
    for (const remote of people) {
      if (!remote.url.startsWith(this.book.url) || !remote.etag || this.versions.get(remote.url) !== remote.etag)
        throw Error('名片来源不匹配')
      const raw = this.cache.get(this.scope + remote.url) || (this.legacy && this.cache.get('member:' + remote.url))
      if (raw) {
        const prior: Mapping = JSON.parse(raw)
        if (used.has(prior.key)) throw Error('多张名片关联同一联系人，请核对')
        used.add(prior.key)
        const local = byKey.get(prior.key)
        if (!local || local.id !== prior.id) {
          const ambiguous = !!local || members.some(m => m.id === prior.id) ||
            identity(remote).some(t => existing.has(t)) || !!this.cache.get('pending:' + remote.url)
          if (ambiguous) {
            results.push(this.card(remote, undefined, '原系统联系人标识变化，请先核对', true))
          } else {
            const diff = this.card(remote, undefined, '手机端已找不到原联系人，可恢复到手机或从 iCloud 删除')
            this.changes.get(diff.id)!.orphanUrl = remote.url
            results.push(diff)
          }
          continue
        }
        if (reviewSignature(local.person) === reviewSignature(remote)) {
          if (prior.etag !== remote.etag || reviewSignature(prior.base) !== reviewSignature(local.person)) {
            this.cache.set(this.scope + remote.url, JSON.stringify({
              id: local.id, key: local.key, etag: remote.etag, base: comparable(local.person)
            }))
          }
          continue
        }
        const edited = reviewSignature(local.person) !== reviewSignature(prior.base)
        const changed = remote.etag !== prior.etag
        if (!edited && !changed) continue
        const status = edited && changed ? '两端均有修改，请核对差异' : edited ? '手机有修改' : 'iCloud 有修改'
        const diff = this.card(remote, local, status, false, prior)
        if (diff.phone.length) results.push(diff)
        continue
      }
      const local = matched.get(remote.url)
      if (this.cache.get('pending:' + remote.url)) {
        results.push(this.card(remote, undefined, '上次导入未确认，请核对', true))
      } else if (local && nameOnly.has(remote.url) && !used.has(local.key) && !candidates.has(local.key)) {
        used.add(local.key)
        if (reviewSignature(local.person) !== reviewSignature(remote)) {
          results.push(this.card(remote, local, '仅姓名相同，缺少共同电话或邮箱。请先确认是同一人', false, undefined, '', true))
        }
      } else if (local && candidates.get(local.key)?.length === 1 &&
        (exact.has(remote.url) || uniqueMatches.has(remote.url))) {
        used.add(local.key)
        const shared = ambiguous.has(remote.url)
        const differentName = !nameKey(remote) || nameKey(remote) !== nameKey(local.person)
        if (reviewSignature(local.person) === reviewSignature(remote)) {
          if (shared || differentName) continue
          this.cache.set(this.scope + remote.url, JSON.stringify({
            id: local.id, key: local.key, etag: remote.etag, base: comparable(local.person)
          }))
        } else {
          const message = shared ? '联系方式涉及多人，已按姓名和号码列出候选，请核实身份' :
            differentName ? '电话或邮箱相同，姓名不一致，请核实身份' : '姓名和联系方式一致，其他信息有差异'
          results.push(this.card(remote, local, message, false, undefined, '', shared || differentName, uniqueMatches.has(remote.url)))
        }
      } else {
        if (phoneContent.has(reviewSignature(remote))) continue
        const reason = duplicateReason(remote, existing, cloud, 'cloud')
        results.push(this.card(remote, undefined, reason || '可导入系统通讯录', false, undefined, reason,
          identity(remote).some(t => existing.has(t))))
      }
    }
    for (const local of members) {
      if (used.has(local.key) || reserved.has(local.key)) continue
      if (cloudContent.has(reviewSignature(local.person))) continue
      const reason = duplicateReason(local.person, existing, cloud, 'phone')
      const pending = this.cache.get('pending:' + this.scope + local.key)
      const orphan = missingCloud.get(local.key)
      const status = pending ? '上次上传结果待核对' : reason ||
        (orphan ? 'iCloud 已找不到原名片，可重新上传或从手机删除' : '可新增到 iCloud')
      const diff = this.card(undefined, local, status, !!pending, undefined, reason,
        identity(local.person).some(t => cloud.has(t)))
      if (orphan) this.changes.get(diff.id)!.orphanUrl = orphan
      results.push(diff)
    }
    return results
  }

  additions(): string[] {
    return [...this.changes].filter(([, c]) => c.addition).map(([id]) => id)
  }

  async applyAddition(id: string, tags: Map<string, string>, writer: ContactWriter): Promise<string> {
    const c = this.changes.get(id)
    if (!c?.remote || !c.local || !c.addition) throw Error('需要人工核对')
    const { local, remote, addition } = c
    if (tags.get(remote.url) !== remote.etag) throw Error('云端名片已变化')
    const current = await this.device.read(local.key, local.id)
    if (current.key !== local.key || current.id !== local.id) throw Error('手机名片标识已变化')
    const alreadyComplete = !addition.url && reviewSignature(current.person) === reviewSignature(remote)
    if (!alreadyComplete && reviewSignature(current.person) !== reviewSignature(local.person))
      throw Error('手机名片已变化')
    let result = current
    let etag = remote.etag
    if (addition.url) {
      etag = await writer.save(addition, 'mapped')
      this.versions.set(remote.url, etag)
    } else if (!alreadyComplete) {
      const update = supplement(current.person, remote)
      if (!update) throw Error('手机名片已变化')
      result = await this.device.update(current, update)
      if (result.key !== local.key || result.id !== local.id || !includesFacts(result.person, addition))
        throw Error('手机名片写入未确认')
    }
    this.cache.set(this.scope + remote.url, JSON.stringify({
      id: result.id, key: result.key, etag, base: comparable(result.person)
    }))
    this.changes.delete(id)
    return alreadyComplete ? 'unchanged' : addition.url ? 'cloud' : 'phone'
  }

  async deleteOne(id: string, fresh: Person[], skipped: number, removeCloud: (url: string, etag: string) => Promise<void>): Promise<void> {
    const change = this.changes.get(id)
    if (!change?.diff.canDelete) throw Error('无法确认联系人只存在于一端，请重新核对')
    const { remote, local, orphanUrl } = change
    const members = await this.device.list()
    for (const [key, raw] of this.cache.memberRecords()) {
      const prior: Mapping = JSON.parse(raw)
      const mapped = this.mappingUrl(key)
      if (remote && mapped === remote.url && (orphanUrl !== remote.url ||
        members.some(m => m.key === prior.key || m.id === prior.id))) throw Error('原手机联系人可能已恢复，请重新核对')
      if (local && prior.key === local.key && (!orphanUrl || mapped !== orphanUrl || prior.id !== local.id))
        throw Error('手机联系人还有其他绑定，已取消删除')
    }
    if (remote && !local) {
      const current = fresh.find(p => p.url === remote.url)
      if (!current || current.etag !== remote.etag || this.book.readOnly ||
        this.cache.get('pending:' + remote.url))
        throw Error('云端名片已变化，请重新核对')
      const phone = indexPeople(members, m => m.person)
      if (identity(current).some(t => phone.has(t))) throw Error('手机上可能已有此人，已取消删除')
      await removeCloud(remote.url, remote.etag)
      this.versions.delete(remote.url)
    } else if (local && !remote) {
      const cloud = indexPeople(fresh, p => p)
      if (skipped || identity(local.person).some(t => cloud.has(t)) ||
        (orphanUrl && fresh.some(p => p.url === orphanUrl)) || this.cache.get('pending:' + this.scope + local.key))
        throw Error('无法确认云端是否已有此人，已取消删除')
      const current = members.find(m => m.key === local.key && m.id === local.id)
      if (!current || !equal(current, local)) throw Error('手机名片已变化，请重新核对')
      await this.device.remove(local)
    } else throw Error('两端名片不能执行单端删除')
    if (orphanUrl) this.forgetMapping(orphanUrl)
    this.changes.delete(id)
  }

  async applyOne(id: string, direction: string, tags: Map<string, string>, writer: ContactWriter, uuid: string,
    choices: string[] = []): Promise<void> {
    const change = this.changes.get(id)
    if (!change) throw Error('请重新核对名片')
    const { remote, local, upload, diff } = change
    const allowed = direction === 'upload' ? diff.canUpload : direction === 'download' ? diff.canDownload :
      direction === 'merge' && diff.canMerge
    if (!allowed) throw Error('该操作不可用')
    if (remote && remote.etag !== tags.get(remote.url)) throw Error('云端已变化，请重新核对')
    if (local) {
      const latest = await this.device.read(local.key, local.id)
      if (!equal(latest, local)) throw Error('手机名片已变化，请重新核对')
    }
    let url = remote?.url || ''
    let etag = remote?.etag || ''
    let member = local
    let pending = ''
    if (direction === 'merge' && local && remote) {
      const merged = mergePerson(local.person, remote, choices)
      const changeCloud = !sameContent(remote, merged)
      if (changeCloud) {
        etag = await writer.save(merged, uuid)
        this.versions.set(url, etag)
      }
      try {
        if (!sameContent(local.person, merged)) {
          // The device preview has no portrait bytes. Preserve both original portraits.
          member = await this.device.update(local, { ...merged, websites: local.person.websites, photo: '' })
          if (member.id !== local.id || member.key !== local.key) throw Error('系统联系人身份变化')
        }
      } catch (error) {
        if (changeCloud) {
          this.changes.delete(id)
          throw Error('iCloud 已保存，手机结果未确认。请返回并重新核对这位联系人。')
        }
        throw error
      }
    } else if (direction === 'upload' && upload) {
      if (!remote) {
        if (this.uploaded.has(reviewSignature(upload))) throw Error('本次已上传相同名片，请重新核对')
        if (this.versions.size !== tags.size || [...tags].some(([u,t]) =>
          !this.versions.has(u) || (this.versions.get(u) && this.versions.get(u) !== t)))
          throw Error('通讯录已变化，请返回后重新点「同步」')
        pending = 'pending:' + this.scope + local!.key
        if (this.cache.get(pending)) throw Error('上次上传结果待核对')
        url = this.book.url + uuid + '.vcf'
        this.cache.set(pending, url)
      }
      etag = await writer.save(upload, uuid)
      this.uploaded.add(reviewSignature(upload))
      this.versions.set(url, etag)
    } else if (direction === 'download' && remote) {
      if (local) {
        member = await this.device.update(local, { ...remote, websites: local.person.websites })
        if (member.key !== local.key || member.id !== local.id) throw Error('联系人身份发生变化')
      } else {
        const existing = await this.device.list()
        const tokens = indexPeople(existing, m => m.person)
        pending = 'pending:' + remote.url
        if ((!diff.duplicateHint && identity(remote).some(t => tokens.has(t))) ||
          existing.some(m => reviewSignature(m.person) === reviewSignature(remote)) || this.cache.get(pending))
          throw Error('可能存在重复联系人，请重新核对')
        this.cache.set(pending, '1')
        member = await this.device.add({ ...remote, websites: [] })
        if (existing.some(m => m.key === member!.key)) throw Error('系统合并了已有联系人')
      }
    }
    if (!member || !member.key || member.id <= 0 || !url) throw Error('无法确认联系人身份')
    this.cache.set(this.scope + url, JSON.stringify({
      id: member.id, key: member.key, etag, base: comparable(member.person)
    }))
    if (pending) this.cache.drop(pending)
    if (change.orphanUrl && change.orphanUrl !== url) this.forgetMapping(change.orphanUrl)
    this.changes.delete(id)
  }
}
