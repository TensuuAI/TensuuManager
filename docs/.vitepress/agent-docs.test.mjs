/**
 * agent-docs.mjs 的自检。
 *
 * 运行：在 docs/ 目录执行 node .vitepress/agent-docs.test.mjs
 *
 * 使用真实的 resolveConfig/createContentLoader 与临时 VitePress 项目，
 * 直接调用生产导出 buildEnd/agentDocsHead，不复制转换逻辑。
 * 最后对手册真实内容做一次全站导出（输出到临时目录，不碰 dist）。
 */

import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createMarkdownRenderer, resolveConfig } from 'vitepress'
import { agentDocsHead, buildEnd, collectNavSeeds, routeOfLinkRef } from './agent-docs.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const docsRoot = path.dirname(here)
const roots = []

const write = (file, content) => {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content, 'utf8')
}

/** 建一个全新的 VitePress 项目并解析配置（设置 createContentLoader 需要的全局配置）。 */
async function makeProject({ files, nav = [], sidebar = {}, title = '夹具站点', description = '夹具站点描述' }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-docs-'))
  roots.push(root)
  write(path.join(root, '.vitepress', 'config.mjs'), `export default ${JSON.stringify({ title, description, themeConfig: { nav, sidebar } })}\n`)
  for (const [relative, content] of Object.entries(files)) write(path.join(root, relative), content)
  const config = await resolveConfig(root)
  return { root, config, dist: path.join(root, '.vitepress', 'dist') }
}

const fixture = {
  'index.md': [
    '---',
    'layout: home',
    'title: "首页：冒号标题"',
    'doc-version: "2026.10.26"',
    'description: >',
    '  多行描述第一句：含冒号',
    '  第二行带 "引号" 与 C:\\Users\\demo',
    'hero:',
    '  name: "天枢 群管家"',
    '  text: "天网恢恢：枢而不漏"',
    '  tagline: 面向多平台社群——含冒号：与 "引号"',
    '  image:',
    '    src: /img/logo.png',
    '    alt: 天枢群管家',
    '  actions:',
    '    - theme: brand',
    '      text: 从安装开始',
    '      link: /指南/首次 使用',
    'features:',
    '  - icon: 🚀',
    '    title: 从安装开始',
    '    details: 运行一个程序，浏览器打开控制台',
    '    link: /指南/首次 使用',
    '---',
    '',
    '## 第一次用？按这条路线走',
    '',
    '1. [首次使用](/指南/首次%20使用)',
    '2. [常见问题](./指南/常见问题#安装失败)',
    '3. [阅读索引](/llms.txt)',
    '4. [带标题](/指南/首次%20使用 "说明：保留")',
    '',
    '![相对图](./img/logo.png)',
    '',
    '| 我想 | 去哪里 |',
    '| --- | --- |',
    '| 控制台 | [控制台](/模块/22_控制台) |',
    '',
    '模板：<code v-pre>{{.nickname}}</code> 必须保持字面值。',
    '',
    '<!-- 内部备注：不要导出 -->',
    '',
    '::: tip 小提示',
    '先备份再操作。',
    ':::',
    '',
    '::: warning 围栏提示',
    '```text',
    '{{.container}} [不是链接](./不存在的页面)',
    '```',
    ':::',
    '',
    '```text',
    '{{.raw}} [不是链接](./不存在的页面)',
    '```',
    '',
    '行内代码 `[不是链接](./不存在的页面)` 也不能改。',
    ''
  ].join('\n'),
  '指南/首次 使用.md': [
    '---',
    'title: "首次 使用"',
    'doc-version: "2026.10.26"',
    '---',
    '',
    '# 首次 使用',
    '',
    '## 启动 程序',
    '',
    '见 [监控方案](../模块/03_监控方案.md#配置)。',
    ''
  ].join('\n'),
  '指南/常见问题.md': [
    '---',
    'title: "常见问题"',
    'doc-version: "2026.10.26"',
    'description: "第一行：含冒号与 \\"转义引号\\""',
    '---',
    '',
    '# 常见问题',
    '',
    '打不开、连不上时先看这里。',
    ''
  ].join('\n'),
  '指南/Agent 使用.md': [
    '---',
    'title: "Agent 使用说明"',
    'doc-version: "2026.10.26"',
    '---',
    '',
    '# Agent 使用说明',
    '',
    '阅读入口先辨别现有工具与授权。',
    ''
  ].join('\n'),
  '模块/03_监控方案.md': [
    '---',
    'title: "监控方案"',
    'doc-version: "2026.10.26"',
    '---',
    '',
    '# 监控方案',
    '',
    '这是监控方案正文。',
    '',
    '相关：[控制台](./22_控制台)、[首次使用](../指南/首次 使用#启动-程序)、[AI](/模块/28_AI%20功能)、[全局设置](./01_全局设置.md)、[自锚](#配置)。',
    '',
    '![示意图](/img/logo.png)',
    '',
    '## 配置',
    '',
    '填关键词。',
    ''
  ].join('\n'),
  '模块/01_全局设置.md': [
    '---',
    'title: "全局设置"',
    'doc-version: "2026.10.26"',
    'description: |',
    '  第一行：含冒号',
    '  第二行带 "引号"',
    '---',
    '',
    '# 全局设置',
    ''
  ].join('\n'),
  '模块/28_AI 功能.md': [
    '---',
    'title: "AI 功能"',
    'doc-version: "2026.10.26"',
    '---',
    '',
    '# AI 功能',
    ''
  ].join('\n'),
  '模块/22_控制台.md': [
    '---',
    'title: "控制台"',
    'doc-version: "2026.10.26"',
    'status: "navigation"',
    '---',
    '',
    '# 控制台',
    ''
  ].join('\n'),
  '模块/内部草稿.md': '---\ntitle: "内部草稿"\nstatus: "internal"\n---\n\n# 内部草稿\n',
  'private/秘密.md': '# 秘密\n',
  '.scratch/draft.md': '# 草稿\n',
  'test/证据.md': '# 证据\n',
  'node_modules/pkg.md': '# 包\n',
  'public/img/logo.png': 'png'
}

