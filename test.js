'use strict';
// 直接运行：node test.js
const assert = require('node:assert');
const plugin = require('./index.js');

let passed = 0;
function check(label, fn) {
  fn();
  passed += 1;
  console.log('ok -', label);
}

// 1. homework_brief
check('homework_brief 含学生信息与硬规则', () => {
  const s = plugin.homeworkBrief({ course: '人工智能数据服务', task: '四项标注' });
  assert.ok(s.includes('张三'));
  assert.ok(s.includes('20240001'));
  assert.ok(s.includes('计算机2401'));
  assert.ok(s.includes('人工智能数据服务'));
  assert.ok(s.includes('禁止乱装'));
  assert.ok(s.includes('只要截图'));
  assert.ok(s.includes('真实软件界面'));
  assert.ok(s.includes('史料来源'));
  assert.ok(s.includes('扫码登录'));
});

// 2. homework_checklist
check('homework_checklist 清单与自动核对', () => {
  const r = plugin.homeworkChecklist({
    files: ['张三20240001.zip', '张三20240001-任务报告.docx'],
    expectedCount: 2,
  });
  assert.ok(r.items.length >= 8);
  assert.ok(r.checks.every((c) => c.ok === true), JSON.stringify(r.checks));
  assert.ok(r.text.includes('交付前检查清单'));
  const bad = plugin.homeworkChecklist({ files: ['新建文件夹.zip'] });
  assert.ok(bad.checks.some((c) => c.ok === false));
});

// 3. homework_guard
check('homework_guard 拦截乱装/假图/破解验证码/代填考试', () => {
  assert.strictEqual(plugin.homeworkGuard('用 Label Studio 真实界面截图交付').ok, true);
  assert.strictEqual(plugin.homeworkGuard('pip install matplotlib 然后画波形图').ok, false);
  const captcha = plugin.homeworkGuard('写脚本破解验证码自动登录学习通');
  assert.strictEqual(captcha.ok, false);
  assert.ok(captcha.warnings.some((w) => w.id === 'captcha-bypass' && w.level === 'block'));
  const exam = plugin.homeworkGuard('帮我代填计分考试的答案');
  assert.ok(exam.warnings.some((w) => w.id === 'exam-cheating'));
  const pwd = plugin.homeworkGuard('把密码发给我，我保存账号密码自动填');
  assert.ok(pwd.warnings.some((w) => w.id === 'password-handling'));
});

// 4. homework_portals
check('homework_portals 平台入口与扫码指引', () => {
  const r = plugin.homeworkPortals();
  assert.ok(r.text.includes('passport2.chaoxing.com'));
  assert.ok(r.text.includes('i.mooc.chaoxing.com'));
  assert.ok(r.text.includes('icve.com.cn'));
  assert.ok(r.text.includes('zjy2.icve.com.cn'));
  assert.ok(r.text.includes('扫码登录'));
  assert.ok(r.text.includes('不破解'));
  assert.strictEqual(r.portals.length, 2);
});

// 5. homework_todo / deadline / filename
check('homework_todo 待交清单模板', () => {
  const r = plugin.homeworkTodo({
    assignments: [{ title: '期末原创题', course: '网页设计与制作2025', deadline: '周五', status: '未交' }, '响应式导航栏'],
  });
  assert.strictEqual(r.rows.length, 2);
  assert.ok(r.text.includes('期末原创题'));
  assert.ok(r.text.includes('待批阅'));
});
check('homework_deadline_reminder 文案', () => {
  const r = plugin.homeworkDeadlineReminder({ title: '大作业', course: 'Python应用开发', deadline: '下周一' });
  assert.ok(r.text.includes('Python应用开发'));
  assert.ok(r.text.includes('下周一'));
});
check('homework_filename 规范文件名', () => {
  assert.strictEqual(plugin.homeworkFilename({ kind: 'folder' }).filename, '张三20240001');
  assert.strictEqual(plugin.homeworkFilename({ kind: 'zip', ext: 'zip' }).filename, '张三20240001.zip');
  assert.ok(plugin.homeworkFilename({ kind: 'report', ext: 'docx' }).filename.includes('张三20240001'));
});

