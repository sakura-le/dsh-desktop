# DSH Desktop

> DeepSeek Harness (DSH) 桌面端封装客户端 —— 一键启停、原生窗口、托盘常驻。

DSH Desktop 把 `npx @deepseek-ai/dsh web` 这条命令封装成开箱即用的桌面应用：应用启动即拉起 DSH 后端服务，窗口内嵌 DSH Web UI，关闭窗口时优雅终止（或最小化到托盘）后端进程。参考根目录 `plan.md` 的规划实现。

---

## 功能

- **一键启停**：启动应用自动拉起 `@deepseek-ai/dsh web`，退出时 `SIGTERM → 等待 5s → taskkill / tree-kill` 优雅终止。
- **生命周期状态机**：`idle → starting → running → stopping → stopped / error`，实时推送到界面。
- **健康检查**：轮询 `127.0.0.1:<port>` 的 TCP 连通性（版本无关的最稳判据），30s 超时报错。
- **端口冲突检测**：3080 被占用时自动识别是否已有 DSH 实例并"附加"，否则提示错误。
- **崩溃自愈**：进程异常退出自动重启（默认最多 3 次，可关）。
- **系统托盘**：DeepSeek 鲸鱼图标 + 右键菜单（打开 / 启动 / 停止 / 重启 / 退出），关闭窗口最小化到托盘。
- **开机自启（可选）**：`launchAtLogin` 配置项，默认关闭。
- **实时日志**：stdout/stderr 结构化流式展示（Splash / Context 面板 / Logs 标签页）。
- **深/浅双主题**：DeepSeek 官方配色（深色近黑 + 品牌蓝 `#4D6BFE`；浅色白底 + 品牌蓝），与 DSH 外观设置**双向同步**（含偏好值持久化）。
- **圆角无边框窗口**：24px 圆角 + 自定义标题栏，双击标题栏最大化/还原，手动拖拽移动窗口。
- **DeepSeek 主题 CSS 注入**：通过 `<webview>` 向 DSH Web UI 注入 `resources/styles/deepseek-theme.css`。
- **标签页设置中心**：General（端口/主题/开关）、Model、Shortcuts、Updates、About 五个标签页。
- **全局快捷键**：`Cmd/Ctrl+K` 命令面板（系统级唤起）、`Cmd/Ctrl+Shift+R` 强制重启 DSH。
- **命令面板**：模糊搜索，覆盖启停/重启/新建标签页/视图切换/设置等操作。
- **Tab 系统**：Chat / Logs / History 多标签，`Cmd/Ctrl+N` 新建、`Cmd/Ctrl+W` 关闭、`Cmd/Ctrl+1~9` 切换。
- **原生通知**：服务就绪 / 崩溃 / 自动重启时系统通知（可在设置关闭）。
- **文件拖拽**：拖文件进窗口高亮提示，捕获路径并写入活动日志。
- **本地活动日志**：JSON 持久化服务事件 / 拖拽文件 / 操作记录（History 标签页查看）。
- **自动更新**：electron-updater 检测 / 下载 / 一键安装（打包发布后生效，开发态优雅降级）。
- **DSH 版本管理**：设置页显示当前 / 最新版本，一键更新（重启服务让 npx 重解析最新版）。
- **错误恢复**：DSH 崩溃自动重启（≤3 次）+ React ErrorBoundary 界面恢复按钮。
- **多平台打包与 CI**：electron-builder 配置（NSIS / dmg / AppImage）+ GitHub Actions 工作流 + macOS 公证脚本。

## 技术栈

Electron 33 · electron-vite 2 · Vite 5 · React 18 · Zustand · TypeScript 5

## 快速上手（5 分钟）

1. **安装**：`npm install`
2. **启动**：`npm run dev` —— 应用启动即自动拉起 DSH，就绪后窗口内嵌 DSH Web UI
3. **常用操作**：
   - `Ctrl/Cmd + K` 打开命令面板（搜索执行任何操作）
   - 左侧 Service 区可手动 **启动 / 停止 / 重启** DSH
   - `Ctrl/Cmd + ,` 打开设置（端口、自启、更新等）
   - 关闭窗口默认最小化到托盘；托盘右键可退出
4. **查看日志**：底部状态栏 + 右侧 Context 面板 + 「Logs」标签页

## 开发

