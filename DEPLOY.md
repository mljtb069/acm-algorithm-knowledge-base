# ACM 算法知识库 — 部署与配置指南

## 环境要求

| 依赖 | 最低版本 | 说明 |
|------|---------|------|
| Node.js | 18.x | 需支持 ESM 和原生 `fetch` |
| npm | 9.x | 需支持 workspaces |
| Python | 3.x | 仅 Windows 上 `better-sqlite3` 编译需要 |
| C++ 构建工具 | — | 用于编译 `better-sqlite3` 原生模块 |

### 平台特定要求

**Windows:**
```bash
npm install --global windows-build-tools
# 或安装 Visual Studio Build Tools + Python
```

**macOS:**
```bash
xcode-select --install
```

**Linux (Debian/Ubuntu):**
```bash
sudo apt install build-essential python3
```

## 快速开始

```bash
# 1. 克隆项目
git clone <repo-url> && cd acm-kb

# 2. 环境配置（可选）
cp .env.example .env
# 编辑 .env 按需修改端口、数据目录等

# 3. 安装依赖
npm ci  # 生产环境严格按 lock 安装
# 或: npm install  # 开发环境

# 4. 开发模式
npm run dev          # 同时启动前后端
npm run dev:server   # 仅后端 (localhost:5175)
npm run dev:client   # 仅前端 (localhost:5173)

# 5. 测试与构建
npm test             # 运行测试
npm run build        # 构建生产包
npm run ci           # 完整 CI: 类型检查 + 测试 + 构建
```

## 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `NODE_ENV` | `development` | `development` / `test` / `production` |
| `ACM_KB_PORT` | `5175` | 后端服务端口 |
| `ACM_KB_HOST` | `127.0.0.1` | 后端绑定地址 |
| `ACM_KB_DATA_DIR` | `./data` | SQLite 数据库和备份目录 |
| `ACM_KB_IMPORT_TIMEOUT` | `30000` | URL 导入超时 (ms) |

### Linux 数据目录

若设置了 `XDG_DATA_HOME`，默认数据目录为 `$XDG_DATA_HOME/acm-kb`。

## 生产部署

```bash
# 1. 构建
NODE_ENV=production npm run build

# 2. 静态文件由 Vite 输出至 client/dist/
# 后端 Express 服务可在 app.ts 中添加静态文件服务：
#   app.use(express.static('client/dist'));

# 3. 启动
NODE_ENV=production ACM_KB_PORT=5175 node server/dist/index.js

# 4. 推荐使用 PM2 管理进程：
# pm2 start server/dist/index.js --name acm-kb
```

## 构建脚本

```bash
# Unix / macOS / Git Bash / WSL
./scripts/build.sh              # 完整构建
./scripts/build.sh --no-tests   # 跳过测试

# Windows cmd / PowerShell
scripts\build.bat
scripts\build.bat --no-tests
```

## 目录结构

```
acm-kb/
├── client/          # React 前端 (Vite + TypeScript)
│   └── dist/        # 构建输出
├── server/          # Express 后端 (TypeScript)
│   ├── data/        # SQLite 数据库 (gitignore)
│   └── dist/        # 构建输出
├── shared/          # 共享类型定义
├── scripts/         # 构建与部署脚本
├── .env.example     # 环境变量模板
└── package.json     # 工作区根配置
```

## 跨平台注意事项

- **路径分隔符**: 代码使用 `path.join()` / `path.resolve()` 处理路径，避免硬编码分隔符
- **SQLite**: `better-sqlite3` 是原生模块，需在每个目标平台上重新 `npm install` 编译
- **换行符**: Git 配置 `core.autocrlf` 可自动转换行尾
- **环境变量**: Windows 上用 `set` 命令，Unix 用 `export`。`.env` 文件统一加载
