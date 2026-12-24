<p align="center">
  <img src="AppScope/resources/base/media/harbor_calendar.png" width="88" height="88" alt="HarborDAV">
</p>

<h1 align="center">HarborDAV</h1>

<p align="center">
  让鸿蒙系统日历显示独立的 iCloud 日历，在系统联系人分组中编辑 iCloud 名片。
</p>

<p align="center">
  <strong>开发预览版 0.2.0</strong> · HarmonyOS 6.0.3（API 23）及以上 · ArkTS / ArkUI
</p>

<p align="center">
  <a href="#试用指南">试用指南</a> ·
  <a href="#日历权限">日历权限</a> ·
  <a href="#数据与隐私">数据与隐私</a> ·
  <a href="#开发与测试">开发与测试</a> ·
  <a href="https://github.com/Vxider/HarborDAV/issues">问题反馈</a>
</p>

HarborDAV 是一款鸿蒙原生客户端，通过 CalDAV 和 CardDAV 直连 iCloud。无需安卓兼容环境，也无需自行部署服务器。

> [!IMPORTANT]
> 目前仅提供源码，需自行构建和签名。协议层已通过模拟测试，商用 HarmonyOS 构建、真机账户行为和真实 iCloud 同步仍待验证。**保存和删除操作会修改云端数据**，请先用测试账户和空白日历试用。

## 数据会出现在哪里？

| 数据 | 在鸿蒙设备上 | 如何同步 |
| --- | --- | --- |
| iCloud 日历 | 在系统日历中为每本选中的可写日历创建独立账户，例如「iCloud · 工作」 | 从 iCloud 拉取日程。可在 HarborDAV 新建日程，或在系统日历中修改已同步的普通日程后回写 |
| iCloud 联系人 | HarborDAV 内只读。可选择导入到系统联系人分组 `HarborDAV · iCloud` | 在系统联系人中编辑已关联名片，下次同步回写 iCloud。云端新增和修改会同步到分组 |
| 本机和华为云 | 不向默认日历写入。联系人分组只标记来源，成员仍是系统联系人 | 华为云可能同步这些联系人。其他联系人不会因手动加入分组而上传到 iCloud |

**同步时机**　支持手动刷新和回到前台刷新（间隔超过 30 秒）。可选「开启后台同步」，由系统在有网络时按约两小时的周期调度。省电策略、运行配额和网络状态可能导致延迟或中断，不提供实时推送。一次登录一个 Apple 账户，自动刷新上次选择的一本日历和一本通讯录。

**格式限制**　支持普通定时日程、全天日程和部分简单重复规则。复杂重复、单次例外、使用 `DURATION` 的日程以及会议邀请的回写可能跳过。名片支持姓名、昵称、公司、职位、生日、备注、网址、多组地址、全部电话和邮箱及其标签（含短信号码）。不读取邮件、短信或 iMessage 正文。回写时尽量保留未编辑的 vCard 字段。系统可能会规范化标签、地址和日期。

**头像**　从 iCloud 读取内嵌 JPEG、PNG、GIF 或 WebP，Base64 上限 8 MiB。写入系统时缩放到最长边 512 像素以内。不会请求外部图片地址，也不会把系统头像上传。云端移除头像后，系统可能保留旧图。

## 试用指南

### 1. 构建并安装

准备支持 HarmonyOS API 23 的 DevEco Studio、华为开发者调试签名和已启用开发者模式的设备。

```sh
git clone https://github.com/Vxider/HarborDAV.git
cd HarborDAV
```

用 DevEco Studio 打开包含 `build-profile.json5` 的项目根目录。在 **Project Structure → Signing Configs** 配置自己的调试签名，连接已登记的设备，选择 `entry` 运行。默认包名为 `com.vxider.harbordav`。

仓库已包含协议层 JavaScript 和类型声明。首次导入工程可跳过 Node.js 构建步骤。

### 2. 连接 iCloud

