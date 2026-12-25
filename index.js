'use strict';

/**
 * dsh-homework-assistant
 * DeepSeek Harness (dsh) 作业助手插件（纯 JS、无依赖）
 *
 * 设计原则：
 * - 核心逻辑是纯函数，可独立用 node test.js 测试，不依赖 dsh 运行时。
 * - apply(ctx) 用防御式写法注册工具：dsh 插件 API 来自公开文章整理，
 *   可能与本机版本不完全一致；注册失败不会抛错拖垮宿主，
 *   纯函数仍可被 require 后直接调用。
 * - 不存账号密码、不自动填密码、不破解/不绕过人机验证、不代填计分考试。
 */

const DEFAULT_STUDENT = {
  name: '张三',
  studentId: '20240001',
  className: '计算机2401',
  school: '示例大学',
};

function pick(obj, key, fallback) {
  return obj && obj[key] != null && String(obj[key]).trim() !== ''
    ? String(obj[key]).trim()
    : fallback;
}

/**
 * homework_brief：生成给 dsh 的作业任务指令模板。
 * @param {object} [input]
 * @param {string} [input.course] 课程名
 * @param {string} [input.task] 作业内容/要求
 * @param {string} [input.delivery] 交付格式说明
 * @param {string} [input.name] 姓名
 * @param {string} [input.studentId] 学号
 * @param {string} [input.className] 班级
 * @param {string} [input.school] 学校
 * @param {string[]} [input.extraRules] 额外规则
 * @returns {string} 可直接粘贴给 dsh 的指令
 */
function homeworkBrief(input) {
  const o = input || {};
  const name = pick(o, 'name', DEFAULT_STUDENT.name);
  const studentId = pick(o, 'studentId', DEFAULT_STUDENT.studentId);
  const className = pick(o, 'className', DEFAULT_STUDENT.className);
  const school = pick(o, 'school', DEFAULT_STUDENT.school);
  const course = pick(o, 'course', '（填课程名）');
  const task = pick(o, 'task', '（填老师布置的作业要求，原文照抄）');
  const delivery = pick(
    o,
    'delivery',
    '按老师要求交付；老师没说要导出文件时，只要真实界面截图，不要自作主张导出别的格式'
  );
  const extra = Array.isArray(o.extraRules) ? o.extraRules.filter(Boolean) : [];

  const lines = [
    '请认真完成下面的作业，实际生成可提交的文件，不要只给思路。',
    '',
    '【学生信息】',
    `- 姓名：${name}`,
    `- 学号：${studentId}`,
    `- 班级：${className}`,
    `- 学校：${school}`,
    '',
    `【课程】${course}`,
    `【作业要求】${task}`,
    `【交付格式】${delivery}`,
    '',
    '【硬规则，必须遵守】',
    '1. 禁止乱装软件/库：不要 pip install / npm install 新包（尤其 matplotlib、onnxruntime 这类大包），除非我明确同意。已有软件（如 Label Studio）自带的界面和功能优先用。',
    '2. 只要截图时就只交截图：不要额外导出 JSON/XML/其他格式文件，不要把交付格式搞错。',
    '3. 截图必须是真实软件界面：禁止用代码画假波形图、假界面图、假截图冒充。',
    '4. 文件名严格按规范：整体作业文件名用「姓名+学号」（如 ' + name + studentId + '），报告文件名也要含姓名和学号；交之前逐字核对，不要多字、少字、不要文件夹套文件夹。',
    '5. 报告/网页文字用学生口吻写，朴实自然，不要写得太 AI，不要出现“史料严谨版”“转述不编造”“互校”这类过程说明；需要出处时只简单列「史料来源」书名。',
    '6. 数量逐项核对：老师要求几张图/几段视频/几句文本/几段音频，就做几份，截图有多少就有多少，不要漏、不要凑数。',
    '7. 不确定的地方先停下来问我，不要编造数据、不要编造老师没说过的要求。',
    '8. 每完成一个任务，用一句大白话汇报进度（做到第几个、还剩什么），不要只刷英文日志。',
    '9. 注意余额消耗：能用已有工具就别调大模型反复重试，失败两次就停下来汇报，不要无限重试烧钱。',
    '10. 登录学习平台优先扫码登录；遇到人机验证由我手动过，不要破解、不要绕过验证码，不要索要或保存我的账号密码。',
    '11. 计分考试不代填、不给答案代交；平时作业和练习可以讲过程、帮整理。',
    '12. 先核对教材/PPT 再动手：术语、模板、步骤都按教材的叫法和方法，不用通用说法代替。教材没查到/不确定就停下来问我，不要自信给错（曾因术语没按教材丢分）。',
  ];
  if (extra.length) {
    lines.push('', '【额外规则】');
    extra.forEach((r, i) => lines.push(`${i + 1}. ${r}`));
  }
  lines.push(
    '',
    '【交付前自查】',
    '- 文件名逐字对了吗？数量对了吗？截图是真实界面吗？报告填完整了吗（班级/学号/姓名/日期）？',
    '- 最后告诉我：文件放在哪个文件夹、里面有哪几个文件。'
  );
  return lines.join('\n');
}

