'use client';

import { useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import ReactMarkdown from 'react-markdown';
import { markdownRehypePlugins } from '@/lib/markdownPlugins';
import { uploadImage } from '@/api/uploads';
import { extractApiError } from '@/api/client';

interface MarkdownEditorProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

function insertAtCursor(
  textarea: HTMLTextAreaElement,
  current: string,
  snippet: string
): { next: string; caret: number } {
  const start = textarea.selectionStart ?? current.length;
  const end = textarea.selectionEnd ?? current.length;
  const next = current.slice(0, start) + snippet + current.slice(end);
  return { next, caret: start + snippet.length };
}

export function MarkdownEditor({
  value,
  onChange,
  disabled = false,
  placeholder = '在此用 Markdown 编写正文…',
}: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    const textarea = textareaRef.current;
    if (!textarea) return;

    setUploading(true);
    setUploadError(null);
    try {
      const result = await uploadImage(file);
      const snippet = `![](${result.url})`;
      const { next, caret } = insertAtCursor(textarea, value, snippet);
      onChange(next);
      requestAnimationFrame(() => {
        textarea.focus();
        textarea.selectionStart = textarea.selectionEnd = caret;
      });
    } catch (err) {
      setUploadError(extractApiError(err));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="md-editor">
      <div className="md-editor-pane">
        <div className="md-editor-toolbar">
          <span className="md-editor-pane-label">编辑</span>
          <button
            type="button"
            className="md-editor-toolbar-btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={disabled || uploading}
            title="上传图片并插入到光标处"
          >
            {uploading ? '上传中…' : '插入图片'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            hidden
          />
        </div>
        <textarea
          ref={textareaRef}
          className="md-editor-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          spellCheck={false}
        />
        {uploadError && (
          <p className="md-editor-error" role="alert">
            {uploadError}
          </p>
        )}
      </div>
      <div className="md-editor-pane">
        <div className="md-editor-pane-label">预览</div>
        <div className="md-editor-preview post-content">
          {value.trim() ? (
            <ReactMarkdown rehypePlugins={markdownRehypePlugins}>{value}</ReactMarkdown>
          ) : (
            <p className="md-editor-placeholder">预览区域</p>
          )}
        </div>
      </div>
    </div>
  );
}
