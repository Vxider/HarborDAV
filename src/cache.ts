import type { Book, Item } from './model'

// The platform supplies an OS-encrypted RDB. No plaintext filesystem fallback.
export interface CacheDB {
  execute(sql: string, args: string[]): void
  values(sql: string, args: string[]): string[]
  atomic(work: () => void): void
}
export class Cache {
  constructor(private db: CacheDB) {}
  private read(scope: string, id: string): string | undefined {
    const chunks = this.db.values('SELECT payload FROM blocks WHERE scope=? AND id=? ORDER BY seq', [
      scope,
      id
    ])
    return chunks.length ? chunks.join('') : undefined
  }
  private write(scope: string, id: string, raw: string) {
    this.db.execute('DELETE FROM blocks WHERE scope=? AND id=?', [scope, id])
    // Keep each row well below the ResultSet window even for large portraits.
    let start = 0,
      seq = 0
    while (start < raw.length) {
      let end = Math.min(start + 65536, raw.length)
      if (end < raw.length && /[\uD800-\uDBFF]/.test(raw[end - 1])) end--
      this.db.execute('INSERT INTO blocks(scope,id,seq,payload) VALUES(?,?,?,?)', [
        scope,
        id,
        String(seq++),
        raw.slice(start, end)
      ])
      start = end
    }
  }
  get(id: string) {
    return this.read('state', id)
  }
  memberRecords(): Map<string, string> {
    const ids = this.db.values("SELECT id FROM blocks WHERE scope='state' AND id LIKE 'member:%' AND seq=0", [])
    return new Map(ids.map(id => [id, this.get(id)!]))
  }
  set(id: string, raw: string) {
    this.db.atomic(() => this.write('state', id, raw))
  }
  drop(id: string) {
    this.db.execute("DELETE FROM blocks WHERE scope='state' AND id=?", [id])
  }
  private scope(user: string, book: Book) {
    if (!user.trim() || !book.contacts) throw Error('缺少通讯录身份')
    return JSON.stringify([user.trim().toLowerCase(), book.url])
  }
  load(user: string, book: Book): Item[] {
    const scope = this.scope(user, book)
    const ids = this.db.values('SELECT id FROM blocks WHERE scope=? AND seq=0', [scope])
    return ids.map((id) => {
      const item = JSON.parse(this.read(scope, id)!) as Item
      if (item.url !== id || !id.startsWith(book.url) || !item.etag || !item.body)
        throw Error('通讯录缓存校验失败')
      return item
    })
  }
  replace(user: string, book: Book, old: Item[], items: Item[]) {
    const scope = this.scope(user, book)
    const versions = new Map(old.map((i) => [i.url, i.etag]))
    this.db.atomic(() => {
      for (const i of items) {
        if (!i.url.startsWith(book.url) || !i.etag || !i.body) throw Error('拒绝跨账户缓存')
        if (i.etag !== versions.get(i.url)) this.write(scope, i.url, JSON.stringify(i))
        versions.delete(i.url)
      }
      for (const url of versions.keys())
        this.db.execute('DELETE FROM blocks WHERE scope=? AND id=?', [scope, url])
      this.write('state', 'contacts', JSON.stringify({ user, book, time: Date.now() }))
    })
  }
  clearContacts() {
    this.db.atomic(() =>
      this.db.execute(
        "DELETE FROM blocks WHERE scope<>'state' OR id LIKE 'member:%' OR id LIKE 'pending:%' OR id LIKE 'auto-fill:%' OR id IN ('contacts','background','group')",
        []
      )
    )
  }
}
