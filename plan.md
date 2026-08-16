# 📄 plan.md — DSH Desktop 封装项目规划书

以下是完整的 `plan.md` 文件内容，可直接放入项目根目录作为开发总纲。

---

```markdown
# DSH Desktop — 项目规划书

> DeepSeek Harness (DSH) 桌面端封装客户端
> 版本：v0.1.0-draft | 创建日期：2026-08-14 | 状态：规划中

---

## 目录

1. [项目概述](#1-项目概述)
2. [设计原则与品牌规范](#2-设计原则与品牌规范)
3. [技术架构](#3-技术架构)
4. [UI/UX 设计规范](#4-uiux-设计规范)
5. [核心功能模块](#5-核心功能模块)
6. [工作流程与状态机](#6-工作流程与状态机)
7. [项目结构](#7-项目结构)
8. [开发里程碑](#8-开发里程碑)
9. [风险与对策](#9-风险与对策)
10. [合规与开源声明](#10-合规与开源声明)

---

## 1. 项目概述

### 1.1 背景

DeepSeek Harness（以下简称 DSH）当前以 Web UI 形式运行，用户需通过终端执行：

```bash
npx @deepseek-ai/dsh web
```

在后台启动服务后，通过浏览器访问 `http://localhost:3080` 使用。该流程存在以下痛点：

- 需要终端操作，对非开发者用户不友好
- 无原生窗口管理（快捷键、托盘、通知）
- 进程生命周期需手动管理（启动/关闭/崩溃恢复）
- 无法与操作系统深度集成（文件拖拽、全局快捷键、系统通知）

### 1.2 目标

构建 **DSH Desktop**——一款跨平台桌面客户端，将 DSH 封装为开箱即用的原生应用，提供：

| 目标 | 描述 |
|------|------|
| 一键启停 | 应用启动即拉起 DSH 服务，关闭即优雅终止 |
| 原生体验 | 系统托盘、全局快捷键、原生通知、文件拖拽 |
| Agent 范式 UI | 参考 Codex / Zcode / Kimi Code 的 Workspace 布局 |
| DeepSeek 品牌一致性 | 配色、字体、动效遵循 DeepSeek 视觉语言 |
| 零配置 | 内置 Node 运行时，用户无需安装任何依赖 |

### 1.3 目标平台

- macOS (Apple Silicon / Intel)
- Windows (x64)
- Linux (x64 / AppImage)

---

## 2. 设计原则与品牌规范

### 2.1 设计原则

| 原则 | 说明 |
|------|------|
| **精密感** | 界面如仪器面板，信息密度高但层次分明 |
| **沉浸感** | 深色为主，减少视觉噪音，让用户聚焦内容 |
| **即时反馈** | 所有操作 < 100ms 响应，异步操作有明确状态指示 |
| **渐进披露** | 高级功能折叠，默认界面保持极简 |
| **可信赖** | 服务状态、Token 消耗、错误信息始终可见 |

### 2.2 品牌色彩系统

