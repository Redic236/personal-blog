# Personal Blog System

一个全栈个人博客系统。Next.js 16（App Router，SSR + ISR）驱动前端，Express 5 + MySQL 做后端，覆盖文章 CRUD、Markdown 写作、点赞、嵌套评论、归档、RSS、SEO 全套基础设施。

## 功能

- **账号**：注册 / 登录 / JWT（HS256，2h 过期）/ 个人中心 / 头像上传
- **文章**：Markdown 编写、封面图、分类、标签、草稿 / 发布两态
- **互动**：点赞、嵌套评论（2 层回复 + 折叠 + 长内容展开）、浏览数原子自增 + IP/用户去重
- **浏览**：分页、分类筛选、标题/正文关键字搜索、月度归档
- **发现**：RSS 2.0、`sitemap.xml`、`robots.txt`、per-page metadata、文章页 JSON-LD
- **性能**：首页 SSR、文章详情 ISR（60s）、封面 `next/image`、代码分割、骨架屏、Toast 通知
- **安全**：helmet、CORS 白名单、express-rate-limit（登录 / 注册 / 浏览 / 评论 / 上传分级）、上传魔数校验 + sharp 重编码 + EXIF 剥离、Markdown XSS 过滤、JSON-LD 转义
- **体验**：Happy Hues 色板、响应式（桌面 / 平板 / 手机）、统一 Confirm 对话框、`prefers-reduced-motion`、a11y 标签

## 技术栈

| 端 | 技术 |
|------|----------|
| Frontend | Next.js 16 · React · TypeScript · Turbopack · react-markdown · rehype-highlight |
| Backend | Node.js · Express 5 · MySQL 8 · JWT · bcrypt · Multer · sharp · file-type |
| 防御 | helmet · express-rate-limit |

## 快速开始

### 环境要求
- Node.js ≥ 20
- MySQL ≥ 8
- npm

### 后端

```bash
cd backend
cp .env.example .env
# 编辑 .env：
#   DB_PASSWORD=你的 MySQL 密码
#   JWT_SECRET=至少 32 位随机串（可用以下命令生成）
#   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

npm install
npm run db:init   # 初始化数据库表
npm run dev       # http://localhost:3000
```

### 前端

另开一个终端：

```bash
cd frontend
npm install
npm run dev       # http://localhost:5173
```

浏览器打开 `http://localhost:5173` 即可访问。

## 目录结构

```
backend/
  src/
    app.js             # Express 实例 + RSS 端点
    config/            # 环境变量、连接池、schema.sql
    controllers/       # auth / post / comment / upload / user
    middleware/        # auth / optionalAuth / rateLimit / upload / errorHandler
    models/            # postModel / commentModel / likeModel / userModel
    routes/            # 与 controllers 对齐
    utils/             # validation / pagination / rss / viewDedup / httpError
  scripts/             # initDb / cleanupOrphanUploads
  uploads/             # 用户上传（已 gitignore）

frontend/
  src/
    app/               # App Router 页面 + layouts + providers
    components/        # PostCard / CommentSection / ConfirmDialog / Toast …
    auth/              # AuthContext / ProtectedRoute
    lib/               # serverApi / site / markdownPlugins
    api/               # 客户端 fetch 封装
    hooks/             # useDebounce 等

docs/
  PRD.md               # 产品需求
  database.md          # 数据库设计
  TODO.md              # 开发计划
```

## 可用脚本

| 目录 | 脚本 | 说明 |
|------|------|------|
| backend | `npm run dev` | nodemon 热重载 |
| backend | `npm start` | 生产启动 |
| backend | `npm run db:init` | 建库建表（幂等） |
| backend | `npm run uploads:clean` | 扫描并清理孤儿上传文件 |
| frontend | `npm run dev` | Next.js dev（Turbopack） |
| frontend | `npm run build` | 生产构建 |
| frontend | `npm start` | 生产启动 |

## License

[MIT](LICENSE)
