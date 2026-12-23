import { abilityAccessCtrl, common, Permissions } from '@kit.AbilityKit'
import { contact } from '@kit.ContactsKit'
import { image } from '@kit.ImageKit'
import { util } from '@kit.ArkTS'
import { DeviceGroup, Member, Person, GROUP_TITLE } from '../core/index'
import { CONTACT_GROUP } from './Mode'

function belongs(row: contact.Contact, id: number): boolean {
  return row.groups?.some((g: contact.Group) => g.groupId === id) ?? false
}

function personOf(row: contact.Contact): Person {
  const events = row.events ?? []
  const birthday = events.find((v: contact.Event) => v.labelId === contact.Event.EVENT_BIRTHDAY)
  const numbers = row.phoneNumbers ?? []
  const emails = row.emails ?? []
  const addresses = row.postalAddresses ?? []
  return {
    url: '', etag: '', photo: '', name: row.name?.fullName ?? '',
    family: row.name?.familyName ?? '', given: row.name?.givenName ?? '',
    company: row.organization?.name ?? '', job: row.organization?.title ?? '',
    nickname: row.nickName?.nickName ?? '', note: row.note?.noteContent ?? '',
    birthday: birthday?.eventDate ?? '',
    phones: numbers.map((n: contact.PhoneNumber) => n.phoneNumber),
    phoneLabels: numbers.map((n: contact.PhoneNumber) => n.labelName ?? ''),
    emails: emails.map((m: contact.Email) => m.email),
    emailLabels: emails.map((m: contact.Email) => m.labelName ?? ''),
    addressLabels: addresses.map((a: contact.PostalAddress) => a.labelName ?? ''),
    addresses: addresses.map((a: contact.PostalAddress): string[] => [
      a.pobox ?? '', a.neighborhood ?? '', a.street || a.postalAddress || '', a.city ?? '',
      a.region ?? '', a.postcode ?? '', a.country ?? ''
    ]),
    websites: (row.websites ?? []).map((w: contact.Website) => w.website)
  }
}

async function portrait(data: string): Promise<image.PixelMap | undefined> {
  try { return await decodePortrait(data) }
  catch (e) { return undefined }
}

async function decodePortrait(data: string): Promise<image.PixelMap | undefined> {
  if (!data) return undefined
  const bytes = new util.Base64Helper().decodeSync(data.slice(data.indexOf(',') + 1))
  const source = image.createImageSource(bytes.buffer as ArrayBuffer)
  try {
    const info = await source.getImageInfo()
    const scale = Math.min(1, 512 / Math.max(info.size.width, info.size.height))
    return await source.createPixelMap({desiredSize: {
      width: Math.max(1, Math.round(info.size.width * scale)), height: Math.max(1, Math.round(info.size.height * scale))
    }})
  } finally { await source.release() }
}

function assign(row: contact.Contact, p: Person): void {
  row.name = { fullName: p.name || p.family + p.given || p.company, familyName: p.family, givenName: p.given }
  row.phoneNumbers = p.phones.map((v: string, i: number): contact.PhoneNumber => {
    return { phoneNumber: v, labelName: p.phoneLabels[i] || '电话', labelId: contact.PhoneNumber.CUSTOM_LABEL }
  })
  row.emails = p.emails.map((v: string, i: number): contact.Email => {
    return { email: v, labelName: p.emailLabels[i] || '邮箱', labelId: contact.Email.CUSTOM_LABEL }
  })
  row.postalAddresses = p.addresses.map((a: string[], i: number): contact.PostalAddress => {
    return { postalAddress: a.filter((v: string) => v.length > 0).join(' '), pobox: a[0], neighborhood: a[1],
      street: a[2], city: a[3], region: a[4], postcode: a[5], country: a[6],
      labelName: p.addressLabels[i] || '地址', labelId: contact.PostalAddress.CUSTOM_LABEL }
  })
  row.websites = p.websites.map((v: string): contact.Website => { return { website: v } })
  const dates = (row.events ?? []).filter((e: contact.Event) => e.labelId !== contact.Event.EVENT_BIRTHDAY)
  if (p.birthday) dates.push({ labelId: contact.Event.EVENT_BIRTHDAY, eventDate: p.birthday })
  row.events = dates
  if (p.note || row.note) row.note = { noteContent: p.note }
  if (p.nickname || row.nickName) row.nickName = { nickName: p.nickname }
  if (p.company || p.job || row.organization) row.organization = { name: p.company, title: p.job }
}