```
┌─────────────────────────────────────────────────────────┐
│  DeepSeek Brand Palette                                 │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  Primary Blue     #1A56DB   主操作、链接、激活态        │
│  Primary Hover    #2563EB   按钮悬停                    │
│  Primary Muted    #1A56DB20 背景色块                    │
│                                                         │
│  BG Base          #0B0E14   应用主背景                  │
│  BG Surface       #111827   卡片/面板背景               │
│  BG Elevated      #1A2332   弹窗/浮层背景              │
│  BG Input         #0D1117   输入框背景                  │
│                                                         │
│  Text Primary     #F1F5F9   主文本                      │
│  Text Secondary   #94A3B8   次要文本/描述               │
│  Text Muted       #64748B   占位符/禁用                 │
│                                                         │
│  Border Default   #FFFFFF0A 分割线                      │
│  Border Focus     #1A56DB60 输入框聚焦                  │
│                                                         │
│  Success          #10B981   服务运行中                  │
│  Warning          #F59E0B   Token 接近上限              │
│  Error            #EF4444   服务异常/崩溃               │
│  Info             #3B82F6   提示信息                    │
│                                                         │
│  Accent Gradient  linear-gradient(135deg, #1A56DB, #7C3AED)
│                   用于 Logo、启动动画、重点 CTA         │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### 2.3 字体规范

| 用途 | 字体 | 备选 |
|------|------|------|
| 英文/代码 | JetBrains Mono | Fira Code, SF Mono |
| 中文正文 | HarmonyOS Sans SC | PingFang SC, Noto Sans SC |
| 数字/指标 | JetBrains Mono (Tabular) | — |
| UI 标签 | Inter | SF Pro, Segoe UI |

### 2.4 圆角与间距

- 组件圆角：`6px`（按钮/输入框）、`10px`（卡片）、`14px`（弹窗）
- 基础间距单位：`4px`，常用 `8 / 12 / 16 / 24 / 32`
- 边框：统一 `1px solid rgba(255,255,255,0.06)`

---

## 3. 技术架构

### 3.1 技术栈

| 层级 | 技术选型 | 理由 |
|------|----------|------|
| 桌面框架 | **Electron 33+** | 内置 Node.js，无缝管理 DSH 子进程 |
| 构建工具 | **Vite 6** | 快速 HMR，Electron-Vite 插件成熟 |
| 前端框架 | **React 19** | Agent 类组件生态丰富 |
| UI 组件 | **shadcn/ui + TailwindCSS 4** | 高度可定制，契合深色主题 |
| 状态管理 | **Zustand** | 轻量、无 boilerplate |
| 进程管理 | **node:child_process + tree-kill** | 跨平台进程树终止 |
| IPC 通信 | **electron IPC + contextBridge** | 安全沙箱 |
| 本地存储 | **better-sqlite3** | 对话历史、配置持久化 |
| 打包分发 | **electron-builder** | 跨平台打包 + 自动更新 |
| 自动更新 | **electron-updater** | GitHub Releases / 自建 CDN |

### 3.2 架构图

```
┌─────────────────────────────────────────────────────────────┐
│                      DSH Desktop App                        │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │              Renderer Process (React)                │    │
│  │                                                     │    │
│  │  ┌──────────┐  ┌──────────────┐  ┌──────────────┐  │    │
│  │  │ Sidebar  │  │  Workspace   │  │  Context     │  │    │
│  │  │ (Native) │  │  (WebView/   │  │  Panel       │  │    │
│  │  │          │  │   iframe)    │  │  (Native)    │  │    │
│  │  │ - Nav    │  │              │  │              │  │    │
│  │  │ - History│  │  DSH Web UI  │  │ - File Tree  │  │    │
│  │  │ - Config │  │  localhost   │  │ - Token Stat │  │    │
│  │  │ - Status │  │  :3080       │  │ - Params     │  │    │
│  │  └──────────┘  └──────────────┘  └──────────────┘  │    │
│  │                                                     │    │
│  └────────────────────┬────────────────────────────────┘    │
│                       │ IPC (contextBridge)                 │
│  ┌────────────────────▼────────────────────────────────┐    │
│  │              Main Process (Node.js)                  │    │
│  │                                                     │    │
│  │  ┌──────────────┐  ┌─────────────┐  ┌───────────┐  │    │
│  │  │ DSH Service  │  │ Window Mgr  │  │ Tray Mgr  │  │    │
│  │  │ Manager      │  │             │  │           │  │    │
│  │  │              │  │ - Create    │  │ - Icon    │  │    │
│  │  │ - spawn npx  │  │ - Tab Mgmt  │  │ - Menu    │  │    │
│  │  │ - health chk │  │ - Shortcuts │  │ - Status  │  │    │
│  │  │ - log parse  │  │ - Resize    │  │ - Restart │  │    │
│  │  │ - restart    │  │             │  │           │  │    │
│  │  │ - kill       │  │             │  │           │  │    │
│  │  └──────┬───────┘  └─────────────┘  └───────────┘  │    │
│  │         │                                           │    │
│  └─────────┼───────────────────────────────────────────┘    │
│            │ child_process                                  │
│  ┌─────────▼───────────────────────────────────────────┐    │
│  │           DSH Server (localhost:3080)                │    │
│  │           npx @deepseek-ai/dsh web                   │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 3.3 进程通信协议

