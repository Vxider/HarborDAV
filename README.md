<p align="center">
  <img src="AppScope/resources/base/media/harbor.svg" width="88" height="88" alt="HarborDAV">
</p>

<h1 align="center">HarborDAV</h1>

<p align="center">
  让鸿蒙系统日历显示独立的 iCloud 日历，在应用内单独管理 iCloud 联系人。
</p>

<p align="center">
  <strong>开发预览版 0.1.0</strong> · HarmonyOS 6.0.3（API 23）及以上 · ArkTS / ArkUI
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
| iCloud 联系人 | 仅在 HarborDAV 的独立通讯录中显示 | 从 iCloud 读取，支持搜索、新建、编辑和删除。保存时直接写回 iCloud |
| 本机和华为云数据 | 保持原有账户归属 | 不向默认日历写入日程，默认构建不申请系统联系人权限，不参与来电识别 |

**同步时机**　可手动刷新，也可在距上次操作超过 30 秒后回到前台触发刷新。当前一次登录一个 Apple 账户，自动恢复上次选择的一本日历和一本通讯录。其他日历需要手动切换，暂不支持后台定时或推送同步。

**格式限制**　支持普通定时日程、全天日程和部分简单重复规则。复杂重复、单次例外、使用 `DURATION` 的日程以及会议邀请的回写可能跳过。联系人支持显示名、姓、名、公司、多个电话和邮箱。编辑时保留原有标签、照片和部门等字段。显示名和结构化姓名可分别修改，Apple 客户端可能优先显示姓和名。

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

打开测试通讯录，在 Apple 端给一张测试名片添加第二个号码。回到 HarborDAV 点「打开或刷新」，搜索第二个号码，编辑后保存，再在 Apple 端核对。搜索支持公司、全部邮箱和号码，会忽略电话号码中的空格与连字符。

- 清空某一行并保存会移除该号码或邮箱，其余项目保留原有标签。新增项使用默认类型。
- 如提示云端已更新，请先记下当前修改，返回列表刷新后重新编辑。若云端已确认提交但刷新失败，只需刷新列表。
- 日历权限被拒绝时仍可单独刷新通讯录。默认构建不读写系统联系人。开发者可按[只读来源诊断步骤](docs/device.md#只读来源诊断)检查设备上的联系人来源。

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

- **登录凭据**由鸿蒙 Asset Store Kit 保存，仅在设备解锁时可用，禁止跨设备同步。应用通过 HTTPS 直接访问 iCloud。
- **日历副本**保存在系统的独立账户中。应用沙箱另有 JSON 同步记录，包含标题、时间、地点、备注和资源 URL，依赖系统沙箱保护，未额外加密。
- **联系人**在打开通讯录时从 iCloud 加载，不保存本地联系人文件。编辑需联网，暂不支持离线修改队列。
- **退出账户**时点「退出并移除凭据」。系统日历副本和同步记录会保留。如需撤销访问，可在 Apple 账户网站删除对应的 App 专用密码。

### 删除和冲突如何处理？

| 情况 | HarborDAV 的处理方式 |
| --- | --- |
| 系统中读不到已同步日程 | 列出待确认项。只有逐条确认并重新核对云端版本后，才会删除 iCloud 日程 |
| iCloud 日程消失 | 检查远端索引，再单独请求资源。确认返回 404 或 410 且本地未修改后，才移除系统副本 |
| 同一日程两端都有修改且内容不同 | 保留两端内容并报告冲突。暂未提供自动合并界面 |
| 编辑期间云端联系人已更新 | 拒绝用旧版本覆盖云端更改，需刷新后重新编辑。删除联系人需要二次确认 |

## 开发与测试

使用 Node.js 22 或更新版本即可运行模拟测试，无需 Apple 账户、手机或签名证书。

```sh
npm ci
npm test
```

`npm test` 会重新构建协议层，再运行[同步测试](tests/sync.test.mjs)，覆盖账户隔离、服务发现、版本冲突、删除保护和网络中断恢复。只需重新生成协议层时运行 `npm run build:core`。请修改 `src/` 下的源文件，避免直接编辑 `entry/src/main/ets/core/` 中的生成文件。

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
| [platform/](entry/src/main/ets/platform) | 系统日历、网络请求、安全存储和权限模式 |
| [Index.ets](entry/src/main/ets/pages/Index.ets) | 登录、日历管理和联系人编辑界面 |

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
