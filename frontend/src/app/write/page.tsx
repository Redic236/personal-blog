'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent, MouseEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createPost, getPost, updatePost } from '@/api/posts';
import { uploadImage } from '@/api/uploads';
import { extractApiError } from '@/api/client';
import { useAuth } from '@/auth/AuthContext';
import { ProtectedRoute } from '@/auth/ProtectedRoute';
import { MarkdownEditor } from '@/components/MarkdownEditor';
import { useToast } from '@/components/Toast';
import { useConfirm } from '@/components/ConfirmDialog';
import type { PostStatus } from '@/types/api';

const MAX_TITLE = 100;
const MAX_CATEGORY = 50;
const MAX_COVER = 255;
const MAX_TAGS = 10;
const MAX_TAG_LEN = 30;
const TAG_SEPARATOR = /[,，、\s]+/;

function parseTags(input: string): string[] {
  return input
    .split(TAG_SEPARATOR)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

function clientValidate(
  title: string,
  content: string,
  cover: string,
  category: string,
  tags: string[]
): string | null {
  if (!title.trim()) return '标题不能为空';
  if (title.length > MAX_TITLE) return `标题长度不能超过 ${MAX_TITLE}`;
  if (!content.trim()) return '内容不能为空';
  if (cover.length > MAX_COVER) return `封面 URL 长度不能超过 ${MAX_COVER}`;
  if (category.length > MAX_CATEGORY) return `分类长度不能超过 ${MAX_CATEGORY}`;
  if (tags.length > MAX_TAGS) return `标签数量不能超过 ${MAX_TAGS}`;
  for (const tag of tags) {
    if (tag.length > MAX_TAG_LEN) return `单个标签长度不能超过 ${MAX_TAG_LEN}`;
  }
  return null;
}

type SubmitMode = 'draft' | 'publish';

function WriteForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();

  const editIdRaw = searchParams.get('id');
  const editId = useMemo(() => {
    if (!editIdRaw) return null;
    const n = Number.parseInt(editIdRaw, 10);
    return Number.isInteger(n) && n > 0 ? n : null;
  }, [editIdRaw]);
  const isEdit = editId !== null;

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [cover, setCover] = useState('');
  const [category, setCategory] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [currentStatus, setCurrentStatus] = useState<PostStatus>('published');

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [savingMode, setSavingMode] = useState<SubmitMode | null>(null);
  const [error, setError] = useState<string | null>(null);

  const coverFileInputRef = useRef<HTMLInputElement>(null);
  const [uploadingCover, setUploadingCover] = useState(false);

  async function handleCoverFileChange(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setUploadingCover(true);
    setError(null);
    try {
      const result = await uploadImage(file);
      setCover(result.url);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setUploadingCover(false);
    }
  }

  useEffect(() => {
    if (!isEdit || editId === null) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    getPost(editId)
      .then((post) => {
        if (cancelled) return;
        if (user && post.author.id !== user.id) {
          setError('只能编辑自己的文章');
          return;
        }
        setTitle(post.title);
        setContent(post.content);
        setCover(post.cover ?? '');
        setCategory(post.category ?? '');
        setTagsInput(post.tags ? post.tags.join(', ') : '');
        setCurrentStatus(post.status);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(extractApiError(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isEdit, editId, user]);

  async function submit(mode: SubmitMode): Promise<void> {
    if (saving) return;

    const trimmedTitle = title.trim();
    const trimmedCover = cover.trim();
    const trimmedCategory = category.trim();
    const tags = parseTags(tagsInput);

    const localError = clientValidate(
      trimmedTitle,
      content,
      trimmedCover,
      trimmedCategory,
      tags
    );
    if (localError) {
      setError(localError);
      return;
    }

    if (isEdit && currentStatus === 'published' && mode === 'draft') {
      const ok = await confirm({
        title: '降级为草稿',
        message: '这会把已发布的文章改回草稿，读者将无法再访问。确认降级为草稿？',
        confirmLabel: '降级',
        danger: true,
      });
      if (!ok) return;
    }

    const status: PostStatus = mode === 'draft' ? 'draft' : 'published';
    const payload = {
      title: trimmedTitle,
      content,
      cover: trimmedCover || null,
      category: trimmedCategory || null,
      tags: tags.length > 0 ? tags : null,
      status,
    };

    setSaving(true);
    setSavingMode(mode);
    setError(null);
    try {
      const saved = isEdit && editId !== null
        ? await updatePost(editId, payload)
        : await createPost(payload);
      const msg =
        saved.status === 'draft'
          ? isEdit ? '已保存为草稿' : '草稿已保存'
          : isEdit ? '文章已更新' : '文章已发布';
      toast.show(msg, { type: 'success' });
      const dest = saved.status === 'draft' ? '/profile' : `/post/${saved.id}`;
      router.replace(dest);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSaving(false);
      setSavingMode(null);
    }
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    submit(currentStatus === 'draft' ? 'draft' : 'publish');
  }

  function handleDraftClick(e: MouseEvent<HTMLButtonElement>): void {
    e.preventDefault();
    submit('draft');
  }

  function handlePublishClick(e: MouseEvent<HTMLButtonElement>): void {
    e.preventDefault();
    submit('publish');
  }

  if (loading) return <p className="home-empty">加载中…</p>;

  const publishLabel = isEdit
    ? currentStatus === 'draft'
      ? '发布'
      : '更新文章'
    : '发布文章';

  return (
    <section className="write-page">
      <h1>
        {isEdit ? '编辑文章' : '写文章'}
        {isEdit && currentStatus === 'draft' && (
          <span className="draft-badge">草稿</span>
        )}
      </h1>
      <form onSubmit={handleSubmit} noValidate className="write-form">
        <label className="write-field">
          <span>标题</span>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={MAX_TITLE}
            placeholder="给文章起个标题"
            disabled={saving}
            required
          />
        </label>

        <div className="write-field-row">
          <label className="write-field">
            <span>分类</span>
            <input
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              maxLength={MAX_CATEGORY}
              placeholder="如：技术 / 生活"
              disabled={saving}
            />
          </label>
          <label className="write-field">
            <span>标签（逗号或空格分隔）</span>
            <input
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="react, typescript, vite"
              disabled={saving}
            />
          </label>
        </div>

        <div className="write-field">
          <span>封面图</span>
          <div className="cover-upload-row">
            <input
              type="url"
              value={cover}
              onChange={(e) => setCover(e.target.value)}
              maxLength={MAX_COVER}
              placeholder="粘贴图片 URL 或点右侧上传"
              disabled={saving || uploadingCover}
            />
            <input
              ref={coverFileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleCoverFileChange}
              hidden
            />
            <button
              type="button"
              onClick={() => coverFileInputRef.current?.click()}
              disabled={saving || uploadingCover}
            >
              {uploadingCover ? '上传中…' : '上传'}
            </button>
            {cover && (
              <button
                type="button"
                onClick={() => setCover('')}
                disabled={saving || uploadingCover}
              >
                清除
              </button>
            )}
          </div>
          {cover && (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="write-cover-preview" src={cover} alt="封面预览" />
          )}
        </div>

        <div className="write-field">
          <span>正文</span>
          <MarkdownEditor value={content} onChange={setContent} disabled={saving} />
        </div>

        {error && <p className="form-error" role="alert">{error}</p>}

        <div className="write-actions">
          <button type="button" onClick={() => router.back()} disabled={saving}>
            取消
          </button>
          <button type="button" onClick={handleDraftClick} disabled={saving}>
            {savingMode === 'draft' ? '保存中…' : '保存草稿'}
          </button>
          <button
            type="button"
            className="primary"
            onClick={handlePublishClick}
            disabled={saving}
          >
            {savingMode === 'publish' ? '发布中…' : publishLabel}
          </button>
        </div>
      </form>
    </section>
  );
}

export default function WritePage() {
  return (
    <ProtectedRoute>
      <Suspense fallback={<p className="home-empty">加载中…</p>}>
        <WriteForm />
      </Suspense>
    </ProtectedRoute>
  );
}
