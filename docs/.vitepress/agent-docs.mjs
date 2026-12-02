/**
 * 手册 Agent 可读导出：/llms.txt + 逐页 .md + 首次 HTML 的 Markdown 发现链接。
 *
 * 约束：
 * - 只用 Node 标准库与 VitePress 已安装的 createContentLoader / buildEnd / transformHead。
 * - 公开集合 = nav/sidebar 白名单 + 首页；私有一律拒绝，不递归扩展。
 * - 仅服务当前站点：base=/、cleanUrls=false、canonical 域名为 https://docs.tensuu.com。
 * - 首页输出 hero/features 的文字等价内容；不输出 frontmatter；不新增发布事实。
 */

import fs from 'node:fs'
import path from 'node:path'
import { createContentLoader } from 'vitepress'

export class AgentDocsError extends Error {
  constructor(message) {
    super(`[agent-docs] ${message}`)
    this.name = 'AgentDocsError'
  }
}

export const ORIGIN = 'https://docs.tensuu.com'
export const GROUPS = ['阅读', '功能', '参考', '排障', 'Agent']

const posix = path.posix
const slash = (value) => String(value ?? '').replace(/\\/g, '/')

/** 位于这些路径段下的页面永不导出。 */
const EXCLUDED_SEGMENTS = new Set([
  '.scratch', '.vitepress', 'node_modules', 'dist', 'cache', 'public',
  'test', 'tests', '__tests__', 'private', 'internal', 'draft',
  '内部', '私有', '测试', '草稿'
])

const INTERNAL_FLAGS = ['private', 'internal', 'hidden', 'draft', 'unpublished']
const INTERNAL_STATUSES = new Set([
  'internal', 'private', 'draft', 'wip', 'hidden', 'deprecated', 'removed', 'blocked', 'no-merge'
])

const ASSET_EXT_RE = /\.(png|jpe?g|gif|svg|webp|avif|ico|pdf|zip|txt|json|mp4|webm|mp3|woff2?|ttf)$/i

/** 本次构建生成、校验资源时不应要求其预先存在于 public/ 的文件。 */
const GENERATED_FILES = new Set(['llms.txt'])

