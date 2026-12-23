import { common, abilityAccessCtrl, Permissions } from '@kit.AbilityKit'
import { contact } from '@kit.ContactsKit'
import { CONTACT_PROBE } from './Mode'

// Developer-only diagnostic. Never query contact rows, export holder names or request write access.
export async function inspectSources(ctx: common.UIAbilityContext): Promise<string> {
  if (!CONTACT_PROBE) throw new Error('当前构建未启用来源诊断')
  const required: Permissions[] = ['ohos.permission.READ_CONTACTS']
  const auth = await abilityAccessCtrl.createAtManager().requestPermissionsFromUser(ctx, required)
  if (auth.authResults.length !== 1 || auth.authResults[0] !== 0) {
    return '未取得读取权限，未查询系统联系人来源。请检查受限权限签名和用户授权。'
  }
  const holders = await contact.queryHolders(ctx)
  const owned = holders.filter((h: contact.Holder) => h.bundleName === ctx.applicationInfo.name)
  return '系统返回 ' + holders.length + ' 个联系人来源，其中 ' + owned.length +
    ' 个来源的包名与本应用一致。此结果不能证明可向指定来源写入。未读取联系人内容。'
}
