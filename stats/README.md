# LODA Province Agency App · 中文统计后台

## 本地验收

从 V2 工作区运行 `node scripts/preview-stats.cjs 4392`。访问 [本机预览](http://127.0.0.1:4392/)，核对自己浏览器的配对码。在同一目录运行 `node scripts/preview-stats.cjs --allow 本机配对码`。配对申请 10 分钟后到期，授权会话最长 8 小时。点锁图标可提前退出。仅在可信的管理员电脑运行。能写入该工作区的本机用户能批准配对，也能读取本地快照。

数据来自不入库的 `.local/stats-snapshot.json`。字段 asOf 使用 YYYY-MM-DD，accounts 表示快照时的 Firebase 账号数。days 是按日的数组，每行依次为日期、浏览用户数、会话数、浏览量、下载用户数、发起下载次数、主动登录用户数。all 使用同样顺序但不含日期，必须取自整个期间去重后的 GA4 报表。当前快照只覆盖站点刚开始采集的几天。未知值写 null，不自行按日相加计算用户数。

本地页面没有外部查询，也不接收正式账号令牌。查看演示可预览模拟排行，封面来自本地公开素材。代理活跃度使用示例代号。真实快照不夹入演示排行。CSV 也区分这两种模式。

## 正式接入与维护

仅当用户批准发布后再执行。保留 Firebase Spark、GA4 标准版，不开通付费、Cloud Functions、定时导出或 BigQuery。

1. 使用 puloda126 管理的独立私有 Apps Script。运行 `node scripts/stats-build.cjs`，只把 `.local/stats-app` 中的四个文件放入该私有项目，不能合入共享素材的公开 Web App。脚本属性 STATS_ADMIN 只能是部署者本人经核实的 Google 邮箱。访问权限 MYSELF，执行身份 USER_DEPLOYING。入口和报表查询均核对活动账号和执行账号，缺少身份或没有匹配一律拒绝。禁止公开脚本编辑权限或将账号、报表、密钥写进网站。
2. 由用户完成 Google 授权。核对 GA4 属性 571203934 的时区为 UTC+7，使用只读 Analytics Data API。创建事件范围自定义维度 material_key，采集 V2 的 library_download_item。工作区的打包脚本仅生成已公开素材的编号、类型、标题和封面路径，用来关联榜单。旧记录没有编号，无法回填。批量操作同一素材只计一次，下载行为总数仍使用 asset_download。登录人数只取 library_login 的去重用户，自动恢复会话不计。
3. 使用原项目 loda-province-agency-app。私有脚本以部署者的 OAuth 身份只读查询 agencyDaily 集合，并通过 Identity Toolkit 的 accounts:lookup 查询本期活跃账号的 Google 资料。新增 identitytoolkit 授权范围，由管理员确认授权。不下载密钥，无须修改个人同步数据或放宽 Firestore 规则。
4. 登录或恢复 Google 会话后默认开启活跃统计。关闭选择按账号保存在当前浏览器，退出或刷新后仍生效。游客不记录代理活动。按账号和柬埔寨日序号模 30 轮换，每账号最多 30 个汇总文档。记录当天下载操作数和最近一次参与的访问或下载时间。页面只呈现最近 30 天内的活动，停用后历史文档不会自动物理删除。客户端提交的数量只作趋势参考。管理员报表显示当前 Google 昵称、代号和部分隐藏的邮箱。完整邮箱仅在点击后经管理员验证、报表代号核对和单账号查询返回，30 秒后或离开页面时隐藏。资料不可用时仍可查看代号。CSV、GA4、网站公开目录和活动文档均不包含这些 Google 资料。
5. 验证所有者能访问、其他账号和无痕访客无法访问，再检查游客下载、登录、权限开关、跨日统计、聚合查询与缩略图。发布前运行 `node scripts/check.cjs` 与 `node --test tests/*.test.cjs`。

## 免费额度保护

报表按管理员、日期、区间和板块缓存。每天最多 80 次 GA 报表组合请求，最多 8 次代理活动查询，每次限制 1500 条。触及限制或数据不完整时显示暂不可用。其余用户同步和活跃统计写入共用 Spark 配额，失败后暂停该浏览会话当天的活动上报，不影响下载，不升级付费。

参考 [Apps Script 部署权限](https://developers.google.com/apps-script/manifest/web-app-api-executable)、[GA4 自定义维度](https://developers.google.com/analytics/devguides/reporting/data/v1/api-schema)、[GA4 API 配额](https://developers.google.com/analytics/devguides/reporting/data/v1/quotas)、[Firestore REST 授权](https://firebase.google.com/docs/firestore/use-rest-api) 和 [Firestore 免费配额](https://firebase.google.com/docs/firestore/quotas)。