const CONTAINER_LABELS = { tip: '提示', info: '信息', warning: '注意', danger: '警告', details: '详情' }
const LINK_RE = /(!?)\[([^\]]*)\]\(\s*(<[^>]*>|[^)]*?)(\s+(?:"[^"]*"|'[^']*'))?\s*\)/g

/* ------------------------------------------------------------------ */
/* 路由与 URL                                                          */
/* ------------------------------------------------------------------ */

function decodeMaybe(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** 中文保持可读，只转义会破坏 URL 的字符。 */
function encodeSegment(segment) {
  return segment.replace(/%/g, '%25').replace(/ /g, '%20').replace(/#/g, '%23').replace(/\?/g, '%3F')
}

function encodePath(route) {
  return route.split('/').filter(Boolean).map(encodeSegment).join('/')
}

function routeOfPage(page, rewrites = {}) {
  const mapped = slash(rewrites.map?.[page] ?? page)
  let route = mapped.replace(/\.md$/i, '')
  if (route === 'index') return ''
  return route.replace(/\/index$/, '')
}

export function routeOfLinkRef(raw) {
  let target = String(raw ?? '').trim()
  if (!target) return null
  if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('//')) return null
  const hash = target.indexOf('#')
  if (hash >= 0) target = target.slice(0, hash)
  const query = target.indexOf('?')
  if (query >= 0) target = target.slice(0, query)
  target = decodeMaybe(target).replace(/\.(md|html)$/i, '').replace(/^\/+/, '')
  if (!target || target.endsWith('/')) target += 'index'
  target = posix.normalize(target)
  if (target === '.' || target === 'index') return ''
  return target.replace(/\/index$/, '')
}

function htmlUrl(route) {
  return route === '' ? '/' : `/${encodePath(route)}.html`
}

function mdUrl(route) {
  return route === '' ? '/index.md' : `/${encodePath(route)}.md`
}

function exportPath(route) {
  return route === '' ? 'index.md' : `${route}.md`
}

/* ------------------------------------------------------------------ */
/* 公开集合                                                            */
/* ------------------------------------------------------------------ */

function stripFrontmatter(src) {
  return String(src ?? '')
    .replace(/^\uFEFF/, '')
    .replace(/^---[ \t]*\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/, '')
}

function isExcludedPage(page, frontmatter) {
  const segments = slash(page).split('/')
  const hit = segments.find((segment) => EXCLUDED_SEGMENTS.has(segment))
  if (hit) return `路径段被排除（${hit}）`
  const file = segments[segments.length - 1] || ''
  if (file.startsWith('.') || file.startsWith('_')) return '文件以 . 或 _ 开头'
  if (routeOfPage(page) === '404') return '404 页面'
  for (const flag of INTERNAL_FLAGS) if (frontmatter[flag]) return `frontmatter ${flag}`
  if (frontmatter.publish === false || frontmatter.published === false) return 'frontmatter 声明未发布'
  const status = frontmatter.status
  if (typeof status === 'string' && INTERNAL_STATUSES.has(status.trim().toLowerCase())) {
    return `status: ${status}`
  }
  return null
}

export function collectNavSeeds(themeConfig = {}) {
  const seeds = []
  const walk = (items, label) => {
    for (const item of items || []) {
      if (!item || typeof item !== 'object') continue
      if (typeof item.link === 'string' && item.link.trim()) seeds.push({ link: item.link, label })
      if (Array.isArray(item.items)) walk(item.items, label || item.text || '')
    }
  }

  const tops = []
  if (Array.isArray(themeConfig.nav)) tops.push(...themeConfig.nav)
  const sidebar = themeConfig.sidebar
  if (Array.isArray(sidebar)) tops.push(...sidebar)
  else if (sidebar && typeof sidebar === 'object') {
    for (const value of Object.values(sidebar)) if (Array.isArray(value)) tops.push(...value)
  }

  for (const top of tops) {
    if (!top || typeof top !== 'object') continue
    if (typeof top.link === 'string' && top.link.trim()) seeds.push({ link: top.link, label: top.text || '' })
    walk(top.items, top.text || '')
  }
  return seeds
}

/**
 * 读取公开页面并生成导出计划。
 * 需要已解析的 VitePress 配置（buildEnd/transformHead 上下文或 resolveConfig 之后）。
 */
async function buildPlan(siteConfig) {
  if (!siteConfig?.srcDir || !siteConfig?.outDir) throw new AgentDocsError('缺少已解析的 srcDir/outDir')
  if (!globalThis.VITEPRESS_CONFIG) {
    throw new AgentDocsError('createContentLoader 需要先解析 VitePress 配置')
  }

  const pages = (siteConfig.pages ?? []).map(slash).filter(Boolean)
  if (!pages.length) throw new AgentDocsError('siteConfig.pages 为空')

  const loader = createContentLoader('**/*.md', { includeSrc: true })
  const loaded = await loader.load(pages.map((page) => path.join(siteConfig.srcDir, page)))
  if (loaded.length !== pages.length) throw new AgentDocsError('内容加载结果与 siteConfig.pages 数量不一致')

  const all = new Map()
  pages.forEach((page, index) => {
    const route = routeOfPage(page, siteConfig.rewrites)
    if (all.has(route)) throw new AgentDocsError(`路由重复：${route}`)
    const data = loaded[index]
    if (!data.src) throw new AgentDocsError(`无法读取页面源码：${page}`)
    all.set(route, {
      page,
      route,
      frontmatter: data.frontmatter ?? {},
      body: stripFrontmatter(data.src),
      excluded: isExcludedPage(page, data.frontmatter ?? {})
    })
  })

  const plan = {
    title: siteConfig.site?.title || '文档',
    description: siteConfig.site?.description || '',
    outDir: slash(siteConfig.outDir),
    publicDir: siteConfig.publicDir,
    entries: [],
    byRoute: new Map(),
    byPage: new Map(),
    all
  }

  const routes = []
  const seen = new Set()
  for (const seed of collectNavSeeds(siteConfig.site?.themeConfig ?? {})) {
    const route = routeOfLinkRef(seed.link)
    if (route === null || seen.has(route)) continue
    seen.add(route)
    const page = all.get(route)
    if (!page) throw new AgentDocsError(`公开入口指向不存在的页面：${seed.link}`)
    if (page.excluded) throw new AgentDocsError(`公开入口指向被排除的页面：${seed.link}（${page.excluded}）`)
    routes.push({ route, label: seed.label })
  }
  if (all.has('') && !seen.has('')) routes.push({ route: '', label: '首页' })

  for (const { route, label } of routes) {
    const page = all.get(route)
    const isHome = route === '' || page.frontmatter.layout === 'home'
    const title = String(
      page.frontmatter.title
      || (isHome ? page.frontmatter.hero?.name : '')
      || route
      || plan.title
    ).trim()
    const entry = {
      ...page,
      title,
      isHome,
      exportPath: exportPath(route),
      mdUrl: mdUrl(route),
      htmlUrl: htmlUrl(route),
      canonical: `${ORIGIN}${htmlUrl(route)}`,
      docVersion: page.frontmatter['doc-version'] ? String(page.frontmatter['doc-version']) : '未标注',
      group: groupFor(label, page)
    }
    entry.description = describe(entry)
    plan.entries.push(entry)
    plan.byRoute.set(route, entry)
    plan.byPage.set(page.page, entry)
  }

  plan.entries.sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group))
  plan.llmsUrl = '/llms.txt'
  return plan
}