const nav = [
  { text: '首页', link: '/' },
  {
    text: '快速入门',
    items: [
      { text: '首次使用', link: '/指南/首次 使用' },
      { text: '常见问题', link: '/指南/常见问题' }
    ]
  },
  {
    text: '功能模块',
    items: [
      { text: '监控方案', link: '/模块/03_监控方案' },
      { text: '全局设置', link: '/模块/01_全局设置' },
      { text: 'AI 功能', link: '/模块/28_AI%20功能' }
    ]
  },
  { text: '参考', items: [{ text: '变量使用指南', link: '/高级功能/变量使用指南' }] },
  { text: 'Agent', items: [{ text: 'Agent 使用说明', link: '/指南/Agent 使用' }] }
]

const sidebar = {
  '/': [
    {
      text: '快速入门指南',
      items: [
        { text: '首次使用', link: '/指南/首次 使用' },
        { text: '常见问题', link: '/指南/常见问题' }
      ]
    },
    {
      text: '功能模块详解',
      items: [
        { text: '监控方案', link: '/模块/03_监控方案' },
        { text: '全局设置', link: '/模块/01_全局设置' },
        { text: 'AI 功能', link: '/模块/28_AI%20功能' }
      ]
    },
    { text: '高级功能', items: [{ text: '变量使用指南', link: '/高级功能/变量使用指南' }] }
  ]
}

const tests = []
const test = (name, fn) => tests.push({ name, fn })

let shared = {}

test('全新 VitePress 项目首跑：生成 llms.txt 与公开页面 md', async () => {
  const project = await makeProject({
    files: {
      ...fixture,
      '高级功能/变量使用指南.md': '---\ntitle: "变量使用指南"\ndoc-version: "2026.10.26"\n---\n\n# 变量使用指南\n\n模板：<code v-pre>{{.user_id}}</code>。\n'
    },
    nav,
    sidebar
  })
  assert.equal(fs.existsSync(project.dist), false)
  const result = await buildEnd(project.config)
  shared = project
  shared.result = result
  assert.ok(fs.existsSync(path.join(project.dist, 'llms.txt')))
  assert.ok(result.files.every((file) => fs.existsSync(file)))
  assert.match(result.files[0], /\.md$/)
})

