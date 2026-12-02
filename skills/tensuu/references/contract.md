# 读取群管家接口契约

群管家的接口文档随实例程序发布，不从产品版本推断。以已确认实例的 `GET {实例地址}/swagger/doc.json` 为准；人可读页面是同地址的 `/swagger/index.html`。

## 找到实例地址 {#找到实例地址}

用户直接给了地址就用它。用户只给了群管家目录、或当前目录就是安装目录时，在该目录内只读定位；不全盘搜索，不扫端口。目录不确定但本机可能正在运行时，只确认匹配的群管家进程及其可执行文件位置、对应监听地址这类必要信息，不打印完整命令行，也不据此扩大访问范围。

1. **启动记录按输出通道读取**：终端或启动器捕获的 stdout 里才有 `Starting DataHub API on <地址>`（有控制台时另有 `  - Web Console: http://<地址>/web/`）；发行版双击启动时这些只留在启动窗口，窗口关闭后不能从文件回读，启动器若另行转存 stdout，只能从该转存文件读取。`logs/datahub.log` 是 JSON 行，启动记录为 `"msg":"Starting DataHub HTTP listeners"`，只取 `host`、`api_port`、`web_port`；该文件不含 `Starting DataHub API on`。无论从哪个通道取得，都只取与当前进程、本次启动对应的最后一条；更早的启动只是历史候选，不能当运行事实。能拿到进程信息时，以可执行文件目录与实际监听地址为准，日志和配置只作印证。只读必要启动字段，不整份带入，不扫描端口或扩大外呼。
2. **配置文件**：`configs/config.yaml`，其次是同目录的 `config.yaml`。只读 `server.host` 与 `server.port` 两个键，不整份读取，也不回显其他配置段。
3. **覆盖顺序**：内嵌默认值 < 配置文件 < 环境变量（`DATAHUB_SERVER_HOST`、`DATAHUB_SERVER_PORT`）< 命令行 `--host`、`--port`。有环境变量或启动参数时以实际运行值为准，不能只看配置文件。
4. **进程与监听**：能拿到进程信息时，以「可执行文件所在目录 + 它实际监听的地址」为准，配置和日志只用来印证。
5. **都没有**：发行版默认监听 `127.0.0.1:6800`。可以把它当候选，但要说清这是默认值假设，未经运行确认。

拿到候选后：

- `host` 是 `0.0.0.0` 表示所有 IPv4 地址，本机访问用 `127.0.0.1`；是 `::` 或 `[::]` 表示 IPv6 监听，用 `[::1]`，确认是双栈且 `127.0.0.1` 可达时才用 IPv4。不要把这个值当客户端地址，也不要为判断地址族去探端口。
- 控制台端口通常是 API 端口 + 1（默认 6800 / 6801）。不要把控制台地址当 API，也不要拿网页地址拼 `/swagger/doc.json`。
- 用一次只读请求 `GET {候选地址}/swagger/doc.json` 确认可读。同一产品可能跑多个实例，`info.title`、`info.version` 相同不能证明就是目标实例；要结合进程、目录与实际监听地址的对应关系核对，核不准就让用户选。
- 有多个进程或多个安装目录、无法判断目标时，列出候选让用户选，不自己挑一个。
- 配置与运行结果不一致时按实际观察说明，例如「配置写 6800，但当前进程监听 7000」，不做推测性合并。

## 文档结构

原始 Swagger 2.0 JSON，没有业务响应信封。常见顶层字段：

| 字段 | 用途 |
| --- | --- |
| `swagger` | 规范版本 |
| `info.title` / `info.description` | 文档标题与入口说明 |
| `info.version` | 该实例运行版本，用于绑定缓存；不要拿产品发布版本或仓库标签替代 |
| `basePath` | 服务相对根路径 |
| `paths` | 路径到 HTTP 方法的映射 |
| `definitions` | 数据定义，操作通过本地 `$ref` 引用 |
| `x-tensuu-websocket` | 连接状态实时通道的握手、消息与错误说明，不是普通 JSON GET |

当前契约没有 `host` 字段。不要根据文档内的地址信息拼出另一个目标；业务请求始终发往已确认的实例地址。

## 操作与 x-tensuu

每个操作有 `operationId`、`summary`、`tags`、参数与 `responses`，并带 `x-tensuu` 扩展。先读扩展再决定能不能做、怎么做：