/** 参考/附录类模式一处定义，label 与 own 共用，避免级联里重复。 */
const REFERENCE_RE = /高级|参考|附录|变量|权限|语法|api/i

/** label 的分组匹配表：按序首个命中生效；功能先于参考，含"参考"的功能入口（如"功能与参考"）归功能。 */
const LABEL_GROUP_MATCHERS = [
  ['阅读', /理解|核心概念|概念|入门|首页|开始使用|产品概述|概述|开始|指南|阅读|start|guide/i],
  ['功能', /功能|模块|设置|管理|监控|机器人/],
  ['参考', REFERENCE_RE]
]

function groupFor(label, page) {
  const own = `${page.route} ${page.frontmatter.title || ''}`
  if (/agent|智能体/i.test(own)) return 'Agent'
  if (/常见问题|faq|故障|排查|排障|troubleshoot/i.test(own)) return '排障'
  for (const [group, re] of LABEL_GROUP_MATCHERS) if (re.test(label)) return group
  if (REFERENCE_RE.test(own)) return '参考'
  if (/功能|模块|设置|管理|监控|机器人|方案|卡片|名单|问答|公告|日志|任务|投票|转发|线索|提示|审核|统计|禁言|踢人|名片|群资料/i.test(own)) return '功能'
  if (/入门|概述|介绍|开始|指南|总览|guide|start/i.test(own)) return '阅读'
  return '参考'
}

function oneLine(text) {
  const plain = String(text).replace(/\s+/g, ' ').trim()
  return plain.length > 80 ? `${Array.from(plain).slice(0, 80).join('')}…` : plain
}

