import { SaxesParser } from 'saxes'
import type { Book, Item, Transport, Reply } from './model'

const DAV = 'DAV:'
const CAL = 'urn:ietf:params:xml:ns:caldav'
const APPLE = 'http://apple.com/ns/ical/'
const CARD = 'urn:ietf:params:xml:ns:carddav'
const ns = ' xmlns:d="DAV:" xmlns:c="' + CAL + '" xmlns:a="' + CARD + '"'
const propfind = (fields: string) => '<d:propfind' + ns + '><d:prop>' + fields + '</d:prop></d:propfind>'

// Only service hosts may receive an Apple app-specific password, even after discovery.
function address(base: string, path: string): string {
  if (
    !path ||
    (/^[a-z][a-z0-9+.-]*:/i.test(path) && !path.startsWith('https://')) ||
    /[\s\\#\x00-\x1f]/.test(path) ||
    path.startsWith('//')
  )
    throw Error('无效的 DAV 地址')
  if (/^https:\/\//i.test(path)) path = path.replace(/^(https:\/\/[^/]+):443\//i, '$1/')
  const absolute = path.startsWith('/')
    ? base.split('/').slice(0, 3).join('/') + path
    : path.startsWith('https://')
      ? path
      : base.slice(0, base.lastIndexOf('/') + 1) + path
  if (
    !/^https:\/\/(?:p\d+-)?(?:caldav|contacts|carddav)\.icloud\.com(?:\.cn)?\//i.test(absolute) ||
    /(?:^|\/)(?:\.|%2e){1,2}(?:\/|$)|%2f|%5c/i.test(absolute)
  )
    throw Error('已拒绝非 iCloud 服务地址')
  return absolute
}

function child(book: Book, url: string): string {
  const value = address(book.url, url)
  if (
    !book.url.endsWith('/') ||
    !value.startsWith(book.url) ||
    !/^[^/?]+$/.test(value.slice(book.url.length))
  )
    throw Error('资源不属于所选账户')
  return value
}

class Element {
  text = ''
  nodes: Element[] = []
  attrs: string[] = []
  constructor(
    public name: string,
    public uri: string
  ) {}
  find(name: string, uri = DAV) {
    return this.nodes.find((n) => n.name === name && n.uri === uri)
  }
  all(name: string, uri = DAV) {
    return this.nodes.filter((n) => n.name === name && n.uri === uri)
  }
  value(name: string) {
    return this.find(name)?.text.trim() || ''
  }
}

function multi(xml: string): Element[] {
  const parser = new SaxesParser({ xmlns: true })
  const root = new Element('root', '')
  const stack = [root]
  parser.on('doctype', () => {
    throw Error('DTD')
  })
  parser.on('opentag', (tag) => {
    if (stack.length > 60) throw Error('depth')
    const el = new Element(tag.local, tag.uri)
    el.attrs = Object.values(tag.attributes).map((a) => a.value)
    stack[stack.length - 1].nodes.push(el)
    stack.push(el)
  })
  const append = (s: string) => {
    stack[stack.length - 1].text += s
  }
  parser.on('text', append)
  parser.on('cdata', append)
  parser.on('closetag', () => {
    stack.pop()
  })
  try {
    parser.write(xml).close()
  } catch {
    throw Error('iCloud 响应不是完整的 DAV XML')
  }
  const ms = root.find('multistatus')
  if (!ms || ms.find('error')) throw Error('iCloud 未返回完整列表')
  return ms.all('response').map((row) => {
    const out = new Element('row', DAV)
    const url = row.find('href')
    if (!url?.text.trim() || row.find('status')) throw Error('iCloud 返回部分失败，已停止同步')
    out.nodes.push(url)
    for (const stat of row.all('propstat')) {
      if (/\s200\b/.test(stat.value('status'))) out.nodes.push(...(stat.find('prop')?.nodes || []))
    }
    return out
  })
}
function requireStatus(reply: Reply, codes: number[]) {
  if (codes.includes(reply.status)) return
  if (reply.status === 401) throw Error('请检查 Apple 账户、服务地区和 App 专用密码')
  if (reply.status === 412) throw Error('云端已有更新，未覆盖。请刷新后重试')
  throw Error('iCloud 请求失败（HTTP ' + reply.status + '）')
}

export class Dav {
  constructor(private wire: Transport) {}
  private async request(
    url: string,
    method: string,
    depth = '',
    body = '',
    match = '',
    mime = 'application/xml; charset=utf-8'
  ) {
    let at = address('', url)
    for (let i = 0; i < 5; i++) {
      const reply = await this.wire.send(at, method, depth, body, match, mime)
      if (![301, 302, 307, 308].includes(reply.status)) return { at, reply }
      if (method !== 'PROPFIND') throw Error('资源已迁移，请重新发现账户')
      at = address(at, reply.location)
    }
    throw Error('iCloud 重定向次数过多')
  }
  private async props(url: string, fields: string, depth = '0') {
    const { at, reply } = await this.request(url, 'PROPFIND', depth, propfind(fields))
    requireStatus(reply, [207])
    return { at, rows: multi(reply.text) }
  }
  async discover(contacts: boolean, china: boolean): Promise<Book[]> {
    const start = contacts
      ? china
        ? 'https://contacts.icloud.com.cn/'
        : 'https://contacts.icloud.com/'
      : 'https://caldav.icloud.com/'
    const uri = contacts ? CARD : CAL
    const home = contacts ? 'addressbook-home-set' : 'calendar-home-set'
    const prop = contacts ? '<a:addressbook-home-set/>' : '<c:calendar-home-set/>'
    let res = await this.props(start, '<d:current-user-principal/>' + prop)
    if (!res.rows[0]?.find(home, uri)) {
      const href = res.rows[0]?.find('current-user-principal')?.value('href')
      if (!href) throw Error('未找到 Apple 账户入口')
      res = await this.props(address(res.at, href), prop)
    }
    const href = res.rows[0]?.find(home, uri)?.value('href')
    if (!href) throw Error('账户没有对应的 DAV 服务')
    const list = await this.props(
      address(res.at, href),
      '<d:resourcetype/><d:displayname/><d:current-user-privilege-set/><c:supported-calendar-component-set/>' +
        (contacts ? '' : '<ic:calendar-color xmlns:ic="' + APPLE + '"/>'),
      '1'
    )
    const books: Book[] = []
    for (const entry of list.rows) {
      if (!entry.find('resourcetype')?.find(contacts ? 'addressbook' : 'calendar', uri)) continue
      const comps = entry.find('supported-calendar-component-set', CAL)
      if (!contacts && comps && !comps.all('comp', CAL).some((c) => c.attrs.includes('VEVENT'))) continue
      const rights = entry.find('current-user-privilege-set')
      const readOnly =
        !!rights &&
        !rights.all('privilege').some((p) => p.find('all') || p.find('write') || p.find('write-content'))
      const url = address(list.at, entry.value('href')).replace(/\/?$/, '/')
      if (!books.some((b) => b.url === url)) {
        const book: Book = {
          url,
          title: entry.value('displayname') || (contacts ? '通讯录' : '日历'),
          contacts,
          readOnly
        }
        const color = entry.find('calendar-color', APPLE)?.text.trim()
        if (!contacts && color && /^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(color)) book.color = color.slice(0, 7)
        books.push(book)
      }
    }
    if (!books.length) throw Error('未发现可用的日历或通讯录')
    return books
  }
  async index(book: Book): Promise<Map<string, string>> {
    const { at, rows } = await this.props(book.url, '<d:resourcetype/><d:getetag/>', '1')
    if (at !== book.url) throw Error('地址已变更，请重新发现账户')
    const entries = new Map<string, string>()
    let found = false
    for (const row of rows) {
      const url = address(at, row.value('href'))
      if (url.replace(/\/?$/, '/') === at) {
        found = true
        continue
      }
      if (row.find('resourcetype')?.find('collection')) continue
      const tag = row.value('getetag')
      if (!tag || tag === '*' || entries.has(url)) throw Error('云端列表缺失版本或有重复，已停止')
      entries.set(child(book, url), tag)
    }
    if (!found) throw Error('云端未确认所选集合，已停止')
    return entries
  }
  async fetch(book: Book, urls: string[]): Promise<Item[]> {
    const result: Item[] = []
    const prefix = book.contacts ? 'a:addressbook' : 'c:calendar'
    const data = book.contacts ? 'address-data' : 'calendar-data'
    const field = book.contacts ? '<a:address-data/>' : '<c:calendar-data/>'
    for (let i = 0; i < urls.length; i += 30) {
      const batch = urls.slice(i, i + 30)
      const hrefs = batch
        .map(
          (u) =>
            '<d:href>' +
            child(book, u)
              .replace(/^https:\/\/[^/]+/, '')
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;') +
            '</d:href>'
        )
        .join('')
      const xml =
        '<' +
        prefix +
        '-multiget' +
        ns +
        '><d:prop><d:getetag/>' +
        field +
        '</d:prop>' +
        hrefs +
        '</' +
        prefix +
        '-multiget>'
      const { reply } = await this.request(book.url, 'REPORT', '1', xml)
      requireStatus(reply, [207])
      const need = new Set(batch)
      for (const row of multi(reply.text)) {
        const url = child(book, row.value('href'))
        const body = row.find(data, book.contacts ? CARD : CAL)?.text
        const etag = row.value('getetag')
        if (!need.delete(url) || !body || !etag || etag === '*') throw Error('资源响应不完整')
        result.push({ url, etag, body })
      }
      if (need.size) throw Error('服务器未返回所有请求的资源')
    }
    return result
  }
  async gone(book: Book, url: string): Promise<boolean> {
    const { reply } = await this.request(child(book, url), 'GET')
    return reply.status === 404 || reply.status === 410
  }
  async write(book: Book, url: string, etag: string, body: string): Promise<string> {
    if (book.readOnly || !/^(?:\*|"[^"\r\n]+")$/.test(etag) || (!body && etag === '*'))
      throw Error('只读资源或没有可靠的版本，无法提交')
    const mime = book.contacts ? 'text/vcard; charset=utf-8' : 'text/calendar; charset=utf-8'
    const { reply } = await this.request(child(book, url), body ? 'PUT' : 'DELETE', '', body, etag, mime)
    requireStatus(reply, [200, 201, 204])
    return reply.etag
  }
}