/**
 * homework_checklist：交付前检查清单。
 * @param {object} [input]
 * @param {string[]} [input.files] 实际交付文件名列表（可选，给了就做简单核对）
 * @param {string} [input.name]
 * @param {string} [input.studentId]
 * @param {number} [input.expectedCount] 期望文件/截图数量（可选）
 * @returns {{items:string[], checks:{label:string, ok:(boolean|null), detail:string}[], text:string}}
 */
function homeworkChecklist(input) {
  const o = input || {};
  const name = pick(o, 'name', DEFAULT_STUDENT.name);
  const studentId = pick(o, 'studentId', DEFAULT_STUDENT.studentId);
  const files = Array.isArray(o.files) ? o.files.map(String) : null;
  const expectedCount =
    typeof o.expectedCount === 'number' && o.expectedCount > 0 ? o.expectedCount : null;

  const items = [
    `整体作业文件名是「${name}${studentId}」，逐字核对，无多字少字`,
    '报告文件名含姓名和学号，报告里班级/学号/姓名/日期都填了，没有留空和提示语',
    '文件数量与老师要求一致（图/视频/文本/音频逐项数过）',
    '截图是真实软件界面，不是代码画的假图/假波形',
    '老师只要截图时，没有多交导出格式文件；老师要导出时，格式和命名对',
    '没有文件夹套文件夹，压缩包打开第一层就是要交的文件夹/文件',
    '文字是学生口吻，没有“史料严谨版”等 AI 过程说明；出处只列「史料来源」书名',
    '网页/文档里的导航、链接能真点开，没有 # 占位',
    '提交前在学习通/智慧职教里确认状态是「待批阅」，不要重复提交已待批阅的作业',
  ];

  const checks = [];
  if (files) {
    const joined = files.join('\n');
    checks.push({
      label: '文件名含姓名',
      ok: joined.includes(name),
      detail: joined.includes(name) ? `找到「${name}」` : `文件名里没找到「${name}」，请核对`,
    });
    checks.push({
      label: '文件名含学号',
      ok: joined.includes(studentId),
      detail: joined.includes(studentId) ? `找到学号 ${studentId}` : `文件名里没找到学号 ${studentId}，请核对`,
    });
    checks.push({
      label: '无明显临时文件',
      ok: !files.some((f) => /tmp|temp|未命名|新建文件夹|副本|copy/i.test(f)),
      detail: files.some((f) => /tmp|temp|未命名|新建文件夹|副本|copy/i.test(f))
        ? '发现疑似临时/副本文件，交之前清掉'
        : '未发现临时文件命名',
    });
  } else {
    checks.push({ label: '文件名核对', ok: null, detail: '未提供文件列表，请按清单手动核对' });
  }
  if (expectedCount != null && files) {
    checks.push({
      label: '文件数量',
      ok: files.length === expectedCount,
      detail: `期望 ${expectedCount} 个，实际 ${files.length} 个`,
    });
  }

  const text = [
    '交付前检查清单：',
    ...items.map((it, i) => `${i + 1}. [ ] ${it}`),
    '',
    '自动核对：',
    ...checks.map(
      (c) => `- ${c.ok === null ? '?' : c.ok ? '✓' : '✗'} ${c.label}：${c.detail}`
    ),
  ].join('\n');

  return { items, checks, text };
}

const GUARD_RULES = [
  {
    id: 'install-package',
    level: 'warn',
    pattern:
      /\b(pip3?|conda|npm|yarn|pnpm|apt(-get)?|brew|choco|winget)\s+(install|add)\b|安装\s*(matplotlib|onnxruntime|tensorflow|pytorch|torch|opencv|scikit)/i,
    message:
      '计划里要装新软件/库。先确认已有软件（如 Label Studio）能不能直接做；要装必须先经学生同意，别乱装 matplotlib/onnxruntime 这类大包。',
  },
  {
    id: 'fake-figure',
    level: 'warn',
    pattern:
      /(画|生成|绘制|伪造|模拟).{0,8}(波形图|截图|界面图|标注图)|fake\s*(screenshot|waveform|figure)/i,
    message: '计划里疑似要画假图/假截图。截图必须是真实软件界面，不能用代码画图冒充。',
  },
  {
    id: 'wrong-export',
    level: 'warn',
    pattern: /导出\s*(json|xml|csv|yolo|coco)|export\s+(json|xml|csv)/i,
    message:
      '计划里要导出数据文件。先核对老师要求：只要截图时不要导出别的格式，避免交付格式搞错。',
  },
  {
    id: 'captcha-bypass',
    level: 'block',
    pattern:
      /(破解|绕过|跳过|自动(识别|通过|打码)).{0,10}(验证码|人机验证|captcha)|验证码.{0,6}(破解|绕过|打码平台)|打码平台/i,
    message:
      '禁止破解/绕过人机验证。正确做法：扫码登录，或由学生本人手动过验证。插件不提供验证码破解/绕过功能。',
  },
  {
    id: 'password-handling',
    level: 'block',
    pattern: /(保存|记录|索要|自动填|代填).{0,8}(账号|密码)|把密码发(给我|过来)/i,
    message:
      '不要索要、保存或自动填写学生账号密码。登录用扫码，或学生自己在官方页面输入。',
  },
  {
    id: 'exam-cheating',
    level: 'block',
    pattern: /(代填|代考|代交|直接给答案).{0,10}(考试|计分|期末考|试卷)|计分考试.{0,8}(答案|代填)/i,
    message:
      '计分考试不代填、不代交答案。可以帮：平时作业讲过程、考前划重点陪练、考后复盘。',
  },
  {
    id: 'retry-burn',
    level: 'warn',
    pattern: /(无限|一直|反复|循环).{0,6}(重试|retry)|retry\s*(forever|until\s+success)/i,
    message: '不要无限重试烧余额。失败两次就停下来，用大白话汇报卡在哪。',
  },
];