```typescript
// preload.ts 暴露的安全 API
interface DSHDesktopAPI {
  // 服务控制
  service: {
    start(): Promise;
    stop(): Promise;
    restart(): Promise;
    getStatus(): Promise<'starting' | 'running' | 'stopped' | 'error'>;
    getLogs(): Promise;
    onUpdate(cb: (status: ServiceStatus) => void): void;
  };
  // 窗口控制
  window: {
    minimize(): void;
    maximize(): void;
    close(): void;
    onNavigate(cb: (route: string) => void): void;
  };
  // 系统能力
  system: {
    openFilePicker(): Promise;
    showNotification(title: string, body: string): void;
    getVersion(): string;
    checkUpdate(): Promise;
  };
  // 配置
  config: {
    get(key: string): Promise;
    set(key: string, value: any): Promise;
    getDSHVersion(): Promise;
    updateDSH(): Promise;
  };
}
```

---

## 4. UI/UX 设计规范

### 4.1 布局结构（三栏 Workspace）

```
┌─────────────────────────────────────────────────────────────────┐
│  Title Bar (自定义, 含交通灯/窗口控制 + 全局搜索 Cmd+K)         │
├────┬────────────────────────────────────────────┬───────────────┤
│    │                                            │               │
│    │         Workspace (主工作区)                │   Context     │
│ R  │                                            │   Panel       │
│ a  │  ┌─ Tab Bar ──────────────────────────┐   │   (可折叠)    │
│ i  │  │ Chat │ Diff │ Terminal │ Preview    │   │               │
│ l  │  └────────────────────────────────────┘   │  - 文件树     │
│    │                                            │  - 引用文档   │
│ 64 │  ┌─ Content Area ─────────────────────┐   │  - Token 统计 │
│ px │  │                                    │   │  - 模型参数   │
│    │  │  DSH Web UI (iframe/webview)       │   │  - 运行日志   │
│    │  │  http://localhost:3080              │   │               │
│    │  │                                    │   │  宽度: 280px  │
│    │  │                                    │   │               │
│    │  └────────────────────────────────────┘   │               │
│    │                                            │               │
├────┴────────────────────────────────────────────┴───────────────┤
│  Status Bar: ● DSH Running | Port 3080 | Tokens: 12.4k/128k    │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 关键页面

| 页面 | 触发条件 | 内容 |
|------|----------|------|
| **Splash / Loading** | 应用启动 → DSH 就绪前 | DeepSeek Logo 呼吸动画 + 初始化日志流 |
| **Workspace** | DSH 就绪后 | 三栏主界面 |
| **Settings** | 齿轮图标 / Cmd+, | 模型配置、端口、主题、快捷键、版本管理 |
| **Error / Recovery** | DSH 崩溃或启动失败 | 错误信息 + 重试 / 查看日志 / 报告问题 |
| **Onboarding** | 首次启动 | 引导配置（端口、模型路径、API Key） |

### 4.3 启动动画规范

```
时序：
0ms    → 窗口出现，纯黑背景
200ms  → DeepSeek Logo 渐显（从中心 scale 0.9→1.0, opacity 0→1）
400ms  → Logo 下方出现 "Initializing DSH..." 文字（Text Secondary）
600ms  → 进度条出现（Accent Gradient 填充）
800ms+ → 实时滚动服务日志（等宽字体，Text Muted，最多显示 8 行）
Ready  → Logo + 文字淡出，Workspace 淡入（duration: 300ms, ease-out）