| 字段 | 说明 |
| --- | --- |
| `effect` | `read` 只读；`configuration` 改配置；`external` 会调用外部服务或消耗第三方额度；`platform` 影响机器人、备份等平台动作 |
| `scope` | 作用范围，可能精确到群、模型或批次 |
| `preconditions` | 执行前提；不满足时不强行调用 |
| `retry` | 该操作的重试口径，可能明确禁止盲目重试 |
| `verification` | 如何验证结果，常与 `query_operation` 配套 |
| `sensitive` | 敏感影响，例如外发、成员处置、覆盖配置、写入密钥 |
| `status` | `available` 可用；`conditional` 需条件满足；`rejected` 固定拒绝，不应尝试绕过 |
| `query_operation` | 用于回读或查询任务状态的另一个 `operationId`，有则按其关联验证 |
| `recovery` | 部分操作给出的恢复边界，不能当作自动回滚承诺 |
| `module_shapes_ref` | 指向模块数据形状定义的本地引用 |

影响与风险以这些字段为准，不以 HTTP 方法判断。写操作失败后能否重试，也先看 `retry` 和 `verification`。

## 写入形状

设置类操作的载荷形状不同，不能一律套用：

- `setting_value` 是模块的完整对象，服务端整模块替换；省略字段按零值入库，不做字段级默认合并。`automation` 的 `enabled`、`inactive_kick_days`、`inactive_kick_enabled`、`population_control_enabled` 必须全部显式出现。写前先 `module/query` 读全，再合并本次意图整包写回。
- 单模块更新用 `expected_version`（读取时的 `content_version`；受保护模块条件必填）。
- 聚合设置用 `expected_versions` 映射（键=模块，值=各模块 `content_version`）；任一涉及模块缺版本或过期会整体拒绝。

响应形状以每个操作的 `responses` schema 为准。常见成功响应是 `{code, data, message}`，但 `data` 可能是数组，也可能在 `list`、`tasks` 等不同键下返回条目；按该操作定义解析，不假定统一列表信封。错误形状变体（error schema variants）包括 `dto.BaseResponse`、`dto.AIErrorResponse`、`dto.RobotErrorResponse`、`dto.ApidocSettingsConflictResponse`、`dto.ApidocErrorCodeResponse`、`handlers.apidocConsoleErrorResponse` 等，字段可能是 `code`/`message`、`error_code`/`error`、`current_version`，或没有 `code` 键。以操作 `responses` 的实际 `$ref` 为准，不要假定所有接口共用一种结构；再结合 `x-tensuu.verification` 判断业务事实。契约里的 `200` 和错误码只是接口层描述。

## 检索方法

1. 每个任务开始时获取一次当前契约；实例升级或重连后重新获取。离线缓存无法自行知道远端已变化。
2. 按 `operationId`、`tags` 或 `summary` 关键词筛选候选操作，不要整份载入上下文。
3. 只跟随文档内部的本地引用（`#/definitions/...`、`#/paths/...`），递归展开所需形状；不自动访问外部 `$ref` 指向的其他服务。
4. JSON Pointer 转义：`~1` 表示 `/`，`~0` 表示 `~`。遇到循环引用时记录引用关系并停止展开。
5. 需要多处复用时，可以缓存到用户私有临时目录，缓存键包含实例地址、`info.version` 与内容 hash，不同实例分开存放。缓存不进入技能目录或代码仓库，也不作为跨任务的事实来源。

如果 Agent 环境有 Python 3，可以用标准库做一次性只读提取；没有也不影响流程，用现有 HTTP 与 JSON 工具按上面的方法检索即可。

提交包含中文的 JSON 时明确使用 UTF-8。终端编码不确定时，先保存 UTF-8 请求体文件，再用 `curl --data-binary @文件` 和 `Content-Type: application/json; charset=utf-8` 发送，避免内联参数被本地码页转换；回读比对实际正文，不只看请求成功。

## 常见误判

- 把 POST 一律当写操作：大量查询也使用 POST。
- 把 GET 一律当安全：升级握手、外部探测等也可能产生真实外呼。
- 把 `setting_value` 当字段补丁：省略的字段会被零值覆盖。
- 把单模块 `expected_version` 塞进聚合写，或反过来只给单个版本：聚合写要按模块映射。
- 把 409 一律当版本冲突：群未开启群管、幂等键异载荷等也会返回 409，先读实际错误字段。
- 把 `saved_version` 当作写入的 `expected_version`：保存成功不代表版本指纹可直接复用，写入前重新查询。
- 用群昵称定位对象：昵称可重复，且会变化；以平台标识为准。
- 把字符串 ID 转成 JavaScript Number：超出安全整数范围会丢精度，按收到的原始字符串传递。
- 用列表页序号做长期标识：分页与排序不稳定，序号只对当次结果有效。