/**
 * homework_guard：检查一段计划/命令是否违规。
 * @param {string|{plan?:string, command?:string, text?:string}} input
 * @returns {{ok:boolean, warnings:{id:string, level:string, message:string}[], text:string}}
 */
function homeworkGuard(input) {
  const text =
    typeof input === 'string'
      ? input
      : String((input && (input.plan || input.command || input.text)) || '');
  const warnings = [];
  for (const rule of GUARD_RULES) {
    if (rule.pattern.test(text)) {
      warnings.push({ id: rule.id, level: rule.level, message: rule.message });
    }
  }
  const ok = warnings.length === 0;
  const out = ok
    ? '未发现违规：没有乱装软件、画假图、破解验证码、代填计分考试等问题。'
    : [
        `发现 ${warnings.length} 条警告，请先改计划再执行：`,
        ...warnings.map((w) => `- [${w.level === 'block' ? '禁止' : '警告'}] ${w.message}`),
      ].join('\n');
  return { ok, warnings, text: out };
}

/**
 * homework_portals：学习平台入口与登录指引（只给入口，不存账号密码）。
 * @returns {{portals:object[], text:string}}
 */
function homeworkPortals() {
  const portals = [
    {
      name: '学习通（超星）',
      loginUrl: 'https://passport2.chaoxing.com/',
      homeUrl: 'https://i.mooc.chaoxing.com/',
      loginMethod: '优先扫码登录（学习通 App 扫一扫）；密码登录常被验证码/人机验证卡住。',
      homeworkPath: '登录后进「我学的课」→ 选课程 → 「作业」→ 看未交/待批阅状态，逐项核对再交。',
      notes: '题目有时每次打开会随机变，逐题读当前题干；已「待批阅」的不要重复提交。',
    },
    {
      name: '智慧职教（职教云）',
      loginUrl: 'https://www.icve.com.cn/',
      homeUrl: 'https://zjy2.icve.com.cn/study/v2/course',
      loginMethod: '优先扫码登录；二维码在手机竖屏里可能被裁，电脑端打开扫更稳。',
      homeworkPath: '登录后进职教云学习空间「我的课程 > 全部课程」→ 选课程 → 看作业/任务列表。',
      notes: '密码登录被验证卡住时不要硬试，改扫码。',
    },
  ];
  const text = [
    '学习平台入口（只给入口和指引，不存账号密码、不自动填密码）：',
    ...portals.flatMap((p) => [
      '',
      `【${p.name}】`,
      `- 登录入口：${p.loginUrl}`,
      `- 登录后首页/课程：${p.homeUrl}`,
      `- 登录方式：${p.loginMethod}`,
      `- 看作业路径：${p.homeworkPath}`,
      `- 注意：${p.notes}`,
    ]),
    '',
    '人机验证界线：本插件不破解、不绕过验证码。遇到验证时，用扫码登录，或由学生本人手动完成验证。',
  ].join('\n');
  return { portals, text };
}

/**
 * homework_todo：把平台作业列表整理成待交清单模板。
 * @param {{assignments?: Array<string|{title:string, course?:string, deadline?:string, status?:string}>}} [input]
 * @returns {{rows:object[], text:string}}
 */
function homeworkTodo(input) {
  const list = input && Array.isArray(input.assignments) ? input.assignments : [];
  const rows = list.map((a) => {
    if (typeof a === 'string') return { title: a, course: '', deadline: '', status: '未交' };
    return {
      title: String((a && a.title) || '（未命名作业）'),
      course: String((a && a.course) || ''),
      deadline: String((a && a.deadline) || ''),
      status: String((a && a.status) || '未交'),
    };
  });
  const header = '| 作业 | 课程 | 截止 | 状态 |\n| --- | --- | --- | --- |';
  const body = rows.length
    ? rows.map((r) => `| ${r.title} | ${r.course} | ${r.deadline} | ${r.status} |`).join('\n')
    : '| （把学习通/智慧职教里的作业抄到这里） |  |  | 未交 |';
  const text = [
    '待交作业清单（交完一项把状态改成「待批阅」，不要重复交）：',
    '',
    header,
    body,
  ].join('\n');
  return { rows, text };
}

/**
 * homework_deadline_reminder：截止提醒文案模板（只生成文案，不自动发消息）。
 */
function homeworkDeadlineReminder(input) {
  const o = input || {};
  const title = pick(o, 'title', '（作业名）');
  const deadline = pick(o, 'deadline', '（截止时间）');
  const course = pick(o, 'course', '（课程）');
  const text = `提醒：${course}《${title}》截止 ${deadline}。交之前用交付清单核对文件名和数量，交完确认状态是「待批阅」。`;
  return { text };
}