异常：
超时(30s) → 进度条变红，显示 "启动超时" + [重试] [查看日志] 按钮
```

### 4.4 状态指示器

```
● 绿色呼吸  → DSH 运行中
● 黄色闪烁  → 启动中 / 重连中
● 红色常亮  → 服务异常 / 已停止
● 灰色      → 未启动
```

### 4.5 交互规范

| 交互 | 规范 |
|------|------|
| 全局唤起 | `Cmd/Ctrl + K` 命令面板 |
| 新建对话 | `Cmd/Ctrl + N` |
| 切换 Tab | `Cmd/Ctrl + 1~9` |
| 折叠侧栏 | `Cmd/Ctrl + B` |
| 折叠右侧面板 | `Cmd/Ctrl + Shift + B` |
| 关闭 Tab | `Cmd/Ctrl + W` |
| 设置 | `Cmd/Ctrl + ,` |
| 强制重启 DSH | `Cmd/Ctrl + Shift + R` |
| 拖拽文件 | 拖入窗口任意位置，高亮边框提示 |

---

## 5. 核心功能模块

### 5.1 模块清单

```
M1 - 服务生命周期管理 (Service Lifecycle)
M2 - 窗口与视图管理 (Window & View)
M3 - 原生壳层 UI (Native Shell)
M4 - DSH Web UI 嵌入 (WebView Bridge)
M5 - 配置与多实例 (Config & Profiles)
M6 - 系统集成 (System Integration)
M7 - 自动更新 (Auto Update)
M8 - 错误处理与恢复 (Error Recovery)
```

### 5.2 模块详述

#### M1 - 服务生命周期管理

```
职责：
├── 启动 DSH（spawn npx @deepseek-ai/dsh web）
├── 健康检查（轮询 GET http://localhost:3080/health）
├── 日志捕获（stdout/stderr → 结构化解析）
├── 优雅停止（SIGTERM → 等待 5s → SIGKILL / tree-kill）
├── 崩溃检测（exit code !== 0 → 通知用户 → 可选自动重启）
├── 端口冲突检测（启动前检测 3080 是否被占用）
└── 僵尸进程防护（app quit / crash 时确保子进程终止）
```

#### M2 - 窗口与视图管理

```
职责：
├── 主窗口创建（无边框 / 自定义 TitleBar）
├── 多 Tab 管理（Chat / Diff / Terminal / Preview）
├── 窗口状态持久化（位置、大小、最大化）
├── 最小化到托盘（关闭 ≠ 退出）
└── 多窗口支持（可选，Phase 3+）
```

#### M3 - 原生壳层 UI

```
职责：
├── 左侧导航栏（History / Agents / Settings / Status）
├── 右侧上下文面板（File Tree / Token Stats / Logs）
├── 底部状态栏（服务状态 / 端口 / Token 用量）
├── 命令面板（Cmd+K）
├── 设置页面
└── Onboarding 引导
```

#### M4 - DSH Web UI 嵌入

```
职责：
├── iframe / webview 加载 localhost:3080
├── 自定义 CSS 注入（适配 DeepSeek 配色）
├── 自定义 JS 注入（桥接原生能力：文件选择、通知等）
├── 加载状态管理（Loading → Ready → Error）
└── 通信桥（postMessage ↔ IPC）
```

#### M5 - 配置与多实例

```
职责：
├── 全局配置（端口、模型路径、API Key、主题）
├── 多 Profile 支持（不同端口/配置/模型）
├── DSH 版本检测与更新
├── 配置导入/导出
└── 配置存储（electron-store / SQLite）
```

#### M6 - 系统集成

```
职责：
├── 系统托盘（状态图标 + 右键菜单）
├── 全局快捷键注册
├── 原生通知（任务完成、错误告警）
├── 文件拖拽（Drag & Drop → 上传至 DSH）
├── 剪贴板集成
├── 开机自启（可选）
└── 深度链接（deepseek://...）
```

#### M7 - 自动更新

```
职责：
├── 启动时静默检查更新
├── 下载进度展示
├── 增量更新（delta update）
├── 安装后重启
└── 更新日志展示
```

#### M8 - 错误处理与恢复

```
职责：
├── DSH 进程崩溃 → 自动重启（最多 3 次）
├── 端口被占用 → 提示用户 / 自动切换端口
├── 网络异常 → 重连机制
├── 渲染进程崩溃 → 自动重载 WebView
└── 错误日志收集与上报（可选，需用户授权）
```

---

## 6. 工作流程与状态机

### 6.1 应用启动流程

```
┌──────────────┐
│  App Launch  │
└──────┬───────┘
       │
       ▼
┌──────────────┐     ┌─────────────────┐
│ Show Splash  │────▶│ Check Port 3080 │
│ Screen       │     │ (is DSH alive?) │
└──────────────┘     └────────┬────────┘
                              │
                    ┌─────────┴─────────┐
                    │                   │
                    ▼                   ▼
            ┌─────────────┐     ┌─────────────┐
            │ Port Open   │     │ Port Closed │
            │ (DSH alive) │     │ (Need start)│
            └──────┬──────┘     └──────┬──────┘
                   │                   │
                   │                   ▼
                   │           ┌─────────────┐
                   │           │ Spawn DSH   │
                   │           │ Process     │
                   │           └──────┬──────┘
                   │                  │
                   │                  ▼
                   │           ┌─────────────┐
                   │           │ Wait for    │
                   │           │ Health Check│
                   │           │ (poll /health)
                   │           └──────┬──────┘
                   │                  │
                   │         ┌────────┴────────┐
                   │         │                 │
                   │         ▼                 ▼
                   │  ┌───────────┐    ┌───────────┐
                   │  │ Ready     │    │ Timeout   │
                   │  │ (< 30s)   │    │ (> 30s)   │
                   │  └─────┬─────┘    └─────┬─────┘
                   │        │                │
                   ▼        ▼                ▼
            ┌──────────────────┐     ┌──────────────┐
            │ Load Workspace   │     │ Show Error   │
            │ (Hide Splash)    │     │ + Retry Btn  │
            └──────────────────┘     └──────────────┘
