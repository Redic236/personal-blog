const postModel = require('../models/postModel');
const likeModel = require('../models/likeModel');
const HttpError = require('../utils/httpError');
const { postViewDedup } = require('../utils/viewDedup');

const MAX_TITLE = 100;
const MAX_CONTENT = 50000;
const MAX_COVER = 255;
const MAX_CATEGORY = 50;
const MAX_TAGS = 10;
const MAX_TAG_LEN = 30;
const MAX_PAGE_SIZE = 100;
const VALID_STATUS = new Set(['draft', 'published']);
const VALID_MINE_STATUS = new Set(['draft', 'published', 'all']);
const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function validateStatus(value) {
  if (value === undefined || value === null) return { ok: true, value: 'published' };
  if (typeof value !== 'string' || !VALID_STATUS.has(value)) {
    return { ok: false, error: 'status 只能是 draft 或 published' };
  }
  return { ok: true, value };
}

function validateTitle(value) {
  if (typeof value !== 'string' || !value.trim()) return '标题不能为空';
  if (value.length > MAX_TITLE) return `标题长度不能超过 ${MAX_TITLE}`;
  return null;
}

function validateContent(value) {
  if (typeof value !== 'string' || !value.trim()) return '内容不能为空';
  if (value.length > MAX_CONTENT) return `内容长度不能超过 ${MAX_CONTENT}`;
  return null;
}

function validateOptionalString(value, max, label) {
  if (value === undefined || value === null || value === '') return { ok: true, value: null };
  if (typeof value !== 'string') return { ok: false, error: `${label}格式不正确` };
  if (value.length > max) return { ok: false, error: `${label}长度不能超过 ${max}` };
  return { ok: true, value };
}

function validateTags(value) {
  if (value === undefined || value === null) return { ok: true, value: null };
  if (!Array.isArray(value)) return { ok: false, error: '标签必须为数组' };
  if (value.length > MAX_TAGS) return { ok: false, error: `标签数量不能超过 ${MAX_TAGS}` };
  for (const tag of value) {
    if (typeof tag !== 'string' || !tag.trim()) return { ok: false, error: '标签必须为非空字符串' };
    if (tag.length > MAX_TAG_LEN) return { ok: false, error: `单个标签长度不能超过 ${MAX_TAG_LEN}` };
  }
  return { ok: true, value };
}

function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Number.parseInt(query.pageSize, 10) || 10)
  );
  return { page, pageSize };
}

async function create(req, res, next) {
  try {
    const { title, content, cover, category, tags, status } = req.body || {};

    const titleErr = validateTitle(title);
    if (titleErr) throw new HttpError(400, titleErr);
    const contentErr = validateContent(content);
    if (contentErr) throw new HttpError(400, contentErr);

    const coverResult = validateOptionalString(cover, MAX_COVER, '封面');
    if (!coverResult.ok) throw new HttpError(400, coverResult.error);
    const categoryResult = validateOptionalString(category, MAX_CATEGORY, '分类');
    if (!categoryResult.ok) throw new HttpError(400, categoryResult.error);
    const tagsResult = validateTags(tags);
    if (!tagsResult.ok) throw new HttpError(400, tagsResult.error);
    const statusResult = validateStatus(status);
    if (!statusResult.ok) throw new HttpError(400, statusResult.error);

    const post = await postModel.create({
      title: title.trim(),
      content,
      cover: coverResult.value,
      category: categoryResult.value,
      tags: tagsResult.value,
      status: statusResult.value,
      authorId: req.user.id,
    });

    res.status(201).json({ success: true, data: { post }, error: null });
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const { page, pageSize } = parsePagination(req.query);
    const category = typeof req.query.category === 'string' && req.query.category.trim()
      ? req.query.category.trim()
      : null;
    const keyword = typeof req.query.keyword === 'string' && req.query.keyword.trim()
      ? req.query.keyword.trim()
      : null;
    let yearMonth = null;
    if (typeof req.query.yearMonth === 'string' && req.query.yearMonth.trim()) {
      const ym = req.query.yearMonth.trim();
      if (!YEAR_MONTH_RE.test(ym)) {
        throw new HttpError(400, 'yearMonth 格式应为 YYYY-MM');
      }
      yearMonth = ym;
    }

    const { items, total } = await postModel.list({
      page,
      pageSize,
      category,
      keyword,
      yearMonth,
      viewerUserId: req.user?.id ?? null,
    });

    res.json({
      success: true,
      data: { items, total, page, pageSize },
      error: null,
    });
  } catch (err) {
    next(err);
  }
}