/**
 * homework_filename：生成规范文件名。
 * @param {{kind?:string, name?:string, studentId?:string, task?:string, ext?:string}} [input]
 * kind: folder（整体文件夹）| report（报告）| zip（压缩包）| task（任务截图文件）
 */
function homeworkFilename(input) {
  const o = input || {};
  const name = pick(o, 'name', DEFAULT_STUDENT.name);
  const studentId = pick(o, 'studentId', DEFAULT_STUDENT.studentId);
  const kind = pick(o, 'kind', 'folder');
  const task = pick(o, 'task', '任务一');
  const ext = pick(o, 'ext', '').replace(/^\./, '');
  let base;
  if (kind === 'report') base = `${name}${studentId}-任务报告`;
  else if (kind === 'task') base = task;
  else base = `${name}${studentId}`; // folder / zip
  const filename = ext ? `${base}.${ext}` : base;
  return {
    filename,
    text: `规范文件名：${filename}（逐字核对，不要多加“期中/期末”等字，不要文件夹套文件夹）`,
  };
}

/**
 * 已知课程→教材映射（只写已核实过的，不编造其他课程的教材内容）。
 * 其他课程走空白模板，由学生填教材名/拍教材或 PPT 页再核对。
 */
const KNOWN_TEXTBOOKS = [
  {
    course: '人工智能数据服务',
    textbook: '《人工智能数据标注实战教程》',
    editor: '张波主编',
    publisher: '电子工业出版社',
    knownChapters: [
      {
        chapter: '第五章 语音标注项目',
        aliases: ['第五章', '第5章', '语音标注'],
        points: [
          '任务一 转写：用 Automatic Speech Recognition (ASR) 模板，转写框逐句写，换说话人换行。',
          '任务二 说话人区间：用 Speaker Segmentation 模板，标签按任务要求（如学生/工作人员）。',
          '任务三 声音事件：用 Sound Event Detection 模板，只标题目指定的声音类型。',
          '任务四 意图：用 Intent Classification 模板并按教材改——Labels 改成「方言、普通话」，Choices 改成「疑问、反问、肯定、否定、请求」；不要用 Custom 模板自创「学生」标签+语言/意图两套选项。',
          '已有标注时改标签配置可能报 Validation error：先删旧标注或删掉重建工程，再改配置。',
        ],
      },
    ],
    notes: ['给模板/步骤前先核对教材对应章节，不要凭通用经验套模板。'],
  },
  {
    course: 'Python应用开发',
    textbook: null, // 教材名未核实，不编造；术语示例为已确认丢分点
    editor: '',
    publisher: '',
    knownChapters: [],
    notes: [
      '术语示例（已确认）：Normalizer 在教材里叫「归一化」，MinMaxScaler 叫「离差标准化」；答题/报告里用教材叫法，不要用通用说法代替。',
    ],
  },
];

/** 已知术语对照（只写已核实过的两条，其余留空待学生查书填）。 */
const KNOWN_TERMS = [
  {
    term: 'Normalizer',
    textbookTerm: '归一化',
    course: 'Python应用开发',
    note: '教材叫法，不要用通用说法代替（曾因此丢分）',
  },
  {
    term: 'MinMaxScaler',
    textbookTerm: '离差标准化',
    course: 'Python应用开发',
    note: '教材叫法，不要用通用说法代替（曾因此丢分）',
  },
];

function findKnownTextbook(course, textbook) {
  return (
    KNOWN_TEXTBOOKS.find(
      (k) =>
        (course && (k.course.includes(course) || course.includes(k.course))) ||
        (textbook && k.textbook && k.textbook.includes(textbook.replace(/[《》]/g, '')))
    ) || null
  );
}

/**
 * homework_textbook：做作业前核对教材/PPT 的清单模板。
 * 原则：先核对教材，用教材的术语和模板方法，不用通用说法；
 * 已知课程给已核实映射，其他课程给空白模板，不编造教材内容。
 * @param {{course?:string, textbook?:string, chapter?:string, task?:string}} [input]
 * @returns {{known:boolean, course:string, textbook:(string|null), chapter:string, checklist:string[], text:string}}
 */