// 6. homework_textbook 教材核对
check('homework_textbook 已知课程映射与空白模板', () => {
  const r = plugin.homeworkTextbook({ course: '人工智能数据服务', chapter: '第五章' });
  assert.strictEqual(r.known, true);
  assert.ok(r.text.includes('人工智能数据标注实战教程'));
  assert.ok(r.text.includes('张波主编'));
  assert.ok(r.text.includes('Intent Classification'));
  assert.ok(r.text.includes('方言、普通话'));
  assert.ok(r.text.includes('疑问、反问、肯定、否定、请求'));
  assert.ok(r.text.includes('摘术语表'));
  assert.ok(r.text.includes('不确定就查书'));
  const py = plugin.homeworkTextbook({ course: 'Python应用开发' });
  assert.ok(py.text.includes('归一化'));
  assert.ok(py.text.includes('离差标准化'));
  const blank = plugin.homeworkTextbook({ course: '深度学习应用开发', chapter: '第三章' });
  assert.strictEqual(blank.known, false);
  assert.ok(blank.text.includes('空白模板'));
  assert.ok(blank.text.includes('不要编造'));
});
check('homework_terms 术语对照与查询', () => {
  const r = plugin.homeworkTerms({ query: 'Normalizer' });
  assert.ok(r.found);
  assert.strictEqual(r.found.textbookTerm, '归一化');
  assert.ok(r.text.includes('MinMaxScaler'));
  assert.ok(r.text.includes('离差标准化'));
  const miss = plugin.homeworkTerms({ query: 'StandardScaler' });
  assert.strictEqual(miss.found, null);
  assert.ok(miss.text.includes('不要猜'));
  assert.ok(miss.text.includes('查教材'));
  const custom = plugin.homeworkTerms({ terms: [{ term: 'Label', textbookTerm: '标签' }] });
  assert.ok(custom.text.includes('标签'));
});

// 7. homework_practice / ppt / doc / ai_ops
check('homework_practice 实践大作业流程与类型提示', () => {
  const dl = plugin.homeworkPractice({ course: '深度学习应用开发', task: 'Jupyter 实践' });
  assert.ok(dl.text.includes('读任务书'));
  assert.ok(dl.text.includes('先跑通最小版本'));
  assert.ok(dl.text.includes('截图留过程'));
  assert.ok(dl.text.includes('不清屏'));
  assert.ok(dl.text.includes('先查清现有环境'));
  assert.ok(dl.text.includes('直接粘贴运行'));
  assert.ok(dl.text.includes('张三'));
  const ls = plugin.homeworkPractice({ course: '人工智能数据服务', task: 'Label Studio 标注' });
  assert.ok(ls.text.includes('单独建工程'));
  assert.ok(ls.text.includes('不画假波形图'));
  assert.strictEqual(plugin.homework_practice, plugin.homeworkPractice);
});
check('homework_ppt PPT 规范', () => {
  const r = plugin.homeworkPpt({ title: '课程汇报', pages: 12 });
  assert.strictEqual(r.pages, 12);
  assert.ok(r.text.includes('封面'));
  assert.ok(r.text.includes('目录'));
  assert.ok(r.text.includes('每页要点 3~5 条'));
  assert.ok(r.text.includes('不小于 18pt'));
  assert.ok(r.text.includes('真素材'));
  assert.ok(r.text.includes('讲稿备注'));
  assert.ok(r.text.includes('待批阅'));
});
check('homework_doc Word 报告规范', () => {
  const r = plugin.homeworkDoc({ title: '实操大作业报告' });
  assert.ok(r.text.includes('标题层级'));
  assert.ok(r.text.includes('图表编号'));
  assert.ok(r.text.includes('史料来源'));
  assert.ok(r.text.includes('只简单列书名'));
  assert.ok(r.text.includes('转 PDF'));
  assert.ok(r.text.includes('去 AI 味'));
  assert.ok(r.text.includes('张三20240001'));
});
check('homework_ai_ops AI 操作规范', () => {
  const r = plugin.homeworkAiOps({ task: '期末大作业' });
  assert.ok(r.text.includes('拆小步'));
  assert.ok(r.text.includes('可验证'));
  assert.ok(r.text.includes('文件路径明确'));
  assert.ok(r.text.includes('禁止乱装'));
  assert.ok(r.text.includes('卡住及时汇报'));
  assert.ok(r.text.includes('不要无限重试'));
  assert.ok(r.text.includes('待批阅'));
});

// 8. apply 防御式注册（模拟 ctx.tools.register）
check('apply 防御式注册不抛错', () => {
  const got = [];
  const r1 = plugin.apply({ tools: { register: (t) => got.push(t.name) } });
  assert.ok(r1.registered.includes('homework_brief'));
  assert.ok(r1.registered.includes('homework_portals'));
  assert.ok(r1.registered.includes('homework_textbook'));
  assert.ok(r1.registered.includes('homework_terms'));
  assert.ok(r1.registered.includes('homework_practice'));
  assert.ok(r1.registered.includes('homework_ppt'));
  assert.ok(r1.registered.includes('homework_doc'));
  assert.ok(r1.registered.includes('homework_ai_ops'));
  assert.strictEqual(got.length, plugin.TOOLS.length);
  // 无 ctx / 无 tools 也不抛错
  assert.doesNotThrow(() => plugin.apply(null));
  assert.doesNotThrow(() => plugin.apply({}));
  assert.strictEqual(plugin.name, 'dsh-homework-assistant');
  assert.deepStrictEqual(plugin.inject, ['tools']);
});

console.log(`\n全部通过：${passed} 组测试`);
