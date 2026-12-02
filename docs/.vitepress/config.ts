import { defineConfig } from 'vitepress'
import { buildEnd, agentDocsHead, ORIGIN } from './agent-docs.mjs'

export default defineConfig({
  title: '天枢群管家',
  description: '智能群组管理系统 - 高效管理、智能监控、自动化运营',
  lang: 'zh-CN',
  sitemap: { hostname: ORIGIN },
  buildEnd: async (siteConfig) => { await buildEnd(siteConfig) },
  transformHead: (context) => agentDocsHead(context),
  head: [['link', { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' }]],
  vite: {
    server: {
      // 5173/5174 落在本机系统保留端口区，使用可绑定的端口。
      port: 5273
    }
  },
  themeConfig: {
    sidebarMenuLabel: '目录',
    outline: { label: '本页内容' },
    returnToTopLabel: '返回顶部',
    docFooter: { prev: '上一篇', next: '下一篇' },
    search: {
      provider: 'local',
      options: {
        detailedView: true,
        locales: {
          root: {
            translations: {
              button: { buttonText: '搜索', buttonAriaLabel: '搜索' },
              modal: {
                displayDetails: '显示详细列表',
                noResultsText: '没有找到相关结果',
                resetButtonTitle: '清除筛选',
                footer: { selectText: '选择', navigateText: '切换' }
              }
            }
          }
        }
      }
    },
    nav: [
      { text: '首页', link: '/' },
      {
        text: '开始使用',
        items: [
          { text: '产品介绍', link: '/产品概述/产品介绍' },
          { text: '按目标选择阅读路线', link: '/产品概述/产品概述' },
          { text: '首次使用', link: '/快速入门指南/首次使用' },
          { text: '连接机器人', link: '/快速入门指南/连接机器人' },
          { text: '完成第一次配置', link: '/快速入门指南/完成第一次配置' }
        ]
      },
      {
        text: '理解与实践',
        items: [
          { text: '工作方式与作用范围', link: '/核心概念/工作方式与作用范围' },
          { text: '结果判断与排障', link: '/核心概念/结果判断与排障' },
          { text: '常用场景', link: '/场景指南/安全配置与常用任务' },
          { text: '功能全景与选择', link: '/产品概述/功能特性' }
        ]
      },
      { text: '按控制台查功能', link: '/快速入门指南/使用指南' },
      { text: '让 Agent 使用', link: '/Agent使用/让Agent使用文档' }
    ],
    sidebar: {
      '/': [
        {
          text: '开始使用',
          items: [
            { text: '产品介绍', link: '/产品概述/产品介绍' },
            { text: '按目标选择阅读路线', link: '/产品概述/产品概述' },
            { text: '首次使用', link: '/快速入门指南/首次使用' },
            { text: '连接机器人', link: '/快速入门指南/连接机器人' },
            { text: '完成第一次配置', link: '/快速入门指南/完成第一次配置' }
          ]
        },
        {
          text: '理解与实践',
          items: [
            { text: '工作方式与作用范围', link: '/核心概念/工作方式与作用范围' },
            { text: '结果判断与排障', link: '/核心概念/结果判断与排障' },
            { text: '常用场景', link: '/场景指南/安全配置与常用任务' },
            { text: '功能全景与选择', link: '/产品概述/功能特性' }
          ]
        },
        {
          text: '按控制台查功能',
          link: '/快速入门指南/使用指南',
          collapsed: false,
          items: [
            {
              text: '仪表盘', collapsed: true,
              items: [
                { text: '控制台', link: '/功能模块详解/02_首页与控制面板' },
                { text: '机器人管理', link: '/功能模块详解/19_机器人管理' },
                { text: '连接配置', link: '/快速入门指南/连接机器人#连接配置' }
              ]
            },
            {
              text: '应用设置', collapsed: true,
              items: [
                { text: '全局设置', link: '/功能模块详解/01_全局设置' },
                { text: '指令设置', link: '/功能模块详解/04_指令设置' },
                { text: '聊天指令与帮助', link: '/功能模块详解/聊天指令与帮助' },
                { text: '私聊管理与群发', link: '/功能模块详解/私聊管理与群发' },
                { text: '全局黑白名单', link: '/功能模块详解/06_全局黑白名单' },
                { text: '指令回复', link: '/功能模块详解/23_提示设置' },
                { text: '高级设置', link: '/功能模块详解/16_应用设置' },
                { text: '自动化统计', link: '/功能模块详解/16_应用设置#自动化统计' }
              ]
            },
            {
              text: 'AI 管理', collapsed: true,
              items: [
                { text: '服务设置', link: '/功能模块详解/28_AI%20功能#服务设置' },
                { text: '提示词设置', link: '/功能模块详解/28_AI%20功能#提示词设置' },
                { text: '消息总结', link: '/功能模块详解/28_AI%20功能#消息总结' },
                { text: '运行与用量', link: '/功能模块详解/28_AI%20功能#运行与用量' }
              ]
            },
            {
              text: '监控方案', collapsed: true,
              items: [
                { text: '监控方案', link: '/功能模块详解/03_监控方案' },
                { text: '方案管理', link: '/功能模块详解/20_方案管理#方案管理' }
              ]
            },
            {
              text: '群设置', collapsed: true,
              items: [
                { text: '群列表', link: '/快速入门指南/连接机器人#群列表' },
                { text: '群资料', link: '/功能模块详解/18_群资料管理' },
                { text: '基本设置', link: '/功能模块详解/群基本设置' },
                { text: '消息转发', link: '/功能模块详解/25_消息转发' },
                { text: '群聊监控', link: '/功能模块详解/08_群聊监控' },
                { text: '其他监控', link: '/功能模块详解/27_文件监控' },
                { text: '群通知', link: '/功能模块详解/05_群提示' },
                { text: '群组黑白名单', link: '/功能模块详解/14_黑白名单' },
                { text: '智能名片', link: '/功能模块详解/09_智能名片' },
                { text: '进群审核', link: '/功能模块详解/10_入群审核' },
                { text: '踢人设置', link: '/功能模块详解/13_踢人禁言' },
                { text: '邀请统计', link: '/功能模块详解/11_邀请统计' },
                { text: '定时任务', link: '/功能模块详解/12_定时任务' },
                { text: '问答词库', link: '/功能模块详解/15_问答' }
              ]
            },
            {
              text: '日志中心', collapsed: true,
              items: [
                { text: '应用日志', link: '/功能模块详解/17_应用日志#应用日志' },
                { text: '群消息记录', link: '/功能模块详解/17_应用日志#群消息记录' },
                { text: '审计日志', link: '/功能模块详解/17_应用日志#审计日志' },
                { text: '调试 / 出站结果', link: '/功能模块详解/17_应用日志#调试与出站结果' }
              ]
            }
          ]
        },
        {
          text: '关联专题', collapsed: true,
          items: [
            { text: '控制台导航与访问', link: '/功能模块详解/22_控制台' },
            { text: '云方案', link: '/功能模块详解/21_云方案' },
            { text: '数据备份与校验', link: '/功能模块详解/07_云端设置' },
            { text: '投票', link: '/功能模块详解/24_投票' },
            { text: '卧底识别', link: '/功能模块详解/26_卧底线索#卧底识别' },
            { text: '应用公告与检查更新', link: '/功能模块详解/29_公告管理' }
          ]
        },
        {
          text: '参考与排障',
          items: [
            { text: '配置与格式参考', link: '/参考索引/配置与格式' },
            { text: '权限与保护', link: '/高级功能/权限管理' },
            { text: '变量使用指南', link: '/高级功能/变量使用指南' },
            { text: '监控方案高级用法', link: '/高级功能/监控方案高级用法' },
            { text: '常见问题', link: '/快速入门指南/常见问题' }
          ]
        },
        {
          text: 'Agent 阅读与使用',
          items: [{ text: '让你的 Agent 使用文档', link: '/Agent使用/让Agent使用文档' }]
        }
      ]
    },
    socialLinks: []
  }
})