function homeworkTextbook(input) {
  const o = input || {};
  const course = pick(o, 'course', '（填课程名）');
  const chapter = pick(o, 'chapter', '（填章节，如第五章）');
  const task = pick(o, 'task', '');
  const known = findKnownTextbook(
    o.course ? String(o.course).trim() : '',
    o.textbook ? String(o.textbook).trim() : ''
  );
  const textbook =
    pick(o, 'textbook', '') || (known && known.textbook) || null;

  const checklist = [
    '先找教材/PPT 对应章节：翻到本章目录和作业涉及的小节，确认页码/小节号，不要凭印象做。',
    '摘术语表：把本章关键术语抄成对照表（代码/通用说法 → 教材叫法），作业里一律用教材叫法。',
    '摘模板/步骤：教材给了什么模板、什么操作顺序，就照那个来；不要自创模板、不要套通用经验。',
    '标差异：教材叫法/方法与网上通用说法不一样的地方单独标出来，答题以教材为准。',
    '列必须用的叫法：把这次作业里必须出现的教材术语、标签名、选项名列成清单，做完逐个核对。',
    '不确定就查书：教材/PPT 没查到、或两种说法拿不准时，停下来查书或问老师/学生，不要自信给错。',
  ];

  const lines = [
    '【教材核对清单】做作业前先核对教材/PPT，用教材的术语和模板方法，不用通用说法。',
    `- 课程：${course}`,
    `- 教材：${textbook || '（未填：请学生填教材名，或拍教材封面/目录页；不要编造）'}${
      known && known.editor ? `（${known.editor}${known.publisher ? '，' + known.publisher : ''}）` : ''
    }`,
    `- 章节：${chapter}`,
  ];
  if (task) lines.push(`- 作业：${task}`);
  lines.push('', '核对步骤：');
  checklist.forEach((c, i) => lines.push(`${i + 1}. [ ] ${c}`));

  if (known) {
    const matchedChapter = known.knownChapters.find(
      (ch) =>
        !o.chapter ||
        ch.aliases.some((a) => String(o.chapter).includes(a)) ||
        String(o.chapter).includes(ch.chapter)
    );
    if (matchedChapter) {
      lines.push('', `【已知章节要点】${matchedChapter.chapter}（已核实，可直接照做）：`);
      matchedChapter.points.forEach((p) => lines.push(`- ${p}`));
    }
    if (known.notes.length) {
      lines.push('', '【已知提醒】');
      known.notes.forEach((n) => lines.push(`- ${n}`));
    }
  } else {
    lines.push(
      '',
      '【空白模板】这门课的教材还没登记，请先填好再做作业（不要编造教材内容）：',
      '- 教材名：____（主编：____，出版社：____）',
      '- 本章标题/小节：____（页码：____）',
      '- 本章术语表：____ → ____；____ → ____',
      '- 教材模板/步骤：____',
      '- 与通用说法的差异：____',
      '- 这次作业必须用的叫法：____',
      '填不出来的地方，拍教材/PPT 对应页发过来核对，或问老师；不要用网上通用说法凑。'
    );
  }
  lines.push('', '提醒：术语没按教材叫法会丢分。不确定就查书，别自信给错。');
  return {
    known: Boolean(known),
    course,
    textbook,
    chapter,
    checklist,
    text: lines.join('\n'),
  };
}

/**
 * homework_terms：术语对照表生成/查询。
 * 内置已核实两条，其余留空待学生查书填；查不到时提醒查书，不编造。
 * @param {{course?:string, query?:string, terms?:Array<{term:string, textbookTerm?:string, note?:string}>}} [input]
 * @returns {{terms:object[], found:(object|null), text:string}}
 */
function homeworkTerms(input) {
  const o = input || {};
  const custom = Array.isArray(o.terms)
    ? o.terms
        .filter((t) => t && t.term)
        .map((t) => ({
          term: String(t.term),
          textbookTerm: String(t.textbookTerm || ''),
          course: String(t.course || o.course || ''),
          note: String(t.note || ''),
        }))
    : [];
  const terms = [...KNOWN_TERMS, ...custom];

  let found = null;
  const query = o.query ? String(o.query).trim() : '';
  if (query) {
    found =
      terms.find(
        (t) =>
          t.term.toLowerCase() === query.toLowerCase() ||
          t.textbookTerm === query ||
          t.term.toLowerCase().includes(query.toLowerCase())
      ) || null;
  }

  const rows = terms.map(
    (t) => `| ${t.term} | ${t.textbookTerm || '（待查书填）'} | ${t.note || ''} |`
  );
  // 留空行，方便学生查书后补
  rows.push('| （待填） | （教材叫法） |  |', '| （待填） | （教材叫法） |  |');

  const lines = [
    '术语对照表（作业里用教材叫法，不用通用说法代替）：',
    '',
    '| 代码/通用说法 | 教材叫法 | 备注 |',
    '| --- | --- | --- |',
    ...rows,
  ];
  if (query) {
    lines.push(
      '',
      found
        ? `查询「${query}」：教材叫法是「${found.textbookTerm}」。${found.note || ''}`
        : `查询「${query}」：对照表里还没有。不要猜、不要用通用说法凑，先查教材/PPT 对应章节，查到后填进表里。`
    );
  }
  lines.push('', '提醒：不确定就查书别自信给错；术语没按教材叫法会丢分。');
  return { terms, found, text: lines.join('\n') };
}

/**
 * homework_practice：实践项目大作业流程模板。
 * 流程：读任务书→查教材→列步骤→先跑通最小版本→截图留过程不清屏→报告结构→交付检查。
 * @param {{course?:string, task?:string, kind?:string, name?:string, studentId?:string}} [input]
 * kind: general | deep-learning | jupyter | label-studio（按课程名也能自动识别提示）
 */