```

### 6.2 应用关闭流程

```
┌──────────────┐
│ User Close   │
└──────┬───────┘
       │
       ▼
┌──────────────────┐
│ Minimize to Tray?│──── Yes ───▶ Hide Window, Keep DSH Running
│ (Config)         │
└──────┬───────────┘
       │ No (Quit)
       ▼
┌──────────────────┐
│ Send SIGTERM     │
│ to DSH Process   │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ Wait 5s          │
│ (graceful exit)  │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐     Still alive?
│ tree-kill /      │◀────────────────
│ Force Kill       │
└──────┬───────────┘
       │
       ▼
┌──────────────────┐
│ App Quit         │
└──────────────────┘
```

### 6.3 服务状态机

```
                    ┌───────────┐
                    │  IDLE     │ (未启动)
                    └─────┬─────┘
                          │ start()
                          ▼
                    ┌───────────┐
              ┌────▶│ STARTING  │ (进程已创建，等待就绪)
              │     └─────┬─────┘
              │           │ health check OK
              │           ▼
              │     ┌───────────┐
              │     │ RUNNING   │◀──── (正常工作状态)
              │     └──┬────┬───┘
              │        │    │
              │  crash │    │ stop()
              │        ▼    ▼
              │  ┌────────┐ ┌───────────┐
              │  │ ERROR  │ │ STOPPING  │
              │  └───┬────┘ └─────┬─────┘
              │      │            │
              │      │ auto-retry │ process killed
              │      │ (< 3次)    ▼
              │      │      ┌───────────┐
              └──────┘      │ STOPPED   │
                            └───────────┘
```

---

## 7. 项目结构

```
dsh-desktop/
├── package.json
├── electron-builder.yml          # 打包配置
├── vite.config.ts                # Vite 配置
├── tsconfig.json
├── plan.md                       # 本文件
├── README.md
├── LICENSE
│
├── resources/                    # 静态资源
│   ├── icons/                    # 应用图标 (icns/ico/png)
│   ├── tray/                     # 托盘图标 (各状态)
│   ├── splash/                   # 启动动画资源
│   └── styles/                   # 注入 DSH 的自定义 CSS
│       └── deepseek-theme.css
│
├── src/
│   ├── main/                     # Electron 主进程
│   │   ├── index.ts              # 入口
│   │   ├── service/
│   │   │   ├── dsh-manager.ts    # DSH 进程管理核心
│   │   │   ├── health-check.ts   # 健康检查
│   │   │   └── log-parser.ts    # 日志解析
│   │   ├── window/
│   │   │   ├── main-window.ts    # 主窗口创建
│   │   │   └── tray.ts           # 托盘管理
│   │   ├── ipc/
│   │   │   ├── handlers.ts       # IPC 事件处理
│   │   │   └── channels.ts       # 通道名常量
│   │   ├── config/
│   │   │   ├── store.ts          # 配置存储
│   │   │   └── profiles.ts       # 多实例管理
│   │   ├── updater.ts            # 自动更新
│   │   └── utils/
│   │       ├── port.ts           # 端口工具
│   │       └── platform.ts       # 平台判断
│   │
│   ├── preload/
│   │   └── index.ts              # contextBridge 安全 API
│   │
│   ├── renderer/                 # 前端 UI
│   │   ├── index.html
│   │   ├── main.tsx
│   │   ├── App.tsx
│   │   ├── styles/
│   │   │   ├── globals.css       # Tailwind + 自定义变量
│   │   │   └── animations.css    # 动画定义
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── TitleBar.tsx
│   │   │   │   ├── Sidebar.tsx
│   │   │   │   ├── StatusBar.tsx
│   │   │   │   ├── TabBar.tsx
│   │   │   │   └── ContextPanel.tsx
│   │   │   ├── workspace/
│   │   │   │   ├── DSHWebView.tsx    # DSH 嵌入容器
│   │   │   │   ├── SplashScreen.tsx
│   │   │   │   ├── ErrorBoundary.tsx
│   │   │   │   └── CommandPalette.tsx
│   │   │   ├── settings/
│   │   │   │   ├── SettingsPage.tsx
│   │   │   │   ├── GeneralTab.tsx
│   │   │   │   ├── ModelTab.tsx
│   │   │   │   ├── ShortcutsTab.tsx
│   │   │   │   └── AboutTab.tsx
│   │   │   └── common/
│   │   │       ├── StatusDot.tsx
│   │   │       ├── Button.tsx
│   │   │       └── Modal.tsx
│   │   ├── stores/
│   │   │   ├── service-store.ts  # 服务状态
│   │   │   ├── ui-store.ts       # UI 状态
│   │   │   └── config-store.ts   # 配置状态
│   │   ├── hooks/
│   │   │   ├── useDSHService.ts
│   │   │   ├── useIPC.ts
│   │   │   └── useTheme.ts
│   │   └── lib/
│   │       ├── ipc-client.ts     # IPC 调用封装
│   │       └── constants.ts
│   │
│   └── shared/                   # 主进程/渲染进程共享
│       ├── types.ts              # 类型定义
│       ├── constants.ts          # 常量
│       └── ipc-channels.ts       # IPC 通道名
│
├── scripts/
│   ├── dev.ts                    # 开发脚本
│   ├── build.ts                  # 构建脚本
│   └── notarize.js               # macOS 公证
│
└── tests/
    ├── main/
    │   └── dsh-manager.test.ts
    └── renderer/
        └── components/
