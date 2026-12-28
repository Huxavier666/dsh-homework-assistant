# dsh 作业助手插件（dsh-homework-assistant）

给 **DeepSeek Harness（dsh）** 加一套实战防翻车的作业规范与交付体检工具，专治做大作业时的常见坑：
乱装软件、误删素材、画假图、导出格式搞错、文件名写错、文件夹套文件夹、空文件/锁文件混进压缩包、进度看不懂、余额被重试烧掉。

- **纯 JavaScript、零第三方依赖**，核心函数不依赖 dsh 也能单独调用和测试；
- **已按本机 DeepSeek Harness 0.3.0 真实插件规范核对**：完整支持 `dsh.bundle.patch`、数组式 `cordis.patch.yml`、JSON Schema `parameters`、`TEXT_OUTPUT` 返回渲染、`config` 配置注入与 `dispose` 清理；
- **内置 `compact` 省词元模式（默认）**：仅注册 `homework_assistant` + `homework_guard` 两个工具，比全量注册 13 个工具节省 **80%+ 工具定义词元**。

---

## 工具一览

默认 `compact` 模式下，大模型通过 `homework_assistant`（传 `action`）与 `homework_guard` 即可调用以下全部能力；如需全部单独暴露为 13 个工具，可在配置里设 `toolMode: full`。

| 工具 / `action` | 干什么 |
| --- | --- |
| `homework_brief` (`brief`) | 生成作业任务指令模板：学生信息、交付格式、禁乱装、只要截图、真实界面、文件名规范、学生口吻、史料来源只列书名、进度大白话、省余额 |
| `homework_checklist` (`checklist`) | 交付前检查清单 + **本地目录真实体检**（传 `dir` 自动查文件夹套文件夹、0 字节坏图/空文件、`~$` 锁文件与临时副本、多余导出格式、逐个报告/压缩包是否含姓名学号、数量核对） |
| `homework_guard` (`guard`) | 执行前违规拦截：乱装包（`pip`/`python -m pip`/`uv pip`/`conda`/`npm`）、远程管道执行、强制递归删除、画假图、多余导出、破解验证码、索要密码、代填计分考试、无限重试；区分 `block`（硬禁止）与 `warn`（警告） |
| `homework_portals` (`portals`) | 学习通、智慧职教入口与扫码登录指引（不存密码、不绕过验证码） |
| `homework_todo` (`todo`) | 把平台作业列表整理成待交清单 Markdown 表格 |
| `homework_deadline_reminder` (`deadline_reminder`) | 生成截止提醒文案模板（只生成文案，不自动发消息） |
| `homework_filename` (`filename`) | 生成规范文件名，支持 `folder`/`report`/`zip`/`ppt`/`pdf`/`code`/`task`，自动过滤非法字符 |
| `homework_textbook` (`textbook`) | 做作业前核对教材/PPT：已知课程给已核实映射，其他课程给空白核对模板，不编造 |
| `homework_terms` (`terms`) | 教材术语对照表生成与查询（支持单查 `query`、批查 `queries`、本地扩展 `termsFile`），查不到提醒查书不编造 |
| `homework_practice` (`practice`) | 实践项目大作业流程模板（自动识别深度学习/Jupyter 与 Label Studio 标注提示） |
| `homework_ppt` (`ppt`) | PPT 制作规范：页数结构、每页要点、字号、真素材配图、讲稿备注、导出检查 |
| `homework_doc` (`doc`) | Word 报告规范：模板填写、标题层级、图表编号、史料来源只列书名、转 PDF 与去 AI 味检查 |
| `homework_ai_ops` (`ai_ops`) | 利于 AI 操作的规范：拆小步、每步可验证、路径明确、禁乱装、卡住汇报、省余额、查待批阅 |

默认学生信息为虚构示例：`张三 / 20240001 / 计算机2401 / 示例大学`（可通过本地配置覆盖，切勿把真实个人信息提交到公开仓库）。