function homeworkPractice(input) {
  const o = input || {};
  const course = pick(o, 'course', '（填课程名）');
  const task = pick(o, 'task', '（填老师任务书原文/要求）');
  const name = pick(o, 'name', DEFAULT_STUDENT.name);
  const studentId = pick(o, 'studentId', DEFAULT_STUDENT.studentId);
  const kindRaw = pick(o, 'kind', '');
  const probe = `${kindRaw} ${course} ${task}`;
  const isDL = /deep|深度学习|jupyter|notebook|pytorch|tensorflow/i.test(probe);
  const isLabel = /label\s*studio|标注/i.test(probe);

  const steps = [
    '读任务书：逐条抄下交付物、数量、格式、命名、截止时间；老师没说的不要自作主张加（尤其导出格式）。',
    '查教材/PPT：先核对对应章节的术语、模板、步骤（可用 homework_textbook），按教材叫法和方法做。',
    '列步骤清单：把大作业拆成小步，每步写清输入、操作、产出文件、怎么验证做对了。',
    '先跑通最小版本：先用最少数据/最简代码把全流程跑通一遍，确认环境和交付格式没问题，再补全数量和细节。',
    '截图留过程：关键步骤都截图，截图不清屏、保留操作过程和结果；截图必须是真实软件界面，不画假图。',
    '写报告：按报告结构（见下）填，文字学生口吻，图表编号连续，截图配一句说明。',
    '交付检查：用 homework_checklist 核对文件名、数量、压缩包结构，提交后确认状态是「待批阅」。',
  ];
  const reportStructure = [
    '封面/标题：课程、作业名、姓名、学号、班级、日期（模板有的逐项填，不留空、不留提示语）',
    '任务要求：用自己的话简述老师要求和交付清单',
    '做法步骤：按实际操作顺序写，每步配截图，说明用了什么工具/模板',
    '结果：贴最终结果截图/数据，数量与任务书逐项对上',
    '问题与解决：写一两个真实遇到的问题和怎么解决的（别编）',
    '总结：一两句收获，不要空话套话',
  ];
  const tips = [];
  if (isDL) {
    tips.push(
      '深度学习/Jupyter 实践：动手前先查清现有环境（Python 版本、已有 conda 环境、GPU 是否可用），不要没查清就装新环境。',
      '代码要能直接粘贴运行：完整代码块、路径写相对路径或明确标注改哪里、依赖只用已装好的库；缺库先问学生，不乱装。',
      '每段代码跑完截图：保留输出结果（loss/准确率/预测图），报错截图也要留，改好后补一张成功截图。',
      '数据文件路径、随机种子、训练轮数写进报告，方便复现；结果数字以实际运行输出为准，不编造。'
    );
  }
  if (isLabel) {
    tips.push(
      'Label Studio 标注实践：每项任务单独建工程、导入对应素材；模板和标签按教材/任务书改，不要自创标签。',
      '标注数量逐项核对（几张图/几段音频就标几份），标签名逐字对；改配置报 Validation error 时先删旧标注或重建工程。',
      '截图要能看清标注框/区间和标签，真实界面截图，不画假波形图；老师只要截图就别多交导出文件。'
    );
  }
  if (!tips.length) {
    tips.push('通用实践：工具优先用课程已教/电脑已装的；要装新软件先经学生同意。');
  }

  const lines = [
    `【实践大作业流程】${course}`,
    `- 任务：${task}`,
    `- 学生：${name} / ${studentId}（示例，调用时覆盖）`,
    '',
    '流程（一步一确认，不要跳步）：',
    ...steps.map((s, i) => `${i + 1}. ${s}`),
    '',
    '报告结构：',
    ...reportStructure.map((s) => `- ${s}`),
    '',
    '本类型提示：',
    ...tips.map((t) => `- ${t}`),
  ];
  return { course, steps, reportStructure, tips, text: lines.join('\n') };
}

/**
 * homework_ppt：PPT 制作规范。
 * @param {{title?:string, pages?:number, course?:string}} [input]
 */
function homeworkPpt(input) {
  const o = input || {};
  const title = pick(o, 'title', '（填汇报题目）');
  const course = pick(o, 'course', '');
  const pages = typeof o.pages === 'number' && o.pages > 0 ? Math.round(o.pages) : 10;
  const structure = [
    '封面：题目、课程、姓名、学号、班级、日期，一页说清是谁讲什么',
    '目录：3~5 个部分，和后面内容页一一对应',
    '内容页：一个部分 1~3 页，每页一个主题，先结论后展开',
    '案例/演示页：截图或真素材图配简短说明，图要看得清',
    '总结页：3 条以内收获/结论，不要把目录再抄一遍',
    '致谢/提问页（老师要求才加）：一句谢谢即可',
  ];
  const rules = [
    `总页数约 ${pages} 页（含封面目录总结）；老师给了页数范围就按老师的。`,
    '每页要点 3~5 条，每条一句话；不要整段文字搬上 PPT，细节放讲稿备注。',
    '字号：标题 28~36pt、正文不小于 18pt、注释不小于 12pt；投影看不清等于没写。',
    '配图用真素材（自己截图/真实照片），不要 AI 生成图，AI 感太重一眼看得出来；图片注明来源。',
    '文字学生口吻、朴实自然，不要太 AI；术语用教材叫法。',
    '每页写讲稿备注：这一页讲什么、过渡句、预计时长；总时长按老师要求倒推页数。',
    '版式统一：同一套字体/配色/页脚页码，标题层级一致，不要每页换风格。',
  ];
  const exportCheck = [
    '文件名含姓名学号（如 张三20240001-汇报.pptx，示例），逐字核对',
    '在另一台电脑/软件里打开检查：字体没丢、图片没裂、动画/视频能播',
    '老师要 PDF 就另导出一份 PDF 并核对页数；只要 pptx 就别多交',
    '讲稿备注写了；提交后确认状态是「待批阅」',
  ];
  const lines = [
    `【PPT 制作规范】${title}${course ? `（${course}）` : ''}`,
    '',
    '页数结构：',
    ...structure.map((s) => `- ${s}`),
    '',
    '制作规范：',
    ...rules.map((r) => `- ${r}`),
    '',
    '导出/交付检查：',
    ...exportCheck.map((c) => `- [ ] ${c}`),
  ];
  return { title, pages, structure, rules, exportCheck, text: lines.join('\n') };
}

