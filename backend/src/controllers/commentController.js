const commentModel = require('../models/commentModel');
const postModel = require('../models/postModel');
const HttpError = require('../utils/httpError');

const MAX_CONTENT = 1000;
const MAX_PAGE_SIZE = 100;

function parsePagination(query) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Number.parseInt(query.pageSize, 10) || 20)
  );
  return { page, pageSize };
}

function parsePostId(param) {
  const n = Number.parseInt(param, 10);
  if (!Number.isInteger(n) || n <= 0) {
    throw new HttpError(400, '文章 ID 无效');
  }
  return n;
}

async function listByPost(req, res, next) {
  try {
    const postId = parsePostId(req.params.id);
    const { page, pageSize } = parsePagination(req.query);

    const post = await postModel.findById(postId);
    if (!post || post.status !== 'published') {
      throw new HttpError(404, '文章不存在');
    }

    const { items, total } = await commentModel.listByPost({ postId, page, pageSize });
    res.json({
      success: true,
      data: { items, total, page, pageSize },
      error: null,
    });
  } catch (err) {
    next(err);
  }
}

async function createForPost(req, res, next) {
  try {
    const postId = parsePostId(req.params.id);
    const { content, parentId } = req.body || {};

    if (typeof content !== 'string' || !content.trim()) {
      throw new HttpError(400, '评论内容不能为空');
    }
    if (content.length > MAX_CONTENT) {
      throw new HttpError(400, `评论长度不能超过 ${MAX_CONTENT}`);
    }

    const post = await postModel.findById(postId);
    if (!post || post.status !== 'published') {
      throw new HttpError(404, '文章不存在');
    }

    let resolvedParentId = null;
    if (parentId !== undefined && parentId !== null) {
      const parsed = Number.parseInt(parentId, 10);
      if (!Number.isInteger(parsed) || parsed <= 0) {
        throw new HttpError(400, 'parentId 无效');
      }
      const parent = await commentModel.findById(parsed);
      if (!parent || parent.post_id !== postId) {
        throw new HttpError(404, '要回复的评论不存在');
      }
      // Flatten: always attach to the top-level ancestor
      resolvedParentId = parent.parent_id ?? parent.id;
    }

    const comment = await commentModel.create({
      postId,
      userId: req.user.id,
      parentId: resolvedParentId,
      content: content.trim(),
    });
    res.status(201).json({ success: true, data: { comment }, error: null });
  } catch (err) {
    next(err);
  }
}

async function remove(req, res, next) {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) throw new HttpError(400, '评论 ID 无效');

    const comment = await commentModel.findById(id);
    if (!comment) throw new HttpError(404, '评论不存在');

    const isCommentOwner = comment.user_id === req.user.id;
    let isPostOwner = false;
    if (!isCommentOwner) {
      const postAuthorId = await postModel.findAuthorIdById(comment.post_id);
      isPostOwner = postAuthorId === req.user.id;
    }

    if (!isCommentOwner && !isPostOwner) {
      throw new HttpError(403, '只能删除自己的评论或自己文章下的评论');
    }

    await commentModel.remove(id);
    res.json({ success: true, data: { id }, error: null });
  } catch (err) {
    next(err);
  }
}

module.exports = { listByPost, createForPost, remove };