class SystemGroup implements DeviceGroup {
  groupId: number
  private check: () => void
  private ctx: common.Context
  constructor(ctx: common.Context, id: number, check: () => void) { this.check = check; this.ctx = ctx; this.groupId = id }

  async list(): Promise<Member[]> {
    // Contacts Kit has no group predicate. Read membership only, then fetch details for matching keys.
    const attrs: contact.ContactAttributes = {attributes:[contact.Attribute.ATTR_GROUP_MEMBERSHIP]}
    const rows = await contact.queryContacts(this.ctx, undefined, attrs)
    const result: Member[] = []
    for (const row of rows) {
      if (!belongs(row, this.groupId)) continue
      this.check()
      if (!row.id) throw new Error('系统未提供分组联系人标识')
      result.push(await this.read(row.key || await contact.queryKey(this.ctx, row.id), row.id))
    }
    return result
  }
  async read(key: string, id: number): Promise<Member> {
    this.check()
    const row = await contact.queryContact(this.ctx, key)
    if (row.key !== key || row.id !== id || !belongs(row, this.groupId)) throw new Error('联系人归属已变化，请核对专用分组')
    return { key: key, id: id, person: personOf(row) }
  }

  async add(p: Person): Promise<Member> {
    const row = new contact.Contact()
    row.groups = [{ groupId: this.groupId, title: GROUP_TITLE }]
    assign(row, p)
    const photo = await portrait(p.photo)
    if (photo) row.portrait = { uri: '', photo: photo }
    try {
      this.check()
      const id = await contact.addContact(this.ctx, row)
      if (id <= 0) throw new Error('系统联系人创建失败')
      const key = await contact.queryKey(this.ctx, id)
      return await this.read(key, id)
    } finally { if (photo) await photo.release() }
  }

  async update(m: Member, p: Person): Promise<Member> {
    const row = await contact.queryContact(this.ctx, m.key)
    if (row.key !== m.key || row.id !== m.id || !belongs(row, this.groupId) ||
      JSON.stringify(personOf(row)) !== JSON.stringify(m.person)) throw new Error('系统联系人已变更，请重试')
    assign(row, p)
    const attrs: contact.Attribute[] = [contact.Attribute.ATTR_NAME, contact.Attribute.ATTR_PHONE,
      contact.Attribute.ATTR_EMAIL, contact.Attribute.ATTR_NOTE, contact.Attribute.ATTR_CONTACT_EVENT,
      contact.Attribute.ATTR_NICKNAME, contact.Attribute.ATTR_ORGANIZATION, contact.Attribute.ATTR_POSTAL_ADDRESS,
      contact.Attribute.ATTR_WEBSITE]
    const photo = await portrait(p.photo)
    if (photo) {
      row.portrait = { uri: '', photo: photo }
      attrs.push(contact.Attribute.ATTR_PORTRAIT)
    }
    try {
      this.check()
      await contact.updateContact(this.ctx, row, { attributes: attrs })
      return await this.read(m.key, m.id)
    } finally { if (photo) await photo.release() }
  }
}

export async function openGroup(ctx: common.Context, prompt: boolean, check: () => void): Promise<DeviceGroup> {
  if (!CONTACT_GROUP) throw new Error('此构建未启用系统分组')
  const manager = abilityAccessCtrl.createAtManager()
  const permissions: Permissions[] = ['ohos.permission.READ_CONTACTS','ohos.permission.WRITE_CONTACTS']
  if (prompt) await manager.requestPermissionsFromUser(ctx as common.UIAbilityContext, permissions)
  for (const perm of permissions) {
    if (manager.checkAccessTokenSync(ctx.applicationInfo.accessTokenId, perm) !== 0) throw new Error('需要系统通讯录读写权限及签名授权')
  }
  const groups = (await contact.queryGroups(ctx)).filter((g: contact.Group) => g.title === GROUP_TITLE)
  if (groups.length !== 1 || !groups[0].groupId) throw new Error('请先在系统联系人中建立唯一的「' + GROUP_TITLE + '」分组，首次绑定须为空')
  return new SystemGroup(ctx, groups[0].groupId, check)
}