/**
 * homework_doc：Word 报告规范。
 * @param {{title?:string, course?:string, template?:boolean}} [input]
 */
function homeworkDoc(input) {
  const o = input || {};
  const title = pick(o, 'title', '（填报告题目）');
  const course = pick(o, 'course', '');
  const rules = [
    '有模板先用模板：封面信息（课程/姓名/学号/班级/日期）逐项填，不留空、不留模板提示语；不要改模板的标题样式和页边距。',
    '标题层级：一级标题、二级标题、三级标题样式统一，编号连续（如 1、1.1、1.1.1），目录能自动生成就别手打。',
    '正文：宋体/仿宋小四或按模板，行距统一，首行缩进 2 字符；段落之间不要空一堆空行。',
    '图表编号：图 1、图 2…表 1、表 2…连续编号，每张图表有标题，正文里引用到（“如图 1 所示”）；截图要清晰、配一句说明。',
    '参考文献/史料来源：只简单列书名/来源清单（如「史料来源」下逐条列书名），不要写“史料严谨版”“转述不编造”“互校”这类过程说明。',
    '文件名规范：报告文件名含姓名学号（如 张三20240001-任务报告.docx，示例），逐字核对，不要多加期中/期末等字。',
    '转 PDF 检查：老师要 PDF 时导出后逐页看——分页没乱、图表没跨页断裂、字体没变、页码连续。',
  ];
  const deAiChecklist = [
    '删掉“综上所述、值得注意的是、首先其次最后”这类套话堆砌，换成学生自己的说法',
    '删掉过程说明和自我表扬（如“本报告严谨地……”），只留内容本身',
    '长句拆短句，一段只说一件事；数字、步骤写具体，别写“显著提升”这种空话',
    '术语用教材叫法；不确定的数据删掉或查证，不要编造',
    '通读一遍，像自己写的一样顺口；太工整的排比句改掉一两处',
  ];
  const lines = [
    `【Word 报告规范】${title}${course ? `（${course}）` : ''}`,
    '',
    '制作规范：',
    ...rules.map((r) => `- ${r}`),
    '',
    '去 AI 味检查清单：',
    ...deAiChecklist.map((c) => `- [ ] ${c}`),
    '',
    '交付前：用 homework_checklist 核对文件名/数量，提交后确认状态是「待批阅」。',
  ];
  return { title, rules, deAiChecklist, text: lines.join('\n') };
}

/**
 * homework_ai_ops：利于 AI 操作的任务规范（给执行作业的 AI 看）。
 * @param {{task?:string}} [input]
 */
function homeworkAiOps(input) {
  const o = input || {};
  const task = pick(o, 'task', '');
  const rules = [
    '任务拆小步：一次只做一步，每步写清输入、操作、产出、验证方法；做完一步再下一步，不要一口气全做完才汇报。',
    '每步可验证：每步有明确的成功标志（文件生成、输出数字、截图状态），验证不过就停，不要假装成功继续往下。',
    '文件路径明确：所有文件写绝对路径或相对工作目录的明确路径，交付时列出文件夹里每个文件名；不要用“刚才那个文件”指代。',
    '禁止乱装：不 pip/npm install 新包、不装新软件，除非学生明确同意；优先用已有工具自带功能。',
    '卡住及时汇报：卡住/报错立刻用大白话说卡在哪、试了什么、需要学生做什么，不要沉默等待、不要只刷英文日志。',
    '余额省钱：能用本地工具就别反复调大模型；同一失败最多重试两次，仍失败就停下来汇报，不要无限重试烧钱。',
    '不编造：数据、截图、老师要求、教材内容都不编造；不确定先查教材/PPT 或问学生。',
    '提交后查状态：提交完回平台确认状态是「待批阅」再汇报完成；已待批阅的不要重复提交/修改。',
    '进度大白话：每完成一个任务用一句话汇报（做到第几个、还剩什么），学生看得懂为准。',
  ];
  const lines = [
    '【AI 操作规范】执行作业时遵守，利于学生检查和接手：',
    ...(task ? [`- 当前任务：${task}`, ''] : []),
    ...rules.map((r, i) => `${i + 1}. ${r}`),
  ];
  return { rules, text: lines.join('\n') };
}