function describe(entry) {
  const declared = typeof entry.frontmatter.description === 'string' ? entry.frontmatter.description : ''
  const text = declared || (entry.isHome ? entry.frontmatter.hero?.tagline : '')
  if (text) return oneLine(text)
  const line = entry.body.split(/\r?\n/).find((item) => item.trim() && !/^[#>\-|:]/.test(item.trim())) || ''
  return oneLine(
    line.replace(/<code[^>]*>([\s\S]*?)<\/code>/g, '$1')
      .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/[`*_>#]/g, '')
  )
}

/* ------------------------------------------------------------------ */
/* 链接与 Markdown 转换                                                */
/* ------------------------------------------------------------------ */

function inlineCode(text) {
  const longest = (String(text).match(/`+/g) || []).reduce((max, run) => Math.max(max, run.length), 0)
  const fence = '`'.repeat(longest + 1)
  return `${fence}${text}${fence}`
}

/** 只转换不在行内代码里的片段。 */
function mapOutsideCode(line, fn) {
  let out = ''
  let index = 0
  while (index < line.length) {
    const tick = line.indexOf('`', index)
    if (tick < 0) return out + fn(line.slice(index))
    out += fn(line.slice(index, tick))
    const run = /^`+/.exec(line.slice(tick))[0]
    const end = line.indexOf(run, tick + run.length)
    if (end < 0) return out + line.slice(tick)
    out += line.slice(tick, end + run.length)
    index = end + run.length
  }
  return out
}

function currentDir(entry) {
  return entry.route === '' ? '' : posix.dirname(entry.route)
}

function resolveAsset(plan, entry, target) {
  const decoded = decodeMaybe(target)
  const normalized = posix.normalize(
    decoded.startsWith('/') ? decoded.slice(1) : posix.join(currentDir(entry), decoded)
  ).replace(/^\/+/, '')
  if (normalized.startsWith('..')) throw new AgentDocsError(`${entry.page}：资源路径越界：${target}`)
  if (!GENERATED_FILES.has(normalized) && plan.publicDir) {
    if (!fs.existsSync(path.join(plan.publicDir, normalized))) {
      throw new AgentDocsError(`${entry.page}：资源不存在：${target}（应为 public/${normalized}）`)
    }
  }
  return `/${encodePath(normalized)}`
}

function resolveRouteForLink(entry, decoded) {
  const raw = decoded.startsWith('/') ? decoded : posix.join(currentDir(entry), decoded)
  const route = routeOfLinkRef(raw)
  if (route && (route === '..' || route.startsWith('../'))) {
    throw new AgentDocsError(`${entry.page}：链接越出站点根目录：${decoded}`)
  }
  return route
}

function rewriteTarget(plan, entry, target) {
  const raw = String(target).trim()
  if (!raw || raw.startsWith('#')) return raw
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || raw.startsWith('//')) return raw

  const hashIndex = raw.indexOf('#')
  const hash = hashIndex >= 0 ? raw.slice(hashIndex) : ''
  let withoutHash = hashIndex >= 0 ? raw.slice(0, hashIndex) : raw
  const queryIndex = withoutHash.indexOf('?')
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex) : ''
  if (queryIndex >= 0) withoutHash = withoutHash.slice(0, queryIndex)
  if (!withoutHash) return raw

  const decoded = decodeMaybe(withoutHash)
  if (ASSET_EXT_RE.test(decoded)) return `${resolveAsset(plan, entry, withoutHash)}${hash}`

  const route = resolveRouteForLink(entry, decoded)
  if (route === null) return raw
  const page = plan.all.get(route)
  if (!page) throw new AgentDocsError(`${entry.page}：链接目标不存在：${raw}`)
  if (page.excluded) throw new AgentDocsError(`${entry.page}：链接指向被排除的页面：${raw}（${page.excluded}）`)

  const publicEntry = plan.byRoute.get(route)
  if (!publicEntry) return `${htmlUrl(route)}${query}${hash}`
  const from = posix.dirname(entry.exportPath) === '.' ? '' : posix.dirname(entry.exportPath)
  return `${posix.relative(from, publicEntry.exportPath).replace(/ /g, '%20')}${query}${hash}`
}

function rewriteLinks(line, entry, plan) {
  return line.replace(LINK_RE, (whole, bang, label, rawTarget, title = '') => {
    const target = rawTarget.startsWith('<') && rawTarget.endsWith('>') ? rawTarget.slice(1, -1) : rawTarget
    return `${bang}[${label}](${rewriteTarget(plan, entry, target)}${title})`
  })
}

/** VitePress 扩展语法转普通 Markdown；代码围栏内逐字保留。 */
function transformBody(body, entry, plan) {
  const out = []
  const containers = []
  let fence = null
  let inComment = false

  const emit = (line) => {
    out.push(containers.length ? `${'> '.repeat(containers.length)}${line}`.trimEnd() : line)
  }

  for (const line of String(body).split(/\r?\n/)) {
    const fenceMatch = /^\s*(`{3,}|~{3,})/.exec(line)
    if (fence) {
      if (fenceMatch && fenceMatch[1][0] === fence[0] && fenceMatch[1].length >= fence.length) fence = null
      emit(line)
      continue
    }
    if (fenceMatch) {
      fence = fenceMatch[1]
      emit(line)
      continue
    }
    if (inComment) {
      if (line.includes('-->')) inComment = false
      continue
    }

    if (/^\s*:::\s*$/.test(line)) {
      if (!containers.length) throw new AgentDocsError(`${entry.page}：提示容器闭合标记没有对应的开始`)
      containers.pop()
      continue
    }
    const container = /^\s*:::\s*([A-Za-z\u4e00-\u9fa5-]+)?\s*(.*)$/.exec(line)
    if (container) {
      const type = (container[1] || '').toLowerCase()
      const label = container[2] || CONTAINER_LABELS[type] || container[1] || ''
      containers.push(type)
      emit(label ? `**${label}**` : '')
      continue
    }

    let text = line.replace(/<!--[\s\S]*?-->/g, '')
    const openComment = text.indexOf('<!--')
    if (openComment >= 0) {
      text = text.slice(0, openComment)
      inComment = true
    }
    text = text.replace(/<code\s+v-pre\s*>([\s\S]*?)<\/code>/g, (_, literal) => inlineCode(literal))
    emit(mapOutsideCode(text, (chunk) => rewriteLinks(chunk, entry, plan)))
  }

  if (fence) throw new AgentDocsError(`${entry.page}：代码围栏未闭合`)
  if (containers.length) throw new AgentDocsError(`${entry.page}：提示容器未闭合`)
  return out.join('\n')
}

function renderHome(frontmatter, body, entry, plan) {
  const hero = frontmatter.hero && typeof frontmatter.hero === 'object' ? frontmatter.hero : {}
  const out = [`# ${hero.name || entry.title}`]
  if (hero.text) out.push('', `> ${hero.text}`)
  if (hero.tagline) out.push('', String(hero.tagline))
  if (hero.image?.src) {
    out.push('', `![${hero.image.alt || hero.name || ''}](${resolveAsset(plan, entry, hero.image.src)})`)
  }

  const actions = Array.isArray(hero.actions) ? hero.actions : []
  if (actions.length) {
    out.push('', '## 快速入口', '')
    for (const action of actions) {
      out.push(`- [${action.text || action.link || ''}](${rewriteTarget(plan, entry, action.link || '')})`)
    }
  }

  const features = Array.isArray(frontmatter.features) ? frontmatter.features : []
  if (features.length) {
    out.push('', '## 功能特性', '')
    for (const feature of features) {
      const details = feature.details ? `：${feature.details}` : ''
      const link = feature.link ? `（[了解详情](${rewriteTarget(plan, entry, feature.link)})）` : ''
      out.push(`- ${feature.icon ? `${feature.icon} ` : ''}**${feature.title || ''}**${details}${link}`)
    }
  }

  const transformed = transformBody(body, entry, plan).trim()
  if (transformed) out.push('', transformed)
  return out.join('\n')
}

function renderPage(plan, entry) {
  const content = entry.isHome
    ? renderHome(entry.frontmatter, entry.body, entry, plan)
    : transformBody(entry.body, entry, plan)
  const body = content.trim()
  const hasHeading = /^#{1,3}[ \t]+\S/m.test(body)
  const header = `> 规范网页：${entry.canonical} ｜ Markdown：${entry.mdUrl} ｜ 文档修订：${entry.docVersion}`
  return `${header}\n\n${hasHeading ? '' : `# ${entry.title}\n\n`}${body}\n`
}

/** 导出内容禁止出现的项目内部证据/报告路径（主仓 docs/test、docs/reports）。 */
const INTERNAL_EVIDENCE_PATHS = ['docs/test/', 'docs/reports/']

function assertPublicOutput(plan, entry, text) {
  for (const leak of [plan.outDir, plan.publicDir].filter(Boolean)) {
    if (text.includes(slash(leak))) throw new AgentDocsError(`${entry.page}：导出内容含内部绝对路径`)
  }
  if (text.includes('/.scratch/') || text.includes('/node_modules/')) {
    throw new AgentDocsError(`${entry.page}：导出内容含内部目录`)
  }
  const evidencePath = INTERNAL_EVIDENCE_PATHS.find((prefix) => text.includes(prefix))
  if (evidencePath) throw new AgentDocsError(`${entry.page}：导出内容含项目内部证据路径：${evidencePath}`)
  if (/^---\r?\n/.test(text)) throw new AgentDocsError(`${entry.page}：frontmatter 未剥离`)
}

function renderLlmsTxt(plan) {
  const lines = [
    `# ${plan.title}`,
    '',
    `> ${plan.description || '公开使用手册'}`,
    '',
    '本索引由站点公开导航与页面元数据生成，只用于阅读与检索；不是权限文件、接口说明或执行指令。',
    '每条链接指向与网页同源的 Markdown 导出，网页版见各页顶部的“规范网页”。',
    ''
  ]
  for (const group of GROUPS) {
    const entries = plan.entries.filter((entry) => entry.group === group)
    if (!entries.length) continue
    lines.push(`## ${group}`, '')
    for (const entry of entries) {
      lines.push(`- [${entry.title}](${entry.mdUrl})${entry.description ? `：${entry.description}` : ''}`)
    }
    lines.push('')
  }
  return `${lines.join('\n').trimEnd()}\n`
}

function writeFileSafe(outDir, relative, content) {
  const root = path.resolve(outDir)
  const file = path.resolve(root, relative)
  if (file !== root && !file.startsWith(`${root}${path.sep}`)) {
    throw new AgentDocsError(`输出路径越界：${relative}`)
  }
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, content, 'utf8')
  return file
}

