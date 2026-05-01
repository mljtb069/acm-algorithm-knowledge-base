# 📚 ACM 算法知识库

一个专为 ACM/ICPC 竞赛选手和算法爱好者打造的**本地知识管理系统**，帮助你高效整理、检索、导出算法知识点。

## ✨ 功能特性

- **📝 知识点管理** — 创建、编辑、删除算法知识点，支持 Markdown 全功能编写与实时预览
- **📂 分类与标签** — 灵活的分类体系 + 标签系统，多维度组织你的算法知识
- **🔍 全文搜索** — 基于 SQLite FTS5 的高性能中文全文检索，毫秒级响应
- **📥 OIwiki 导入** — 一键从 [OI-Wiki](https://oi-wiki.org) 导入算法内容，自动清洗专有语法
- **📄 PDF 导出** — 单篇导出或按分类生成合集 PDF，自动添加封面与目录
- **📋 大纲导航** — 智能解析 Markdown 标题层级，生成可交互的文档大纲
- **💾 备份管理** — 手动 / 自动备份，支持完整数据导入导出
- **🎯 Admonition 语法** — 支持 `???` 折叠式提示块语法（兼容 Material for MkDocs 风格）
- **⌨️ 键盘快捷键** — 丰富的快捷键操作，提升编辑效率

## 🛠️ 技术栈

| 层级 | 技术 |
|------|------|
| **前端** | React 18 + TypeScript + Vite + Tailwind CSS |
| **状态管理** | Zustand + React Query |
| **Markdown** | react-markdown + remark-gfm + rehype-highlight |
| **后端** | Express 5 + TypeScript |
| **数据库** | SQLite (better-sqlite3) + FTS5 全文索引 |
| **PDF 生成** | Puppeteer |
| **项目结构** | npm workspaces monorepo |

## 📁 项目结构
acm-kb/
├── client/            # React 前端应用
│   └── src/
│       ├── components/    # UI 组件
│       ├── hooks/         # 自定义 Hooks
│       ├── stores/        # Zustand 状态管理
│       ├── services/      # API 调用层
│       └── utils/         # 工具函数
├── server/            # Express 后端服务
│   └── src/
│       ├── routes/        # RESTful 路由
│       ├── services/      # 业务逻辑层
│       ├── db/            # 数据库迁移与连接
│       └── middleware/    # 中间件
├── shared/            # 前后端共享类型与工具
├── scripts/           # 构建与部署脚本
└── .env.example       # 环境变量模板

## 🚀 快速开始

### 环境要求

| 依赖 | 最低版本 |
|------|---------|
| Node.js | 18.x |
| npm | 9.x |
| Python 3 | —（Windows 编译 `better-sqlite3` 需要） |
| C++ 构建工具 | —（编译原生模块需要） |

### 安装与运行

```bash
# 1. 克隆项目
git clone https://github.com/mljtb069/acm-algorithm-knowledge-base.git
cd acm-algorithm-knowledge-base

# 2. 配置环境变量（可选）
cp .env.example .env

# 3. 安装依赖
npm install

# 4. 启动开发服务器（前后端同时启动）
npm run dev
```

前端默认运行在 `http://localhost:5173`，后端 API 运行在 `http://localhost:5175`。

### 单独启动

```bash
npm run dev:server    # 仅启动后端
npm run dev:client    # 仅启动前端
```

### 测试与构建

```bash
npm test              # 运行测试
npm run build         # 构建生产包
npm run ci            # 完整 CI 流程：类型检查 + 测试 + 构建
```

## ⚙️ 环境变量

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `NODE_ENV` | `development` | 运行环境 |
| `ACM_KB_PORT` | `5175` | 后端服务端口 |
| `ACM_KB_HOST` | `127.0.0.1` | 后端绑定地址（`0.0.0.0` 可开放局域网访问） |
| `ACM_KB_DATA_DIR` | `./data` | SQLite 数据库与备份存储目录 |
| `ACM_KB_IMPORT_TIMEOUT` | `30000` | URL 导入超时时间（毫秒） |

## 🌐 生产部署

```bash
# 构建
NODE_ENV=production npm run build

# 启动
NODE_ENV=production node server/dist/index.js
```

推荐使用 PM2 进行进程管理：

```bash
pm2 start server/dist/index.js --name acm-kb
```

更多部署细节请参阅 [部署文档](./DEPLOY.md)。

## 📡 API 概览

| 方法 | 路径 | 说明 |
|------|------|------|
| `GET` | `/api/knowledge` | 获取知识点列表 |
| `POST` | `/api/knowledge` | 创建知识点 |
| `PUT` | `/api/knowledge/:uuid` | 更新知识点 |
| `DELETE` | `/api/knowledge/:uuid` | 删除知识点 |
| `GET` | `/api/search?q=` | 全文搜索 |
| `GET` | `/api/categories` | 获取分类列表 |
| `POST` | `/api/export/pdf` | 导出单篇 PDF |
| `POST` | `/api/export/category` | 导出分类合集 PDF |
| `POST` | `/api/backup` | 创建备份 |
| `GET` | `/api/stats` | 获取统计信息 |

完整的导出接口文档请参阅 [API 文档](./API_EXPORT.md)。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建功能分支：`git checkout -b feature/amazing-feature`
3. 提交更改：`git commit -m 'feat: add amazing feature'`
4. 推送分支：`git push origin feature/amazing-feature`
5. 提交 Pull Request

## 📄 许可证

本项目采用 [MIT License](./LICENSE) 开源。