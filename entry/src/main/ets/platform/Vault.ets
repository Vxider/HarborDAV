import { common } from '@kit.AbilityKit'
import { relationalStore } from '@kit.ArkData'
import { fileIo as fs } from '@kit.CoreFileKit'
import { Cache, CacheDB, Snapshot } from '../core/index'

class Database implements CacheDB {
  private store: relationalStore.RdbStore
  constructor(store: relationalStore.RdbStore) { this.store = store }
  execute(sql: string, args: string[]): void { this.store.executeSync(sql, args) }
  values(sql: string, args: string[]): string[] {
    const cursor = this.store.querySqlSync(sql, args)
    const values: string[] = []
    try {
      while (cursor.goToNextRow()) values.push(cursor.getString(0))
      if (values.length !== cursor.rowCount) throw new Error('缓存读取不完整')
      return values
    } finally { cursor.close() }
  }
  atomic(work: () => void): void {
    this.store.beginTransaction()
    try { work(); this.store.commit() }
    catch (e) { this.store.rollBack(); throw new Error('加密缓存写入失败，已回滚') }
  }
}

function migrate(dir: string, cache: Cache): void {
  for (const name of fs.listFileSync(dir)) {
    if (!/^cal-\d+\.json(\.tmp)?$/.test(name)) continue
    const path = dir + '/' + name
    const value = fs.readTextSync(path)
    const key = 'legacy:' + name
    if (!name.endsWith('.tmp')) {
      const state = JSON.parse(value) as Snapshot
      if (name !== 'cal-' + state.calendarId + '.json' || !state.key || !Array.isArray(state.links)) {
        throw new Error('旧版日历记录无效，已暂停迁移')
      }
    }
    cache.set(key, value || ' ')
    if (cache.get(key) !== (value || ' ')) throw new Error('日历缓存迁移校验失败')
    fs.unlinkSync(path)
  }
}

let vault: Cache | undefined
export async function openVault(ctx: common.Context): Promise<Cache> {
  if (vault) return vault
  const config: relationalStore.StoreConfig = {
    name: 'HarborDAVSecure.db', encrypt: true, securityLevel: relationalStore.SecurityLevel.S3
  }
  const store = await relationalStore.getRdbStore(ctx, config)
  await store.executeSql('CREATE TABLE IF NOT EXISTS blocks(scope TEXT,id TEXT,seq INTEGER,payload TEXT NOT NULL,PRIMARY KEY(scope,id,seq))')
  const cache = new Cache(new Database(store))
  migrate(ctx.filesDir, cache)
  vault = cache
  return cache
}

let active = false
export async function exclusive(ctx: common.Context, work: () => Promise<void>): Promise<void> {
  if (active) throw new Error('同步正在进行，请稍后重试')
  const lock = fs.openSync(ctx.filesDir + '/sync.lock', fs.OpenMode.CREATE | fs.OpenMode.READ_WRITE)
  active = true
  try {
    try { lock.tryLock(true) } catch (e) { throw new Error('后台正在同步，请稍后重试') }
    await work()
  } finally { active = false; fs.closeSync(lock) }
}
