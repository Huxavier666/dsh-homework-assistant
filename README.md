# dsh 作业助手插件（dsh-homework-assistant）

给 DeepSeek Harness（dsh）加一套作业规范工具，专治做大作业时的常见坑：
乱装软件、画假图、导出格式搞错、文件名写错、进度看不懂、余额被重试烧掉。

纯 JavaScript、零依赖。核心逻辑是纯函数，不依赖 dsh 也能单独用、单独测。

## 工具一览

| 工具 | 干什么 |
| --- | --- |
| `homework_brief` | 生成作业任务指令模板：学生姓名/学号/班级、交付格式、禁乱装软件、只要截图、真实界面、文件名规范、学生口吻不 AI、史料来源只列书名、进度大白话汇报、余额提醒 |
| `homework_checklist` | 交付前检查清单：文件名逐字核对、数量、截图真实性、报告填写、压缩包结构、提交状态；给了文件列表还会自动核对姓名/学号/数量 |
| `homework_guard` | 检查一段计划/命令是否违规：乱装包、画假波形/假截图、导出格式搞错、破解验证码、索要/保存密码、代填计分考试、无限重试，返回警告 |
| `homework_portals` | 学习通、智慧职教入口和登录指引（见下） |
| `homework_todo` | 把平台作业列表整理成待交清单模板（作业/课程/截止/状态） |
| `homework_deadline_reminder` | 生成截止提醒文案模板（只生成文案，不自动发消息） |
| `homework_filename` | 生成规范文件名，如整体文件夹 `张三20240001`、报告 `张三20240001-任务报告.docx` |
| `homework_textbook` | 做作业前核对教材/PPT：已知课程给教材与章节模板映射，其他课程给空白核对模板（见下） |
| `homework_terms` | 术语对照表生成/查询：教材叫法优先，查不到提醒查书、不编造 |
| `homework_practice` | 实践项目大作业流程模板（见下） |
| `homework_ppt` | PPT 制作规范：页数结构、每页要点、字号、真素材配图、讲稿备注、导出检查 |
| `homework_doc` | Word 报告规范：模板填写、标题层级、图表编号、史料来源只列书名、转 PDF 与去 AI 味检查 |
| `homework_ai_ops` | 利于 AI 操作的规范：拆小步、每步可验证、路径明确、禁乱装、卡住汇报、省余额、查待批阅 |

默认学生信息为虚构示例：张三 / 20240001 / 计算机2401 / 示例大学，调用时请覆盖为自己的信息。

## 学习平台入口（homework_portals）

- **学习通（超星）**：登录入口 `passport2.chaoxing.com`，登录后 `i.mooc.chaoxing.com`
  「我学的课」→ 选课程 →「作业」。题目有时每次打开随机变，逐题读当前题干；
  已「待批阅」的不要重复提交。
- **智慧职教（职教云）**：`icve.com.cn`，课程页 `zjy2.icve.com.cn/study/v2/course`
  「我的课程 > 全部课程」→ 选课程 → 作业/任务列表。

登录方式：**优先扫码登录**（学习通 App 扫一扫；智慧职教二维码在手机竖屏里
可能被裁，电脑端打开扫更稳）。密码登录常被验证码/人机验证卡住，不要硬试。

### 人机验证界线（重要）

- 本插件**不破解、不绕过验证码**，也不提供打码、自动过验证之类功能。
- 遇到人机验证，正确做法只有两个：**扫码登录**，或**学生本人手动过验证**。
- 插件**不存账号密码、不自动填密码**，不要把密码发给任何工具或聊天。
- **计分考试不代填、不代交答案**；平时作业和练习可以讲过程、帮整理，
  考前划重点陪练、考后复盘都可以。
- `homework_guard` 会拦截计划里出现的破解验证码、代填计分考试、索要密码等内容。

## 教材功能（homework_textbook / homework_terms）

原则：**做作业前先核对教材/PPT，用教材的术语和模板方法，不用通用说法代替。**
术语没按教材叫法会丢分（真事：Normalizer、MinMaxScaler 没按教材叫法丢过 20 分）。

- `homework_textbook` 输入课程名/教材名/章节，输出核对清单：
  先找教材对应章节 → 摘术语表 → 摘模板/步骤 → 标与通用说法的差异 →
  列这次作业必须用的叫法 → 不确定就查书。
- 已知课程映射（只写已核实的，不编造）：
  - 人工智能数据服务 →《人工智能数据标注实战教程》（张波主编，电子工业出版社）；
    第五章语音标注四任务模板：ASR 转写 / Speaker Segmentation /
    Sound Event Detection / Intent Classification 改 Labels「方言、普通话」
    + Choices「疑问、反问、肯定、否定、请求」（不要用 Custom 模板自创标签）。
  - Python应用开发 → 术语示例 Normalizer=归一化、MinMaxScaler=离差标准化
    （教材名未核实，不编造）。
