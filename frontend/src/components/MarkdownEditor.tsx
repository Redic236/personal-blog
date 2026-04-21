import ReactMarkdown from 'react-markdown';

interface MarkdownEditorProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function MarkdownEditor({
  value,
  onChange,
  disabled = false,
  placeholder = '在此用 Markdown 编写正文…',
}: MarkdownEditorProps) {
  return (
    <div className="md-editor">
      <div className="md-editor-pane">
        <div className="md-editor-pane-label">编辑</div>
        <textarea
          className="md-editor-input"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          disabled={disabled}
          spellCheck={false}
        />
      </div>
      <div className="md-editor-pane">
        <div className="md-editor-pane-label">预览</div>
        <div className="md-editor-preview post-content">
          {value.trim() ? (
            <ReactMarkdown>{value}</ReactMarkdown>
          ) : (
            <p className="md-editor-placeholder">预览区域</p>
          )}
        </div>
      </div>
    </div>
  );
}