```

---

## 8. 开发里程碑

### Phase 1：基础骨架（第 1-2 周）

| 任务 | 产出 | 验收标准 |
|------|------|----------|
| 搭建 Electron + Vite + React 脚手架 | 可运行的空窗口 | `npm run dev` 启动无报错 |
| 实现 DSH 子进程启停 | dsh-manager.ts | 应用启动自动拉起 DSH，关闭自动 kill |
| 健康检查 + 状态轮询 | health-check.ts | 能正确判断 DSH 是否就绪 |
| 基础 WebView 加载 | DSHWebView.tsx | 窗口内显示 localhost:3080 页面 |
| 端口冲突处理 | port.ts | 3080 被占时提示或自动换端口 |

**Phase 1 交付物：** 能启动 DSH 并在窗口内显示 Web UI 的最小可用版本。

### Phase 2：UI 壳层与品牌化（第 3-4 周）

| 任务 | 产出 | 验收标准 |
|------|------|----------|
| 自定义 TitleBar（无边框窗口） | TitleBar.tsx | macOS/Win 风格交通灯/按钮 |
| 三栏布局实现 | Layout 组件 | Sidebar + Workspace + ContextPanel |
| Splash 启动动画 | SplashScreen.tsx | 符合 4.3 节时序规范 |
| 底部状态栏 | StatusBar.tsx | 实时显示服务状态 + Token |
| DeepSeek 主题 CSS 注入 | deepseek-theme.css | Web UI 配色与壳层统一 |
| 设置页面框架 | SettingsPage.tsx | 可配置端口、主题 |

**Phase 2 交付物：** 具备完整三栏布局和品牌配色的桌面应用。

### Phase 3：Agent 体验增强（第 5-7 周）

| 任务 | 产出 | 验收标准 |
|------|------|----------|
| 全局快捷键系统 | Shortcuts 模块 | Cmd+K 命令面板可用 |
| Tab 系统 | TabBar.tsx | 多标签切换，Cmd+1~9 |
| 系统托盘 | tray.ts | 托盘图标 + 右键菜单 |
| 原生通知 | Notification 模块 | DSH 任务完成时系统通知 |
| 文件拖拽 | Drag & Drop | 拖文件进窗口上传至 DSH |
| 对话历史本地存储 | SQLite 模块 | 关闭应用后历史不丢失 |
| 命令面板 | CommandPalette.tsx | 模糊搜索 + 快捷操作 |

**Phase 3 交付物：** 具备完整 Agent 交互体验的桌面应用。

### Phase 4：稳定性与发布（第 8 周）

| 任务 | 产出 | 验收标准 |
|------|------|----------|
| 自动更新 | electron-updater | 检测到新版本可一键更新 |
| DSH 版本管理 | 设置页内更新按钮 | 可更新 @deepseek-ai/dsh |
| 错误恢复机制 | ErrorBoundary + 重试 | 崩溃后 3 次自动重启 |
| 多平台打包 | electron-builder | dmg / exe / AppImage 可安装 |
| 代码签名 + 公证 | CI/CD 脚本 | macOS 无 Gatekeeper 警告 |
| 性能优化 | 启动 < 3s | 冷启动到可交互 |
| 用户文档 | README + 帮助中心 | 新用户 5 分钟上手 |

**Phase 4 交付物：** 可公开分发的 v1.0.0 版本。

---

## 9. 风险与对策

| 风险 | 概率 | 影响 | 对策 |
|------|------|------|------|
| DSH 包更新导致 API 不兼容 | 中 | 高 | 锁定版本号 + 启动时版本校验 + 降级提示 |
| 不同 OS 进程管理差异 | 高 | 中 | 使用 `tree-kill` 库统一处理；Windows 用 `taskkill /T /F` |
| Node.js 版本不兼容 | 中 | 高 | 主进程检测版本，不满足则弹窗引导安装 |
| 端口被其他应用占用 | 中 | 低 | 启动前检测，支持自定义端口 |
| WebView 内存泄漏 | 中 | 中 | 定时 reload + 内存监控 + 手动刷新按钮 |
| DSH 官方推出桌面版 | 低 | 高 | 定位为"社区增强版"，差异化功能（多实例/插件） |
| macOS 公证失败 | 低 | 中 | 提前申请 Developer ID，CI 中集成 notarize 步骤 |

---

## 10. 合规与开源声明

### 10.1 品牌使用

- 应用名称建议：**"DSH Desktop"** 或 **"Harness Desktop"**，避免直接使用 "DeepSeek" 作为应用名
- About 页面明确标注：

> DSH Desktop 是基于 DeepSeek Harness 的第三方社区封装客户端。
> DeepSeek Harness 及其相关商标归 DeepSeek (杭州深度求索人工智能基础技术研究有限公司) 所有。
> 本项目与 DeepSeek 官方无关联。

### 10.2 开源协议

- 壳层代码：MIT License
- 遵循 DSH 原始协议（需确认其 GitHub 仓库 License）
- 不分发 DSH 本体，通过 `npx` 动态拉取

### 10.3 隐私

- 所有数据本地存储，不上传任何用户数据
- 错误日志收集需用户明确授权（Opt-in）
- 不内置任何遥测 / 埋点

---

## 附录 A：参考产品

| 产品 | 参考点 |
|------|--------|
| OpenAI Codex CLI / Desktop | 命令面板、Workspace 布局、深色主题 |
| 智谱 Zcode | 三栏 IDE 布局、文件树集成、状态栏 |
| Kimi Code | 对话 + 代码双模式、Token 统计面板 |
| Cursor | 无边框窗口、Tab 系统、AI 侧边栏 |
| Warp Terminal | 启动动画、命令块、现代终端美学 |

## 附录 B：DeepSeek 品牌资源

| 资源 | 来源 |
|------|------|
| Logo | https://github.com/deepseek-ai (需确认使用授权) |
| 主色 #1A56DB | DeepSeek 官网 / Web UI 提取 |
| 图标风格 | 线性图标，1.5px 描边，圆角端点 |

## 附录 C：环境要求

| 依赖 | 版本要求 |
|------|----------|
| Node.js | >= 18.0.0 |
| npm / pnpm | >= 9.0.0 |
| Electron | >= 33.0.0 |
| OS | macOS 12+ / Windows 10+ / Ubuntu 20.04+ |

---

> 📌 **下一步行动：** 确认本方案后，进入 Phase 1 开发，首先搭建 Electron + Vite 脚手架并实现 DSH 进程管理模块。
```

---

这份 `plan.md` 涵盖了从品牌规范、技术架构、UI 设计、状态机流程到开发里程碑的完整规划。你可以直接将其放入项目根目录作为团队协作的总纲文档。

如果需要我进一步展开某个模块（比如 `dsh-manager.ts` 的详细代码实现、Tailwind 主题配置文件、或 electron-builder 打包配置），随时告诉我。