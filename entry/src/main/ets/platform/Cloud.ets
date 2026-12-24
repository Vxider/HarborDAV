import { http } from '@kit.NetworkKit'
import { util } from '@kit.ArkTS'
import { asset } from '@kit.AssetStoreKit'
import { BusinessError } from '@kit.BasicServicesKit'
import { Reply, Transport } from '../core/index'

export interface Login {
  user: string
  password: string
  china: boolean
  calendarUrl?: string
  contactUrl?: string
  groupUrl?: string
  background?: boolean
  intervalMinutes?: number
}

function aliasMap(): asset.AssetMap {
  const record: asset.AssetMap = new Map()
  record.set(asset.Tag.ALIAS, util.TextEncoder.create().encodeInto('HarborDAV.login.v1'))
  return record
}

export async function remember(login: Login): Promise<void> {
  const record = aliasMap()
  record.set(asset.Tag.SECRET, util.TextEncoder.create().encodeInto(JSON.stringify(login)))
  record.set(asset.Tag.ACCESSIBILITY, login.background ? asset.Accessibility.DEVICE_FIRST_UNLOCKED : asset.Accessibility.DEVICE_UNLOCKED)
  record.set(asset.Tag.SYNC_TYPE, asset.SyncType.NEVER)
  record.set(asset.Tag.CONFLICT_RESOLUTION, asset.ConflictResolution.OVERWRITE)
  await asset.add(record)
}

export async function recall(): Promise<Login | undefined> {
  const query = aliasMap()
  query.set(asset.Tag.RETURN_TYPE, asset.ReturnType.ALL)
  try {
    const records = await asset.query(query)
    if (records.length === 0) return undefined
    const data = records[0].get(asset.Tag.SECRET) as Uint8Array
    return JSON.parse(util.TextDecoder.create().decodeToString(data)) as Login
  } catch (e) {
    if ((e as BusinessError).code === asset.ErrorCode.NOT_FOUND) return undefined
    throw new Error('无法读取安全存储，请先解锁设备')
  }
}

export async function forget(): Promise<void> {
  try {
    await asset.remove(aliasMap())
  } catch (e) {
    if ((e as BusinessError).code !== asset.ErrorCode.NOT_FOUND) throw new Error('未能移除安全凭据')
  }
}

function header(headers: Object, field: string): string {
  const record = headers as Record<string,string>
  for (const name of Object.keys(record)) {
    if (name.toLowerCase() === field) return String(record[name])
  }
  return ''
}

export class AppleWire implements Transport {
  private auth: string
  private stopped: boolean = false
  private request?: http.HttpRequest
  cancel(): void {
    this.stopped = true
    this.request?.destroy()
    this.request = undefined
  }
  ensureActive(): void {
    if (this.stopped) throw new Error('同步已停止')
  }
  constructor(login: Login) {
    const bytes = util.TextEncoder.create().encodeInto(login.user + ':' + login.password)
    this.auth = 'Basic ' + new util.Base64Helper().encodeToStringSync(bytes)
  }

  async send(url: string, method: string, depth: string, body: string, match: string, mime: string): Promise<Reply> {
    this.ensureActive()
    const headers: Record<string,string> = { 'Authorization': this.auth, 'Accept': '*/*' }
    if (depth) headers['Depth'] = depth
    if (match) headers[match === '*' ? 'If-None-Match' : 'If-Match'] = match
    if (body) headers['Content-Type'] = mime
    const options: http.HttpRequestOptions = {
      customMethod: method, header: headers, usingCache: false, maxRedirects: 0,
      connectTimeout: 15000, readTimeout: 45000, maxLimit: 33554432,
      expectDataType: http.HttpDataType.STRING
    }
    if (body) options.extraData = body
    const client = http.createHttp()
    this.request = client
    let redirect = ''
    client.on('headersReceive', (h: Object) => { redirect = header(h, 'location') })
    try {
      const response = await client.request(url, options)
      return { status: response.responseCode, text: response.result as string,
        etag: header(response.header, 'etag'), location: header(response.header, 'location') }
    } catch (e) {
      const code = (e as BusinessError).code
      if (code === 2300047 && redirect && method === 'PROPFIND') {
        return { status: 302, location: redirect, text: '', etag: '' }
      }
      throw new Error('连接 iCloud 失败，网络错误 ' + code)
    } finally {
      if (this.request) client.destroy()
      this.request = undefined
    }
  }
}
