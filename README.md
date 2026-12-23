# HarborDAV

面向 HarmonyOS API 23 的原生 iCloud 日历与通讯录客户端。当前为开发预览版，未完成商用 SDK 签名、真机安装和 Apple 账户互操作测试。请先用测试账户或单独的空白日历本验证。

## 账户边界

- 日历只使用 Calendar Kit 的 CalendarType.CALDAV。每本可写日历对应独立账户，显示名为「iCloud · 日历本名」。内部用 Apple 登录邮箱与日历 URL 区分账户，并校验系统 ID。拒绝默认日历、本机账户、只读集合、重复绑定和已有数据却缺少映射的账户。
- 系统中的独立日历是设备副本。应用自己通过 HTTPS 连接 iCloud。系统不会替应用登录 Apple，也不会因为账户类型是 CalDAV 就自动替它同步。不同 ROM 是否允许在该账户下直接新建日程需真机检查。
- 联系人使用应用内独立 CardDAV 通讯录。没有申请系统通讯录权限，没有导入本机、华为云或系统来电识别。每次启动从服务端加载，退出后不保留本地联系人文件。编辑首个电话、邮箱、FN 显示名，保留其他字段。已有结构化姓名 N 不会随 FN 自动拆分改写，部分 Apple 客户端会优先显示 N。
- 同一时间登录一个 Apple 账户。可手动切换日历本和通讯录，自动恢复上一次选择的各一本。回到前台距上次操作超过 30 秒时尝试刷新，也可以手动刷新。目前没有后台定时、推送、离线联系人修改队列或 Web 服务。
- 登录只接受 Apple 账户邮箱与 App 专用密码。使用 Asset Store Kit，限定设备解锁状态、禁止跨设备同步。退出删除登录凭据，保留系统日历副本和应用沙箱内的日历同步记录。该记录是 JSON，含日程标题、时间、备注、地点和资源 URL，依赖系统沙箱保护，没有另行加密。请勿分享设备数据目录。
- 新建或编辑会直接修改 iCloud。云端已删除的事件会在索引缺失并经独立 GET 确认 404 或 410、本地无修改时移除系统副本。系统中缺失的事件仅列为候选，用户逐条确认后才删除云端记录。联系人删除有二次确认。双端同时修改保留两端并报告冲突，尚无合并界面。
- 支持普通定时、全天日程和部分简单重复规则的读取。复杂重复、例外、基于 DURATION 的日程、邀请回写等场景会跳过或限制修改。带未知标识的未关联日程不自动上传。没有完整的 iCalendar 或 vCard 兼容性保证。

## 打开工程

1. 在支持 HarmonyOS API 23 的 DevEco Studio 中打开包含 build-profile.json5 的根目录。工程默认包名为 com.vxider.harbordav。已生成协议层 JS 文件及类型声明，可以直接导入。若 IDE 要求升级工程模型，请按已安装的 DevEco SDK 版本适配。
2. 在 Project Structure → Signing Configs 为自己的开发者账号配置调试签名，连接已登记并启用开发者模式的设备。切勿提交带私有签名配置的 build-profile.json5、证书和密码。
3. 选择 entry 运行。开发预览默认使用基础权限。打开应用后在 [Apple 账户网站](https://account.apple.com/) 的「登录和安全」生成单独的 App 专用密码。仅在手机输入。大陆 iCloud 通讯录开关选择 contacts.icloud.com.cn，关闭使用 contacts.icloud.com，日历从 caldav.icloud.com 发现。
4. 先选测试日历，点击「启用同步」。在系统日历的账户管理中确认「iCloud · 测试日历名」独立存在。应用内的「新建 iCloud 日程」先写服务器，再同步到该账户。打开通讯录单独测试。详见 [真机验收步骤](docs/device.md)。

### 日历权限

| 构建模式 | 权限 | 可用范围 |
| --- | --- | --- |
| basic（默认） | READ_CALENDAR 和 WRITE_CALENDAR | 同步应用自己写入的日程。系统日历中另外新建的日程可能不可见 |
| full | READ_WHOLE_CALENDAR 和 WRITE_WHOLE_CALENDAR | 用于同步系统界面直接新建的日程。需要包名对应的受限权限授权和用户授权。程序仍只读取绑定账户的事件 |

切换模式会更新 module.json5 与 Mode.ets，之后需要重新构建和签名。开关不授予任何系统权限。用同一账户从 full 切回 basic 时可能看不到系统创建的日程，请勿确认这些缺失记录的删除。

```sh
node tools/permissions.mjs full
node tools/permissions.mjs basic
```

## 开发和测试

建议使用 Node.js 22 或更新版本。协议引擎源文件位于 src，应用层位于 entry/src/main/ets。修改协议源码后需重新生成 core 目录，请勿手改生成物。

```sh
npm ci
npm test
npm run build:core
```

若已有 OpenHarmony 6.1 API 23 SDK，传入包含 api、kits、build-tools 的 ets 目录。

```sh
node tools/check-ets.mjs /path/to/sdk/ets
node tools/check-sdk.mjs /path/to/sdk/ets
```

前一个命令使用 ETS loader 的编译器进行语法、类型和 ArkTS 检查，后一个用 TypeScript 单独核对平台层。SDK 警告不视作错误。两者均不产生 HAP。测试使用内存 Calendar Kit 替身和模拟 DAV 报文，无需任何个人凭据。DevEco 构建、签名、权限和真机验证仍需单独完成。

## 代码与依赖

- src/dav.ts 实现 PROPFIND、分片地址发现、ETag 索引、批量 multiget、条件 PUT 和 DELETE。每次检查集合索引，只取新增或变化的资源。
- src/formats.ts 处理受支持的 ICS 和 vCard 子集。src/index.ts 管理同步和账户边界。
- entry/src/main/ets/platform 提供 Calendar Kit、Network Kit、Asset Store Kit 和沙箱文件适配。

## 许可与归属

HarborDAV 独立实现了同步功能，未使用 DAVx⁵ 或 SyncCalendar 的代码及品牌素材。项目与 Apple、华为及上述项目没有官方关联。

原创代码与图标保留所有权利。公开此仓库供查阅，暂未授予额外的开源许可。第三方组件按各自的许可证授权，完整声明见[第三方许可文件](entry/src/main/resources/rawfile/THIRD_PARTY_NOTICES.txt)。

| 随应用分发的代码 | 版本 | 许可 |
| --- | --- | --- |
| [saxes](https://github.com/lddubeau/saxes) | 6.0.0 | ISC |
| [xmlchars](https://github.com/lddubeau/xmlchars) | 2.2.0 | MIT |
| [esbuild](https://github.com/evanw/esbuild) 生成的运行时辅助代码 | 0.27.4 | MIT |