const TOOLS = [
  {
    name: 'homework_brief',
    description: '生成作业任务指令模板（学生信息、交付格式、禁乱装、只要截图、文件名规范等）',
    handler: (args) => homeworkBrief(args || {}),
  },
  {
    name: 'homework_checklist',
    description: '交付前检查清单（文件名、数量、截图真实性、报告填写）',
    handler: (args) => homeworkChecklist(args || {}).text,
  },
  {
    name: 'homework_guard',
    description: '检查计划/命令是否含乱装软件、画假图、破解验证码、代填计分考试等违规',
    handler: (args) => homeworkGuard(args || '').text,
  },
  {
    name: 'homework_portals',
    description: '学习通/智慧职教入口与扫码登录指引（不存账号密码、不绕过验证码）',
    handler: () => homeworkPortals().text,
  },
  {
    name: 'homework_todo',
    description: '把平台作业列表整理成待交清单模板',
    handler: (args) => homeworkTodo(args || {}).text,
  },
  {
    name: 'homework_deadline_reminder',
    description: '生成作业截止提醒文案模板',
    handler: (args) => homeworkDeadlineReminder(args || {}).text,
  },
  {
    name: 'homework_filename',
    description: '生成姓名+学号等规范文件名',
    handler: (args) => homeworkFilename(args || {}).text,
  },
  {
    name: 'homework_textbook',
    description: '做作业前核对教材/PPT：已知课程给教材与章节模板映射，其他课程给空白核对模板，不编造',
    handler: (args) => homeworkTextbook(args || {}).text,
  },
  {
    name: 'homework_terms',
    description: '术语对照表生成/查询（教材叫法优先，查不到提醒查书不编造）',
    handler: (args) => homeworkTerms(args || {}).text,
  },
  {
    name: 'homework_practice',
    description: '实践项目大作业流程模板（读任务书→查教材→最小版本→截图留过程→报告→交付），含深度学习/Jupyter 与 Label Studio 提示',
    handler: (args) => homeworkPractice(args || {}).text,
  },
  {
    name: 'homework_ppt',
    description: 'PPT 制作规范（页数结构、每页要点、字号、真素材配图、讲稿备注、导出检查）',
    handler: (args) => homeworkPpt(args || {}).text,
  },
  {
    name: 'homework_doc',
    description: 'Word 报告规范（模板填写、标题层级、图表编号、史料来源只列书名、转 PDF 与去 AI 味检查）',
    handler: (args) => homeworkDoc(args || {}).text,
  },
  {
    name: 'homework_ai_ops',
    description: '利于 AI 操作的规范（拆小步、可验证、路径明确、禁乱装、卡住汇报、省余额、查待批阅）',
    handler: (args) => homeworkAiOps(args || {}).text,
  },
];

/**
 * dsh 插件入口（防御式注册）。
 * 公开文章说法：插件导出 apply(ctx)，inject=['tools']，ctx.tools.register() 注册工具。
 * 该 API 未在本机 dsh 上核实，因此这里兼容多种可能的注册签名，
 * 任一失败都吞掉异常，保证宿主不被拖垮；纯函数可直接 require 使用。
 */
function apply(ctx) {
  const registered = [];
  try {
    const tools = ctx && (ctx.tools || ctx.tool || null);
    if (!tools) return { registered, note: 'ctx.tools 不可用，跳过注册；纯函数仍可直接调用' };
    const register =
      (typeof tools.register === 'function' && tools.register.bind(tools)) ||
      (typeof tools.registerTool === 'function' && tools.registerTool.bind(tools)) ||
      (typeof tools.add === 'function' && tools.add.bind(tools)) ||
      null;
    if (!register) return { registered, note: '未找到 tools.register，跳过注册；请按本机 dsh 版本核对 API' };

    for (const tool of TOOLS) {
      try {
        // 先试对象式 register({name, description, handler})，
        // 失败再试 register(name, handler)。
        try {
          register({ name: tool.name, description: tool.description, handler: tool.handler, execute: tool.handler });
        } catch (e1) {
          register(tool.name, tool.handler);
        }
        registered.push(tool.name);
      } catch (e2) {
        // 单个工具注册失败不影响其他工具
      }
    }
  } catch (e) {
    // 防御式：插件注册异常不拖垮宿主
  }
  return { registered };
}

module.exports = {
  name: 'dsh-homework-assistant',
  inject: ['tools'],
  apply,
  TOOLS,
  DEFAULT_STUDENT,
  homeworkBrief,
  homeworkChecklist,
  homeworkGuard,
  homeworkPortals,
  homeworkTodo,
  homeworkDeadlineReminder,
  homeworkFilename,
  homeworkTextbook,
  homeworkTerms,
  homeworkPractice,
  homeworkPpt,
  homeworkDoc,
  homeworkAiOps,
  KNOWN_TEXTBOOKS,
  KNOWN_TERMS,
  // snake_case 别名，方便按工具名调用
  homework_brief: homeworkBrief,
  homework_checklist: homeworkChecklist,
  homework_guard: homeworkGuard,
  homework_portals: homeworkPortals,
  homework_todo: homeworkTodo,
  homework_deadline_reminder: homeworkDeadlineReminder,
  homework_filename: homeworkFilename,
  homework_textbook: homeworkTextbook,
  homework_terms: homeworkTerms,
  homework_practice: homeworkPractice,
  homework_ppt: homeworkPpt,
  homework_doc: homeworkDoc,
  homework_ai_ops: homeworkAiOps,
};
