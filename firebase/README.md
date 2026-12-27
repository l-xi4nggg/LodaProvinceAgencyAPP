# 素材库 V2 的 Google 登录和同步

正式站 V2 与本地预览使用同一个 Firebase 项目 [loda-province-agency-app](https://console.firebase.google.com/project/loda-province-agency-app/overview)，由 puloda126 管理，保持 Spark 免费方案。Hosting 仅用于已公开的普通视频，发布时只部署 Hosting，操作见[素材发布说明](../scripts/pages-images.md)。不启用短信、Cloud Functions、付费备份或 Cloud Storage。旧版入口已转到 V2。

## 本机预览

沿用 [4390 本地预览](http://127.0.0.1:4390/?version=v2)。若未启动，在 V2 工作区运行 `node scripts/preview-v2.cjs 4390`。不要停止 4173。Google 登录允许 localhost、127.0.0.1 及正式站 l-xi4nggg.github.io。测试时请留意使用真实账号登录会同步到同一云端。

游客打开页面不会初始化 Firebase。用户从「我的」选择登录，或已经登录的用户恢复会话时，才加载官方 Web SDK。身份验证由 Google 弹窗处理。配置仅包含 [Firebase Web 客户端公开标识](https://firebase.google.com/docs/projects/api-keys)。不得写入 OAuth 私密凭据、服务账号密钥或用户密码。

## 数据和权限

- Cloud Firestore Standard 默认库位于新加坡 asia-southeast1。控制台的 [访问规则](https://console.firebase.google.com/project/loda-province-agency-app/firestore/databases/-default-/security/rules) 对应本目录 firestore.rules。只允许 Google 登录的用户读写自己 UID 下的 state。匿名、其他账号、任意其他路径及删除操作均不允许。
- 每个账号有 64 个固定分区，文档路径为 `users/{uid}/state/v1-00` 至 `v1-3f`。文档只含版本号 v、服务器时间 at 和最多 65,536 字符的 payload。规则验证外层、身份和长度，前端校验每条记录的字段、类型、时间与素材编号。此数据只能作用户个人标记，不作为任何管理权限的依据。
- 首次及手动同步按服务器时间和文档 ID 分页，每页最多 32 份。后续读增量。变更按分区用事务合并，每批最多 8 份。字段操作按设备时间与操作 ID 决定先后，取消和撤销保存空标记。设备时钟偏差可能影响同一字段冲突时的先后次序。
- 登录后同步收藏、按文件及版本记录的下载和组图进度、发布标记、已查看和已复制的版本、常用网点、播放进度、访问窗口以及用户设置的语言和主题。显式链接中的语言和主题优先。只存引用和状态，不传文件、姓名、头像、邮箱、电话、完整搜索词和文案原文。Google 登录资料仅由身份验证组件处理，不传入 GA4。
- 游客数据仅在选择「合并本机记录」时导入，游客原件保留。退出时清理本机该账号已同步的缓存，仅待发送操作留在该 UID 下，下次同账号登录继续。断网或达到额度时退避重试。超过 [Spark 免费配额](https://firebase.google.com/docs/firestore/quotas) 时保留本机操作，不升级计费。
- 运行 `node scripts/check.cjs` 和 `node --test tests/*.test.cjs`。本机模拟与控制台 Rules Playground 检查不能替代两台设备或两个独立浏览器登录同一真实账号的读写验证。真实账号选择及同意授权由用户自行完成。