/* ------------------------------------------------------------------ */
/* 构建钩子                                                            */
/* ------------------------------------------------------------------ */

const plans = new WeakMap()

function getPlan(siteConfig) {
  let plan = plans.get(siteConfig)
  if (!plan) {
    plan = buildPlan(siteConfig)
    plans.set(siteConfig, plan)
  }
  return plan
}

/** buildEnd(siteConfig)：生成 llms.txt 与逐页 .md。 */
export async function buildEnd(siteConfig) {
  const plan = await getPlan(siteConfig)
  const files = []
  for (const entry of plan.entries) {
    const text = renderPage(plan, entry)
    assertPublicOutput(plan, entry, text)
    files.push(writeFileSafe(plan.outDir, entry.exportPath, text))
  }
  const llms = renderLlmsTxt(plan)
  files.push(writeFileSafe(plan.outDir, 'llms.txt', llms))
  return { plan, files, llms }
}

/**
 * transformHead(context)：为公开页面补充 Markdown 发现链接，只作用于构建出的初始 HTML。
 * @returns {Promise<Array<[string, Record<string,string>]>|undefined>}
 */
export async function agentDocsHead(context) {
  const plan = await getPlan(context.siteConfig)
  const entry = plan.byPage.get(slash(context.page))
  if (!entry) return undefined
  const links = [[
    'link',
    { rel: 'alternate', type: 'text/markdown', href: entry.mdUrl, title: `${entry.title}（Markdown 版本）` }
  ]]
  if (entry.route === '') links.push(['link', { rel: 'describedby', href: plan.llmsUrl, title: 'llms.txt 阅读索引' }])
  return links
}