async function detail(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, '文章 ID 无效');

    const post = await postModel.findById(id, req.user?.id ?? null);
    if (!post) throw new HttpError(404, '文章不存在');

    if (post.status === 'draft' && post.author.id !== req.user?.id) {
      throw new HttpError(404, '文章不存在');
    }

    res.json({ success: true, data: { post }, error: null });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, '文章 ID 无效');

    const authorId = await postModel.findAuthorIdById(id);
    if (authorId === null) throw new HttpError(404, '文章不存在');
    if (authorId !== req.user.id) throw new HttpError(403, '只能编辑自己的文章');

    const { title, content, cover, category, tags } = req.body || {};
    const fields = {};

    if (title !== undefined) {
      const err = validateTitle(title);
      if (err) throw new HttpError(400, err);
      fields.title = title.trim();
    }
    if (content !== undefined) {
      const err = validateContent(content);
      if (err) throw new HttpError(400, err);
      fields.content = content;
    }
    if (cover !== undefined) {
      const r = validateOptionalString(cover, MAX_COVER, '封面');
      if (!r.ok) throw new HttpError(400, r.error);
      fields.cover = r.value;
    }
    if (category !== undefined) {
      const r = validateOptionalString(category, MAX_CATEGORY, '分类');
      if (!r.ok) throw new HttpError(400, r.error);
      fields.category = r.value;
    }
    if (tags !== undefined) {
      const r = validateTags(tags);
      if (!r.ok) throw new HttpError(400, r.error);
      fields.tags = r.value;
    }
    if (req.body && 'status' in req.body) {
      const { status } = req.body;
      if (typeof status !== 'string' || !VALID_STATUS.has(status)) {
        throw new HttpError(400, 'status 只能是 draft 或 published');
      }
      fields.status = status;
    }

    const post = await postModel.update(id, fields, req.user.id);
    res.json({ success: true, data: { post }, error: null });
  } catch (err) {
    next(err);
  }
}

async function listMine(req, res, next) {
  try {
    const { page, pageSize } = parsePagination(req.query);
    const rawStatus = typeof req.query.status === 'string' ? req.query.status : 'all';
    if (!VALID_MINE_STATUS.has(rawStatus)) {
      throw new HttpError(400, 'status 只能是 draft / published / all');
    }
    const status = rawStatus === 'all' ? null : rawStatus;

    const { items, total } = await postModel.listByAuthor({
      authorId: req.user.id,
      status,
      page,
      pageSize,
      viewerUserId: req.user.id,
    });

    res.json({
      success: true,
      data: { items, total, page, pageSize },
      error: null,
    });
  } catch (err) {
    next(err);
  }
}

async function archive(req, res, next) {
  try {
    const groups = await postModel.archiveGroups();
    res.json({ success: true, data: { groups }, error: null });
  } catch (err) {
    next(err);
  }
}

async function recordView(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, '文章 ID 无效');

    const viewerKey = req.user ? `u:${req.user.id}` : `ip:${req.ip}`;
    const dedupKey = `${viewerKey}:${id}`;

    if (!postViewDedup.shouldCount(dedupKey)) {
      const snapshot = await postModel.findById(id);
      if (!snapshot || snapshot.status !== 'published') {
        throw new HttpError(404, '文章不存在');
      }
      return res.json({
        success: true,
        data: { views: snapshot.views, counted: false },
        error: null,
      });
    }

    const views = await postModel.incrementAndGetViews(id);
    if (views === null) throw new HttpError(404, '文章不存在');

    res.json({
      success: true,
      data: { views, counted: true },
      error: null,
    });
  } catch (err) {
    next(err);
  }
}

async function toggleLike(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, '文章 ID 无效');

    const postExists = await postModel.exists(id);
    if (!postExists) throw new HttpError(404, '文章不存在');

    const { liked, likesCount } = await likeModel.toggle(req.user.id, id);
    res.json({ success: true, data: { liked, likesCount }, error: null });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, '文章 ID 无效');

    const authorId = await postModel.findAuthorIdById(id);
    if (authorId === null) throw new HttpError(404, '文章不存在');
    if (authorId !== req.user.id) throw new HttpError(403, '只能删除自己的文章');

    await postModel.remove(id);
    res.json({ success: true, data: { id }, error: null });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  create,
  list,
  detail,
  update,
  remove,
  toggleLike,
  listMine,
  recordView,
  archive,
};