1. 开启 Apple 账户双重认证，在 [Apple 账户网站](https://account.apple.com/) 的「登录和安全」中为 HarborDAV [生成 App 专用密码](https://support.apple.com/zh-cn/102654)。
2. 在手机上输入 Apple 账户邮箱和专用密码。请勿输入账户主密码。
3. 根据 iCloud 账户所属地区设置「中国大陆 iCloud 通讯录」，然后点「发现日历与通讯录」。该开关只影响通讯录的服务发现地址。

| 服务 | 发现地址 |
| --- | --- |
| 日历 | `caldav.icloud.com` |
| 中国大陆通讯录 | `contacts.icloud.com.cn` |
| 其他地区通讯录 | `contacts.icloud.com` |

### 3. 验证第一条日程

1. 在 Apple 设备的 iCloud 下创建空白日历 `HarborDAV 测试`，添加一条普通日程。
2. 在 HarborDAV 中为该日历点「启用同步」，授予日历权限。检查系统日历中是否出现独立的「iCloud · HarborDAV 测试」账户和这条日程。
3. 在系统日历中修改该日程的标题，回到 HarborDAV 点「立即同步」，在 Apple 设备上核对修改。
4. 用「＋ 新建 iCloud 日程」测试新建。应用先写入 iCloud，再把日程同步到对应的独立账户。

如果系统中没有出现独立账户，请暂停测试，避免把日程保存到「本机」。通讯录可单独点「打开或刷新」，用测试名片验证。更多场景见[真机验收清单](docs/device.md)。

### 4. 验证联系人双向更新

1. 先在 iCloud 测试账户准备一张带头像、两个号码和不同标签的名片。首次启用会导入所选通讯录，请先备份。
2. 在华为系统联系人中手动创建唯一的空分组 **`HarborDAV · iCloud`**，中点两侧各一个空格。API 23 公开接口未提供创建分组或指定独立联系人账户的能力。设备若无法建立空分组，可使用应用内只读预览。
3. 在 HarborDAV 选择可写通讯录，点「打开或刷新」→「启用本机分组双向同步」，授予联系人读写权限。检查系统分组里的名片。
4. 在系统联系人中修改第二个号码和备注，回到 HarborDAV 点「立即同步」，在 Apple 端核对。再从 Apple 端修改地址，验证反向更新。
5. 验证通过后按需开启后台同步。暂停分组同步会保留成员和原绑定，恢复时请使用相同账户、通讯录和分组。

默认构建声明受限的 `READ_CONTACTS` 和 `WRITE_CONTACTS`，需匹配的签名授权及用户许可。没有相应签名时，可在构建前运行 `node tools/permissions.mjs basic --private`，只使用应用内通讯录。只读来源诊断见[真机验收清单](docs/device.md#只读来源诊断)。

## 日历权限

**为什么在系统日历里新建的日程没有上传？** 默认的基础权限只允许 HarborDAV 访问自己写入的日程。即使选中了同一本日历，系统应用创建的日程也可能不可见。基础版建议从 HarborDAV 新建。

| 构建模式 | 权限 | 范围 |
| --- | --- | --- |
| `basic`（默认） | `READ_CALENDAR`、`WRITE_CALENDAR` | 同步 HarborDAV 写入的日程 |
| `full` | `READ_WHOLE_CALENDAR`、`WRITE_WHOLE_CALENDAR` | 用于同步从系统日历直接新建的日程。程序仍只处理绑定账户中的事件 |

完整模式需要与包名对应的受限权限授权、匹配的签名和用户授权。系统是否允许直接在第三方账户下新建日程，还需在目标设备上验证。

<details>
<summary>开发者如何切换权限模式</summary>

运行以下命令之一，然后重新构建并签名。脚本会修改 `module.json5` 和 `Mode.ets`，不会授予系统权限。

```sh
# 切换到完整权限模式
node tools/permissions.mjs full

# 恢复基础权限模式
node tools/permissions.mjs basic
```

从完整模式切回基础模式后，系统创建的部分日程可能变得不可见。请勿确认删除这些日程。

</details>

## 数据与隐私

- **登录凭据**由鸿蒙 Asset Store Kit 保存，禁止跨设备同步。默认仅在解锁时可用。开启后台同步后，重启首次解锁即可在后续锁屏时使用专用密码。应用通过 HTTPS 直连 iCloud。
- **应用缓存**使用系统加密关系数据库（S3），保存原始名片、头像、映射、同步状态和日历记录。升级时先迁移并核对旧日历 JSON，再移除原文件。数据库打开失败时停止同步。
- **系统副本**由系统管理，不受应用缓存加密范围保护。开启分组后，应用查询系统联系人的分组归属，再读取目标组成员详情。分组不能阻止华为云备份或同步。
- **退出账户**会停止后台任务，清除登录凭据、联系人缓存和分组映射，保留系统联系人、独立日历和加密日历记录。重新绑定需要空组，旧副本不会自动认领，请先核对备份以免重复导入。可在 Apple 账户网站撤销专用密码。

### 删除和冲突如何处理？

| 情况 | HarborDAV 的处理方式 |
| --- | --- |
| 系统中读不到已同步日程 | 列出待确认项。只有逐条确认并重新核对云端版本后，才会删除 iCloud 日程 |
| iCloud 日程消失 | 检查远端索引，再单独请求资源。确认返回 404 或 410 且本地未修改后，才移除系统副本 |
| 同一日程两端都有修改且内容不同 | 保留两端内容并报告冲突。暂未提供自动合并界面 |
| 两端都修改同一张名片 | 报告冲突，使用 ETag 条件写入防止覆盖。暂不提供自动合并 |
| 本机新建、移出分组、删除名片，或云端删除名片 | 不自动上传未关联名片，不联动删除另一端的联系人 |
| 导入中断，无法确认系统是否已写入 | 暂停该名片的重复导入并计入冲突，请核对系统副本 |

## 开发与测试

使用 Node.js 22.13+ 或 24 LTS（测试使用内置 node:sqlite）即可运行模拟测试，无需 Apple 账户、手机或签名证书。

```sh
npm ci
npm test
```

`npm test` 会重新构建协议层，再运行[同步测试](tests/sync.test.mjs)和[分组与缓存测试](tests/group.test.mjs)，覆盖账户隔离、服务发现、版本冲突、删除保护和网络中断恢复。只需重新生成协议层时运行 `npm run build:core`。请修改 `src/` 下的源文件，避免直接编辑 `entry/src/main/ets/core/` 中的生成文件。

<details>
<summary>使用 OpenHarmony API 23 SDK 运行静态检查</summary>

将路径替换为 OpenHarmony 6.1 SDK 中包含 `api`、`kits` 和 `build-tools` 的 `ets` 目录。

```sh
node tools/check-ets.mjs /path/to/sdk/ets
node tools/check-sdk.mjs /path/to/sdk/ets
```

第一条命令检查 ArkTS 语法和类型，第二条命令单独核对平台层接口。两者均不生成 HAP。签名安装与设备行为请按[真机验收清单](docs/device.md)验证。

</details>

| 代码入口 | 职责 |
| --- | --- |
| [src/dav.ts](src/dav.ts) | 服务发现、ETag 索引、批量读取和条件写入 |
| [src/formats.ts](src/formats.ts) | iCalendar 和 vCard 解析、序列化 |
| [src/index.ts](src/index.ts) | 账户绑定、双向同步、冲突与删除保护 |
| [src/group.ts](src/group.ts) | 分组绑定、名片回写和冲突检测 |
| [src/cache.ts](src/cache.ts) | 分块存储和事务更新 |
| [platform/](entry/src/main/ets/platform) | 系统日历、网络请求、安全存储和权限模式 |
| [Index.ets](entry/src/main/ets/pages/Index.ets) | 登录、日历管理和联系人只读预览 |

## 问题反馈

欢迎在 [GitHub Issues](https://github.com/Vxider/HarborDAV/issues) 提交可复现的问题。请注明系统版本、构建模式、iCloud 账户地区、复现步骤、预期结果和实际结果。

**Issue 内容公开可见。** 请勿上传密码、授权头、真实日历地址、通讯录、同步记录或未脱敏的截图。请用虚构数据复现问题。提交代码时请排除个人签名配置、证书和密钥。

## 许可与归属

HarborDAV 是独立项目，与 Apple、华为及 DAVx⁵、SyncCalendar 均无官方关联。项目未使用 DAVx⁵ 或 SyncCalendar 的代码和品牌素材。

原创代码与图标保留所有权利。源码公开供查阅，当前未授予额外的开源许可。第三方代码按各自许可证授权，完整文本见[第三方许可声明](entry/src/main/resources/rawfile/THIRD_PARTY_NOTICES.txt)。

| 随应用分发的代码 | 版本 | 许可 |
| --- | --- | --- |
| [saxes](https://github.com/lddubeau/saxes) | 6.0.0 | ISC |
| [xmlchars](https://github.com/lddubeau/xmlchars) | 2.2.0 | MIT |
| [esbuild](https://github.com/evanw/esbuild) 生成的运行时辅助代码 | 0.27.4 | MIT |