```bash
npm install
npm run dev        # 启动开发模式（自动拉起 DSH）
```

## 开发进度

| 阶段 | 状态 | 内容 |
|------|------|------|
| Phase 1 基础骨架 | ✅ 完成 | DSH 子进程启停、健康检查、WebView、端口冲突处理 |
| Phase 2 UI 壳层与品牌化 | ✅ 完成 | 无边框自定义标题栏、三栏布局、Splash 时序动画、状态栏、主题 CSS 注入、设置页面框架 |
| Phase 3 Agent 体验增强 | ✅ 完成 | 全局快捷键、命令面板、Tab 系统、原生通知、文件拖拽、本地历史（JSON，SQLite 为后续硬化）、状态感知托盘 |
| Phase 4 稳定性与发布 | ✅ 完成 | electron-updater 自动更新、DSH 版本管理、ErrorBoundary、electron-builder 打包、CI/CD、公证脚本 |

## 构建与打包

```bash
npm run typecheck  # 类型检查
npm run build      # electron-vite 构建到 out/
npm run dist:win   # 打包 Windows 安装包（electron-builder）
npm run dist:mac   # 打包 macOS dmg
npm run dist:linux # 打包 Linux AppImage
```

发布前请在 `electron-builder.yml` 中填入真实的 GitHub `owner`/`repo`（或改用 `generic` provider）；自动更新依赖该
`publish` 配置生成的 `app-update.yml`。CI 工作流见 `.github/workflows/build.yml`，macOS 公证脚本见
`scripts/notarize.js`（需 `@electron/notarize`）。

## 上传 GitHub

推送到 GitHub、配置自动更新与 CI 的完整步骤见 **[docs/github-guide.md](docs/github-guide.md)**。

## 项目结构

```
src/
├── main/                 # Electron 主进程
│   ├── index.ts          # 入口：单实例锁、启动/退出流程编排
│   ├── service/
│   │   ├── dsh-manager.ts  # M1 服务生命周期管理（spawn/健康检查/优雅停止/崩溃自愈）
│   │   ├── health-check.ts # TCP/HTTP 探活
│   │   └── log-buffer.ts   # 环形日志缓冲
│   ├── window/
│   │   ├── main-window.ts  # 主窗口
│   │   └── tray.ts         # 系统托盘（状态感知图标）
│   ├── ipc/handlers.ts     # IPC 处理
│   ├── config/
│   │   ├── store.ts        # JSON 配置持久化
│   │   └── history-store.ts# 本地活动日志（JSON）
│   ├── shortcuts.ts        # 全局快捷键
│   ├── notifications.ts    # 原生通知
│   └── utils/port.ts       # 端口占用检测
├── preload/index.ts        # contextBridge 安全 API
├── renderer/               # React 前端
│   └── src/
│       ├── components/     # TitleBar / TabBar / Splash / Workspace / CommandPalette / SettingsPage / …
│       ├── stores/         # Zustand 服务状态 (service-store) + UI 状态 (ui-store)
│       └── hooks/          # useDSHService / useKeyboardShortcuts
└── shared/                 # 主/渲染进程共享类型与常量
```

## 配置项

配置保存在 `userData/config.json`，可通过设置面板修改：

| 键 | 默认 | 说明 |
|----|------|------|
| `port` | `3080` | DSH Web 服务端口（重启后生效） |
| `dshPackage` | `@deepseek-ai/dsh` | DSH npm 包 |
| `dshArgs` | `["web"]` | 传给包的参数 |
| `autoStartDSH` | `true` | 启动应用时自动拉起后端 |
| `launchAtLogin` | `false` | 开机自启 |
| `closeToTray` | `true` | 关闭窗口最小化到托盘 |
| `autoRestart` | `true` | 崩溃自动重启 |
| `maxRestarts` | `3` | 最大自动重启次数 |
| `notifications` | `true` | 服务生命周期事件原生通知 |
| `theme` | `dark` | 深色 / 浅色（与 DSH 外观设置双向同步） |

## 声明

DSH Desktop 是基于 DeepSeek Harness 的第三方社区封装客户端，与 DeepSeek 官方无关联。DeepSeek Harness 及其相关商标归 DeepSeek（杭州深度求索人工智能基础技术研究有限公司）所有。壳层代码以 MIT 协议开源，不内置遥测，不分发 DSH 本体（通过 `npx` 动态拉取）。