- 其他课程给**空白模板**：学生填教材名/主编/章节/术语表/模板步骤，
  填不出来就拍教材或 PPT 对应页核对，不要用网上通用说法凑。
- `homework_terms` 生成术语对照表（内置已核实两条，其余留空待查书填），
  也可按词查询；查不到时明确提醒查书，不猜、不编造。

## 实践大作业 / PPT / Word（homework_practice / homework_ppt / homework_doc / homework_ai_ops）

- `homework_practice`：实践项目大作业流程——读任务书 → 查教材 → 列步骤 →
  先跑通最小版本 → 截图留过程不清屏 → 按报告结构写 → 交付检查。
  按课程自动带提示：深度学习/Jupyter（先查清现有环境、代码可直接粘贴运行、
  结果截图留输出）和 Label Studio 标注（每任务单独建工程、模板标签按教材、
  真实界面截图不画假波形）。
- `homework_ppt`：封面/目录/内容/案例/总结结构，每页要点 3~5 条，
  标题 28~36pt、正文不小于 18pt，配图用真素材不用 AI 图，
  每页写讲稿备注，导出前查字体/图片/文件名。
- `homework_doc`：有模板先填模板不留空，标题层级与编号连续，
  图表编号连续且正文引用，参考文献/史料来源只列书名，
  转 PDF 逐页检查，附去 AI 味检查清单（删套话、删过程说明、短句具体化）。
- `homework_ai_ops`：给执行作业的 AI 的操作规范——任务拆小步、每步可验证、
  文件路径明确、禁止乱装、卡住及时大白话汇报、失败不无限重试省余额、
  提交后确认「待批阅」再汇报完成。

## 怎么装（需核对本机 dsh 版本）

> ⚠️ 插件规范说明：`apply(ctx)` / `inject = ['tools']` / `ctx.tools.register()`
> 以及 bundle 需要 `package.json` + `cordis.patch.yml` + `index.js`、
> `package.json` 里 `dsh.bundle` 指向 patch——这些来自公开文章整理，
> **可能与你电脑上的 dsh 版本不完全一致**。`index.js` 已用防御式写法注册
> （兼容多种 register 签名、失败不抛错），但正式安装前请先核对本机 dsh
> 的版本和插件文档，不要照抄命令硬装。

可能的安装方式（以本机 dsh 帮助为准）：

```bash
# 方式一：如果 dsh 支持 plugin add（先 dsh plugin --help 核对）
dsh plugin add ./dsh-homework-plugin

# 方式二：patch overlay——把 cordis.patch.yml 作为 bundle patch 挂载
# 具体命令/配置位置按本机 dsh 版本文档核对
```

装之前先在本机确认三件事：

1. `dsh --version` 和插件/bundle 的官方说明；
2. 工具注册 API 到底叫 `ctx.tools.register` 还是别的签名；
3. `cordis.patch.yml` 的 insert 格式是否与本仓库一致，不一致就按本机格式改。

## 怎么用

在 dsh 里让它调用工具即可，例如：

- 「用 homework_brief 生成这次大作业的指令，课程是人工智能数据服务」
- 「交付前用 homework_checklist 检查，文件列表是……」
- 「执行前用 homework_guard 检查这段计划：……」
- 「用 homework_portals 告诉我学习通怎么登录看作业」
- 「做之前用 homework_textbook 核对教材，课程是人工智能数据服务，第五章」
- 「用 homework_terms 查 Normalizer 在教材里叫什么」
- 「用 homework_practice 给这次深度学习实践列流程」
- 「用 homework_ppt / homework_doc 检查汇报 PPT 和报告规范」
- 「执行前先读 homework_ai_ops，按规范一步步做」

不用 dsh 也能直接用纯函数：

```js
const plugin = require('./index.js');
console.log(plugin.homeworkBrief({ course: 'Python应用开发', task: 'Jupyter 大作业' }));
console.log(plugin.homeworkGuard('pip install matplotlib').text);
console.log(plugin.homeworkPortals().text);
```

## 测试

```bash
node test.js
# 或 npm test
```

覆盖核心工具加平台入口、待交清单、文件名、教材核对、术语对照、实践大作业/PPT/Word/AI 操作规范和防御式注册，全部应通过。

## 文件清单

- `package.json` — 包信息，`dsh.bundle` 指向 `cordis.patch.yml`
- `cordis.patch.yml` — bundle patch，insert id 为 `homework-assistant`
- `index.js` — 纯 JS 实现，导出 `name` / `inject` / `apply` 和全部纯函数
- `test.js` — node 直接跑的测试
- `README.md` — 本说明
- `LICENSE` — MIT 许可证
