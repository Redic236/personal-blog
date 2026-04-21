# 待更改 / 待开发

用于跟踪这个博客项目里"想做但还没做"的事。完成后改成 `- [x]` 保留 1-2 天作为变更记录即可删除。

---

## 待开发功能

- [ ] **用户头像上传** —— 目前 `User.avatar` 字段始终为 `null`；登录态顶栏、评论区、作者信息都没头像显示。已有 `/api/uploads/image` 端点，复用即可；再加 `PUT /api/users/me/avatar`。
- [ ] **SEO 阶段 3** —— SPA 天然 SEO 弱。根治需迁移 Next.js（SSR / SSG）或接 prerender 服务。算一次架构重构，动工前评估成本。
- [ ] **云对象存储** —— 当前图片存 `backend/uploads/`，部署时要挂卷；替换为 OSS / S3 / Cloudinary，保持 `/api/uploads/image` 契约不变。
- [ ] **评论嵌套回复** —— 目前扁平。方案：加 `parent_id` 外键或前端 `@username` 轻量串联，后者改动最小。

## 优化 / 改进

- [ ] **降级成草稿的二次确认** —— `WritePage` 编辑已发布文章时点"保存草稿"会把它变回草稿（相当于下架）；加 `window.confirm` 防误操作。
- [ ] **RSS 缓存优化** —— 加 `Last-Modified` / `ETag`，读者软件重复轮询时返回 304，省带宽。
- [ ] **归档跨年展示** —— 目前测试数据全在 2026-04 一个月，`ArchivePage` 的"按年份分组"视觉在跨年数据下未实际验证；等自然产生多月份数据后检查。
- [ ] **评论区分页视觉** —— 目前"加载更多"按钮堆叠评论；评论量大时可以换成虚拟滚动或分页。
- [ ] **列表页 `content` 字段裁剪** —— `GET /api/posts` 当前返回完整 content，列表页只用 title+cover+meta，浪费带宽；后端可增加 `excerpt` 字段或按参数选择性返回。

## 已知限制 / 技术债

- [ ] **评论不支持 markdown / HTML** —— 有意为之（防 XSS）。如需支持，引入白名单 sanitizer（如 `sanitize-html` 或 `DOMPurify`），不能直接 `ReactMarkdown`。
- [ ] **测试遗留账号** —— 数据库里残留 `testuser` / `other` / `alice` / `smoke_*` / `other_*` 等测试用户。清理：`DELETE FROM users WHERE username LIKE 'smoke_%' OR username LIKE 'other_%';`
- [ ] **shell 编码文章** —— 前期用 git-bash 通过 curl 灌入的 12 篇文章 category 字段是乱码字节（`����`）。清理：`DELETE FROM articles WHERE category NOT IN ('tech','life','生活','技术') AND category IS NOT NULL;`
- [ ] **上传孤儿文件** —— 删除文章时 DB 行走 CASCADE，但 `backend/uploads/images/` 下的文件不会清理。长期需要一个 orphan sweep 脚本。

## 完成记录（近期）

- [x] 2026-04-20 图片上传（本地磁盘，multer + 5MB 限制 + MIME 白名单）
- [x] 2026-04-20 markdown 正文插入图片按钮
- [x] 2026-04-20 个人中心文章列表的删除按钮
- [x] 2026-04-20 浏览数 +2 修复（GET 幂等化，新增 `POST /:id/view`）

---

## 记录规则

- 新条目加在对应分类下，用 `- [ ]` 开头
- 完成后改 `- [x]` 并挪到 **完成记录** 段，标日期
- 完成记录超过 5 条或超过 1 周可清理
