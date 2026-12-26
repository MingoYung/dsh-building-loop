# Building-loop 0.7.51

修复新版 DSH 创建 Building-loop 会话失败、首条消息没有开工工具的问题。普通聊天可以直接开始。需要建设项目时，先讨论目标，确认开工后再按角色派发。

## 安装包

[下载 dsh-building-loop-0.7.51.tgz](https://github.com/MingoYung/dsh-building-loop/releases/download/v0.7.51/dsh-building-loop-0.7.51.tgz) · [逐文件校验清单](https://github.com/MingoYung/dsh-building-loop/releases/download/v0.7.51/dsh-building-loop-0.7.51.manifest.json)

在 DSH 的插件管理页选择安装包，或在桌面内置终端中为目标 Profile 安装。安装后重新打开 DSH，在新会话中选择 building-loop。

```powershell
dsh plugin --profile desktop add https://github.com/MingoYung/dsh-building-loop/releases/download/v0.7.51/dsh-building-loop-0.7.51.tgz
```

安装包共 59 个文件、648,581 字节。SHA-256 为 `ffa710893b7dc4c92c493b88eacbc919f434dd84ead7f3ebab099f1578fcc38b`。

两个版本的 Windows DSH 都已用上方公开链接在全新环境中安装，插件已注册，59 个文件逐一核对一致。[市场更新申请 #26732](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/26732) 只更新原条目的安装包地址。

## 兼容性

| Windows x64 实测宿主 | 旧版故障 | 本版处理 |
| --- | --- | --- |
| [DSH NEXT 2.0.29-next](https://github.com/anywhere-labs/dsh-desktop/releases/tag/v2.0.29-next) · 0.3.0-rc.3 | 首次请求前调用已移除的 `tools.view` | 通过预设自己的根注册表，在宿主取工具列表时按当前角色筛选。 |
| [DSH Desktop 2.0.30-beta.1](https://github.com/anywhere-labs/dsh-desktop/releases/tag/v2.0.30-beta.1) · 0.4.0-alpha.1 | 新会话等待三个已下线的内置组件 | 移除旧的 Workflow、Ralph 组件及其隔离配置，继续使用 Building-loop 的派发和审核流程。 |

宿主会在进入步骤之前截取工具列表。等到进入步骤再更新，会让首条消息看不到开工工具。现在每次查询都按当前会话判断，保留宿主已有的限制。即使有会话本地注册的同名工具，也必须与 Building-loop 注册的定义一致才能使用。文件授权、签名回归、来源核验和双审标准保持原样。

强退复测发现，子会话收到任务时，主会话的子会话名单可能还没写入磁盘。重启后 DSH 会拒绝恢复缺少归属记录的子会话。新建子会话后，插件会请求 DSH 先保存主会话，再保存子会话。若存储失败，保留已派出的任务并记录警告，不会伪造归属或重复派发。断电恰好发生在宿主完成保存之前，仍可能丢失记录。

## 验收结果

| 检查 | NEXT | Beta |
| --- | --- | --- |
| 空白 Profile 安装并核对 59 个文件 | 通过 | 通过 |
| 图形界面选模式、普通对话、点击确认并建档 | 通过 | 通过 |
| 首审退回原执行方、补查、独立终审、进入账本复盘 | 通过 | 通过 |
| 未提供独立证据时阻止终审 | 通过 | 通过 |
| 等待澄清和原生提问期间不误派、用户答复后恢复 | 通过 | 通过 |
| 就绪、预留、已投递三个节点分别强退 | 无重复派发 | 无重复派发 |

另在正式桌面配置的隔离副本上，按锁文件将 0.7.50 升至 0.7.51，再回退至 0.7.50。核对其余 18 项直接依赖和 3 份补丁配置。仓库回归共 501 项通过，客户端、Markdown 和 Python 解析器构建产物与仓库一致。

使用真实 Windows DSH 进程、内置 Web 界面及本地脚本提供的固定回复。Beta 只在隔离目录运行。此次检查覆盖宿主兼容性，不用于比较模型质量或 Token 用量。[原始问题、失败记录与验收数据](../experiments/observations-0.7.51-dsh-next.json)