---

## 安装与配置（已按 DSH 0.3.0 实测核对）

本包已在 `package.json` 声明 `"dsh": { "bundle": { "patch": "./cordis.patch.yml" } }`，且 `cordis.patch.yml` 使用顶层 YAML 数组 `- insert:` 格式。

### 方式一：本地链接安装（推荐，拉取仓库到本地目录后）

在你的 DSH profile（桌面端通常在 `~/.dsh/profiles/desktop/`）的 `package.json` 中加入依赖与 bundle：

```json
{
  "dependencies": {
    "dsh-homework-assistant": "link:D:/path/to/dsh-homework-assistant"
  },
  "dsh": {
    "profile": {
      "bundles": [
        "dsh-homework-assistant"
      ]
    }
  }
}
```

### 方式二：在 profile 的 `cordis.patch.yml` 自定义配置（强烈推荐）

通过同 `id: homework-assistant` 覆盖默认学生信息、工具模式和自定义术语表（仅保存在你本机 profile，不污染仓库）：

```yaml
- id: homework-assistant
  name: 'dsh-homework-assistant'
  config:
    # compact（默认，仅注册 2 个工具超省词元）或 full（注册全部 13 个工具）
    toolMode: compact
    student:
      name: 你的姓名
      studentId: 你的学号
      className: 你的班级
      school: 你的学校
    # 可选：指向本机自定义术语 JSON 文件
    # termsFile: D:/my-homework/terms.json
```

---

## 怎么用

在 DSH 里直接说自然语言即可，例如：

- 「先用作业助手检查我要交付的文件夹 `D:\作业\张三20240001`，老师只要截图、一共 8 个文件」
- 「执行前用 `homework_guard` 检查这段命令有没有违规」
- 「用作业助手生成人工智能数据服务第五章的教材核对清单和任务指令」
- 「用作业助手查一下 `Normalizer` 和 `MinMaxScaler` 在教材里叫什么」
- 「用作业助手给出这次深度学习 Jupyter 实践的流程和 Word 报告去 AI 味检查清单」

不通过 DSH 也可以在 Node.js 里直接当工具库用：

```js
const plugin = require('./index.js');

console.log(plugin.homeworkBrief({ course: 'Python应用开发', task: 'Jupyter 大作业' }));
console.log(plugin.homeworkChecklist({ dir: 'D:/work/张三20240001', screenshotsOnly: true }).text);
console.log(plugin.homeworkGuard('python -m pip install matplotlib').text);
```

---

## 学习平台与安全界线

- **学习通（超星）**：`https://passport2.chaoxing.com/` → `https://i.mooc.chaoxing.com/`（「我学的课」→ 课程 →「作业」）；
- **智慧职教（职教云）**：`https://www.icve.com.cn/` → `https://zjy2.icve.com.cn/study/v2/course`（「我的课程 > 全部课程」）；
- **登录建议**：优先扫码登录；密码登录易触发验证码；
- **红线**：不破解/绕过人机验证，不索要/保存/自动填写密码，不代填/代交计分考试。

---

## 测试

```bash
node test.js
# 或 npm test
```

测试覆盖全部 13 个子功能、`homework_assistant` 统一分发、真实本地文件夹体检（套娃/0 字节空文件/Office 锁文件/多余导出）、违规拦截、自定义术语表、DSH 0.3.0 协议注册（`compact`/`full` + JSON Schema + `TEXT_OUTPUT` + `dispose`）以及 ESM `import()` 兼容性。

---

## 文件清单

- `package.json` — 包信息与 DSH `bundle.patch` 声明（`v0.2.0`）
- `cordis.patch.yml` — DSH 0.3.0 标准数组式 bundle patch
- `index.js` — 纯 JS 实现，导出 DSH 插件入口（`name` / `inject` / `apply`）与全部纯函数
- `test.js` — Node 零依赖自检套件
- `README.md` — 本说明
- `LICENSE` — MIT 许可证