test('公开集合：仅导航/入口，排除非导航、私有与内部目录', () => {
  const routes = new Set(shared.result.plan.byRoute.keys())
  assert.deepEqual(
    [...routes].sort(),
    ['', '指南/Agent 使用', '指南/首次 使用', '指南/常见问题', '模块/01_全局设置', '模块/03_监控方案', '模块/28_AI 功能', '高级功能/变量使用指南'].sort()
  )
  for (const absent of ['模块/22_控制台', '模块/内部草稿', 'private/秘密', '.scratch/draft', 'test/证据', 'node_modules/pkg']) {
    assert.equal(routes.has(absent), false, `${absent} 不应公开`)
    assert.equal(fs.existsSync(path.join(shared.dist, `${absent}.md`)), false)
  }
})

test('首页：多行 description / 冒号 / 引号按 YAML 解析，输出文字等价内容', () => {
  const home = fs.readFileSync(path.join(shared.dist, 'index.md'), 'utf8')
  assert.match(home, /^# 天枢 群管家/m)
  assert.match(home, /天网恢恢：枢而不漏/)
  assert.match(home, /面向多平台社群——含冒号：与 "引号"/)
  assert.match(home, /## 快速入口/)
  assert.match(home, /## 功能特性/)
  assert.doesNotMatch(home, /layout: home|hero:|features:/)
  assert.match(home, /规范网页：https:\/\/docs\.tensuu\.com\/ ｜ Markdown：\/index\.md ｜ 文档修订：2026\.10\.26/)

  const llms = fs.readFileSync(path.join(shared.dist, 'llms.txt'), 'utf8')
  assert.match(llms, /- \[首页：冒号标题\]\(\/index\.md\)：多行描述第一句：含冒号 第二行带 "引号" 与 C:\\Users\\demo/)
  assert.match(llms, /- \[常见问题\]\(\/指南\/常见问题\.md\)：第一行：含冒号与 "转义引号"/)
  assert.match(llms, /- \[全局设置\]\(\/模块\/01_全局设置\.md\)：第一行：含冒号 第二行带 "引号"/)
})

test('llms 自引用与生成文件：/llms.txt 不按 public 资源校验', () => {
  const home = fs.readFileSync(path.join(shared.dist, 'index.md'), 'utf8')
  assert.match(home, /\[阅读索引\]\(\/llms\.txt\)/)
  assert.ok(fs.existsSync(path.join(shared.dist, 'llms.txt')))
})

test('模板/围栏/行内代码/注释/提示容器', () => {
  const home = fs.readFileSync(path.join(shared.dist, 'index.md'), 'utf8')
  assert.match(home, /`\{\{\.nickname\}\}`/)
  assert.ok(home.includes('```text\n{{.raw}} [不是链接](./不存在的页面)\n```'))
  assert.match(home, /行内代码 `\[不是链接\]\(\.\/不存在的页面\)` 也不能改/)
  assert.doesNotMatch(home, /内部备注|<!--|-->|v-pre/)
  assert.match(home, /> \*\*小提示\*\*/)
  assert.match(home, /> 先备份再操作。/)
})

test('链接标题与提示容器中的代码围栏保持语义', () => {
  const home = fs.readFileSync(path.join(shared.dist, 'index.md'), 'utf8')
  assert.ok(home.includes('[带标题](指南/首次%20使用.md "说明：保留")'))
  assert.ok(home.includes('> ```text\n> {{.container}} [不是链接](./不存在的页面)\n> ```'))
})

test('中文/空格/相对/锚点：链接重写且目标文件真实存在', () => {
  const file = path.join(shared.dist, '模块/03_监控方案.md')
  const page = fs.readFileSync(file, 'utf8')
  assert.match(page, /\[首次使用\]\(\.\.\/指南\/首次%20使用\.md#启动-程序\)/)
  assert.match(page, /\[AI\]\(28_AI%20功能\.md\)/)
  assert.match(page, /\[全局设置\]\(01_全局设置\.md\)/)
  assert.match(page, /\[自锚\]\(#配置\)/)
  assert.match(page, /!\[示意图\]\(\/img\/logo\.png\)/)
  assert.match(page, /\[控制台\]\(\/模块\/22_控制台\.html\)/)
  assert.ok(fs.existsSync(decodeURIComponent(path.resolve(path.dirname(file), '../指南/首次%20使用.md'))))
  assert.equal(fs.existsSync(path.join(shared.dist, '模块/22_控制台.md')), false)
})

test('每页带 canonical 与 doc-version，且无 frontmatter/status 残留', () => {
  for (const entry of shared.result.plan.entries) {
    const text = fs.readFileSync(path.join(shared.dist, entry.exportPath), 'utf8')
    assert.match(text.split('\n')[0], /^> 规范网页：https:\/\/docs\.tensuu\.com\//)
    assert.match(text.split('\n')[0], /文档修订：/)
    assert.doesNotMatch(text, /content-draft|^status:/m)
    assert.equal(text.startsWith('---'), false)
  }
})

test('llms.txt 按阅读/功能/参考/排障/Agent 分组且只含公开链接', () => {
  const llms = fs.readFileSync(path.join(shared.dist, 'llms.txt'), 'utf8')
  for (const group of ['阅读', '功能', '参考', '排障', 'Agent']) {
    assert.match(llms, new RegExp(`^## ${group}$`, 'm'))
  }
  assert.match(llms, /- \[监控方案\]\(\/模块\/03_监控方案\.md\)/)
  assert.match(llms, /- \[AI 功能\]\(\/模块\/28_AI%20功能\.md\)/)
  for (const hidden of ['22_控制台', '内部草稿', '秘密', '证据', 'node_modules', '.scratch', 'content-draft']) {
    assert.equal(llms.includes(hidden), false)
  }
})

test('agentDocsHead：公开页给发现链接，非公开页不给', async () => {
  const head = await agentDocsHead({ page: '模块/03_监控方案.md', siteConfig: shared.config })
  assert.deepEqual(head, [['link', {
    rel: 'alternate',
    type: 'text/markdown',
    href: '/模块/03_监控方案.md',
    title: '监控方案（Markdown 版本）'
  }]])
  assert.equal(await agentDocsHead({ page: '模块/22_控制台.md', siteConfig: shared.config }), undefined)
  const homeHead = await agentDocsHead({ page: 'index.md', siteConfig: shared.config })
  assert.ok(homeHead.some(([tag, attrs]) => tag === 'link' && attrs.rel === 'describedby' && attrs.href === '/llms.txt'))
})

async function expectError(files, extra, pattern) {
  const project = await makeProject({ files, ...extra })
  await assert.rejects(() => buildEnd(project.config), pattern)
}

test('错误：导航指向不存在的页面', async () => {
  await expectError({ 'index.md': '# 首页\n' }, {
    nav: [{ text: '坏', link: '/不存在' }],
    sidebar: {}
  }, /不存在/)
})

test('错误：导航指向 internal 页面', async () => {
  await expectError({
    'index.md': '# 首页\n',
    '内部.md': '---\nstatus: "internal"\n---\n\n# 内部\n'
  }, {
    nav: [{ text: '内部', link: '/内部' }],
    sidebar: {}
  }, /被排除的页面/)
})

test('错误：正文链接目标不存在', async () => {
  await expectError({ 'index.md': '# 首页\n\n[坏链接](./不存在)\n' }, {}, /链接目标不存在/)
})

test('错误：链接越出站点根目录', async () => {
  await expectError({ 'index.md': '# 首页\n\n[逃逸](../../outside)\n' }, {}, /越出站点根目录/)
})

test('错误：本地图片资源不存在', async () => {
  await expectError({ 'index.md': '# 首页\n\n![缺图](/img/missing.png)\n' }, {}, /资源不存在/)
})

test('错误：提示容器未闭合', async () => {
  await expectError({ 'index.md': '# 首页\n\n::: warning\n没闭合\n' }, {}, /提示容器未闭合/)
})

test('错误：导出内容引用项目内部证据路径', async () => {
  await expectError({
    'index.md': '# 首页\n\n执行证据见 docs/test/sample-run/evidence.md，结论见 docs/reports/sample.md。\n'
  }, {}, /项目内部证据路径/)
})

test('代码示例中的普通 test 不按内部路径拦截', async () => {
  const project = await makeProject({
    files: {
      'index.md': '# 首页\n\n```text\nnpm test\n```\n\n单元 test 说明，见本地 test 目录或 pytest 用法。\n'
    }
  })
  const result = await buildEnd(project.config)
  const home = fs.readFileSync(path.join(project.dist, 'index.md'), 'utf8')
  assert.match(home, /npm test/)
  assert.equal(result.files.length > 0, true)
})

/* ------------------------------------------------------------------ */
/* 真实手册：按当前导航全站导出（输出到临时目录）                         */
/* ------------------------------------------------------------------ */

test('真实站点表格：生产 Markdown 渲染不截断代码段竖线与单花括号', async () => {
  const config = await resolveConfig(docsRoot)
  const md = await createMarkdownRenderer(docsRoot, config.markdown, config.site.base, undefined, path.join(docsRoot, 'public'))

  const qa = await md.render(fs.readFileSync(path.join(docsRoot, '功能模块详解/15_问答.md'), 'utf8'))
  const qaRow = (label) => {
    const match = qa.match(new RegExp(`<td>${label}</td>\\s*<td>([\\s\\S]*?)</td>`))
    assert.ok(match, `应找到表格行：${label}`)
    return match[1]
  }
  const qaNew = qaRow('新增全局问答')
  assert.match(qaNew, /<code>模式 fuzzy\|exact\|regex<\/code>/, '代码段内的竖线应完整渲染')
  assert.match(qaNew, /<code>分类 &lt;ID&gt;<\/code>/, '竖线后的分类参数不应丢失')
  assert.match(qaNew, /<code>排序 &lt;n&gt;<\/code>/, '竖线后的排序参数不应丢失')
  assert.doesNotMatch(qaNew, /`/, '表格单元格不应残留裸反引号')
  const qaList = qaRow('列出 / 查看全局问答')
  assert.match(qaList, /<code>查全局问答 \[关键词\.\.\.\] \[状态 已发布\|草稿\] \[第N页\]<\/code>/, '状态取值竖线应完整渲染')
  assert.match(qaList, /<code>查全局问答 &lt;ID&gt;<\/code> 看单条详情/, '竖线后的查询详情不应丢失')

  const vars = await md.render(fs.readFileSync(path.join(docsRoot, '高级功能/变量使用指南.md'), 'utf8'))
  assert.match(vars, /<td><code[^>]*>\{\{user_id\}\}<\/code> 或 <code>\{user_id\}<\/code><\/td>/, '双花括号与单花括号两种写法都应显示')
  assert.match(vars, /<td><code[^>]*>\{\{group_id\}\}<\/code> 或 <code>\{group_id\}<\/code><\/td>/, '群标识两种写法都应显示')
  assert.doesNotMatch(vars, /<td (?:user_id|group_id)=""/, '单花括号不应被解析成单元格属性')
})

test('真实站点：当前导航全站导出、链接落盘、无内部残留', async () => {
  const config = await resolveConfig(docsRoot)
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'agent-docs-real-'))
  roots.push(out)
  config.outDir = out
  const result = await buildEnd(config)

  // 导出合同：导出集合 = nav/sidebar 白名单 + 首页；导出 ⊆ 站点真实页面。
  // 非导航页（真实存在或将来新增）与被排除页一律不导出；不再要求"每个页面都公开"。
  const expected = new Set()
  for (const seed of collectNavSeeds(config.site.themeConfig)) {
    const route = routeOfLinkRef(seed.link)
    if (route !== null) expected.add(route)
  }
  if (config.pages.includes('index.md')) expected.add('')
  assert.deepEqual(
    [...result.plan.byRoute.keys()].sort(),
    [...expected].sort(),
    '导出集合应等于 nav/sidebar 白名单 + 首页'
  )
  for (const page of result.plan.byPage.keys()) {
    assert.ok(config.pages.includes(page), `${page} 不在站点页面中：导出了虚构页面`)
  }
  for (const [route, info] of result.plan.all) {
    if (expected.has(route)) continue
    assert.equal(result.plan.byRoute.has(route), false, `非导航页不应导出：${info.page}`)
    assert.equal(fs.existsSync(path.join(out, `${route}.md`)), false, `非导航页不应有导出文件：${info.page}`)
  }

  // 独立代表断言：不经过 collectNavSeeds 的硬编码代表路由，必须出现在实际导出结果且文件落盘。
  const representativeRoutes = [
    '快速入门指南/首次使用',
    '功能模块详解/28_AI 功能',
    '参考索引/配置与格式',
    '快速入门指南/使用指南'
  ]
  for (const route of representativeRoutes) {
    assert.ok(result.plan.byRoute.has(route), `代表路由应在导出集合中：${route}`)
    assert.ok(fs.existsSync(path.join(out, `${route}.md`)), `代表路由导出文件应存在：${route}`)
  }

  // 真实 label 分组断言：功能先于参考——"功能与参考"入口下的页面归功能，不因 label 含"参考"移组。
  assert.equal(result.plan.byRoute.get('快速入门指南/使用指南')?.group, '功能')
  assert.equal(result.plan.byRoute.get('参考索引/配置与格式')?.group, '参考')
  assert.equal(result.plan.byRoute.get('快速入门指南/首次使用')?.group, '阅读')
  assert.equal(result.plan.byRoute.get('功能模块详解/28_AI 功能')?.group, '功能')

  const llms = fs.readFileSync(path.join(out, 'llms.txt'), 'utf8')
  assert.match(llms, /\/功能模块详解\/28_AI%20功能\.md/)
  assert.equal(llms.includes('%E5%BF%AB'), false)

  const home = fs.readFileSync(path.join(out, 'index.md'), 'utf8')
  assert.match(home, /^# 天枢 群管家/m)
  assert.match(home, /^## 快速入口$/m)
  assert.match(home, /^## 功能特性$/m)
  assert.doesNotMatch(home, /hero:|features:/)
  assert.match(home.split('\n')[0], /文档修订：\S+/)

  const consolePage = fs.readFileSync(path.join(out, '功能模块详解/02_首页与控制面板.md'), 'utf8')
  assert.match(consolePage, /22_控制台\.md/)
  assert.ok(fs.existsSync(path.join(out, '功能模块详解/22_控制台.md')))

  const walkFiles = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((item) => {
    const full = path.join(dir, item.name)
    return item.isDirectory() ? walkFiles(full) : [full]
  })
  for (const file of walkFiles(out).filter((file) => file.endsWith('.md'))) {
    const text = fs.readFileSync(file, 'utf8')
    assert.doesNotMatch(text, /content-draft|^status:/m, `${file} 泄露内部状态`)
    assert.equal(text.startsWith('---'), false, `${file} 残留 frontmatter`)
    assert.doesNotMatch(text, /docs\/(test|reports)\//, `${file} 泄露项目内部证据路径`)
    for (const match of text.matchAll(/\]\(([^)\s]+\.md(?:#[^)]*)?)\)/g)) {
      const target = decodeURIComponent(match[1].split('#')[0])
      assert.ok(fs.existsSync(path.resolve(path.dirname(file), target)), `${file} 链接目标不存在：${match[1]}`)
    }
  }

  const head = await agentDocsHead({ page: 'index.md', siteConfig: config })
  assert.ok(head.some(([tag, attrs]) => tag === 'link' && attrs.rel === 'alternate' && attrs.href === '/index.md'))
})

let failed = 0
for (const { name, fn } of tests) {
  try {
    await fn()
    console.log(`ok - ${name}`)
  } catch (error) {
    failed += 1
    console.error(`not ok - ${name}`)
    console.error(String(error?.stack || error).split('\n').slice(0, 8).join('\n'))
  }
}

for (const root of roots) fs.rmSync(root, { recursive: true, force: true })
console.log(`\n${tests.length - failed}/${tests.length} passed`)
if (failed) process.exit(1)
