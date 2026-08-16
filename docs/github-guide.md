# 上传到 GitHub 教程

本文档指导你把 DSH Desktop 的源码推送到 GitHub，并开启自动更新与 CI 打包。

## 0. 前置准备

- 安装 [Git](https://git-scm.com/downloads)（Windows 一路默认安装即可）
- 注册一个 [GitHub](https://github.com) 账号
- 打开一个终端（PowerShell / CMD），进入项目根目录：

```bash
cd "D:\DeepSeek Harness\DeepSeek Harness Desktop‑Wrapper"
```

## 1. 初始化本地仓库并提交

```bash
git init
git add -A
git status          # 检查会提交哪些文件（node_modules/out/release 已被 .gitignore 排除）
git commit -m "feat: DSH Desktop 0.1.0 — Electron 封装 DeepSeek Harness"
```

如果首次使用 git，需要先配置用户名和邮箱（GitHub 上注册用的）：

```bash
git config --global user.name "你的用户名"
git config --global user.email "你的邮箱"
```

## 2. 在 GitHub 上创建仓库（二选一）

### 方式 A：网页创建（推荐新手）

1. 打开 https://github.com/new
2. Repository name 填 `dsh-desktop`
3. 选 Public（公开）或 Private（私有）
4. 不要勾选 "Add a README" / ".gitignore" / "License"（本地已有）
5. 点 **Create repository**

### 方式 B：GitHub CLI（`gh` 命令）

```bash
gh auth login                    # 按提示登录
gh repo create dsh-desktop --public --source . --push
```

## 3. 关联远程仓库并推送

网页创建后，GitHub 会显示仓库地址（形如 `https://github.com/你的用户名/dsh-desktop.git`），执行：

```bash
git remote add origin https://github.com/你的用户名/dsh-desktop.git
git branch -M main
git push -u origin main
```

推送完成后，浏览器打开 `https://github.com/你的用户名/dsh-desktop` 即可看到源码。

## 4. 后续更新（改了代码再推送）

```bash
git add -A
git commit -m "fix: 描述这次改动"
git push
```

## 5. 配置自动更新（重要）

自动更新依赖 `electron-builder.yml` 里的 `publish` 配置。打开该文件，把占位符替换成你的真实仓库：

```yaml
publish:
  provider: github
  owner: 你的GitHub用户名
  repo: dsh-desktop
```

然后**发布新版本**的流程是：

1. 改 `package.json` 的 `version`（如 `0.1.1`）
2. 本地打包并发布到 GitHub Releases：

```bash
npm run build
npx electron-builder --win --publish always   # Windows 安装包 + 自动更新 feed
```

3. GitHub Releases 页面会生成一个版本，应用内"Updates"页即可检测并下载更新。

> 说明：本环境打包时用了 `--config.win.signAndEditExecutable=false` 绕过 winCodeSign 的符号链接问题（Windows 需开发者模式/管理员才能解压签名工具）。在你自己的机器上，若开启开发者模式后可直接 `npm run dist:win`，exe 会带上鲸鱼图标和版本信息。

## 6. （可选）启用 CI 自动打包

仓库里已有 `.github/workflows/build.yml`：push 一个 `v*` 标签就会在 GitHub Actions 上构建 Windows / macOS / Linux 三平台产物。

```bash
git tag v0.1.0
git push origin v0.1.0
```

macOS 签名 / 公证需要在仓库 Settings → Secrets 里配置：

| Secret | 用途 |
|--------|------|
| `CSC_LINK` / `CSC_KEY_PASSWORD` | macOS / Windows 代码签名证书 |
| `APPLE_ID` / `APPLE_APP_SPECIFIC_PASSWORD` / `APPLE_TEAM_ID` | macOS 公证 |
| `WIN_CSC_LINK` / `WIN_CSC_KEY_PASSWORD` | Windows 代码签名 |

不配置这些也能出包，只是未签名（Windows 可能有 SmartScreen 提示，macOS 有 Gatekeeper 警告）。

## 常见问题

- **`git push` 提示认证失败**：推荐用 [GitHub CLI](https://cli.github.com/)（`gh auth login`）或配置 Personal Access Token；新版 Git for Windows 也支持浏览器登录。
- **提交了 `node_modules`**：检查 `.gitignore` 是否生效，用 `git rm -r --cached node_modules` 后重新提交。
- **想删除远程仓库**：GitHub 仓库 Settings → Danger Zone → Delete this repository。
