import { useRef, useEffect, useCallback } from 'react';

interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export function MarkdownEditor({ value, onChange }: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Preserve scroll position
  const handleChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value);
  }, [onChange]);

  // Handle tab key
  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = e.currentTarget;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const newValue = value.substring(0, start) + '    ' + value.substring(end);
      onChange(newValue);
      // Restore cursor position
      requestAnimationFrame(() => {
        textarea.selectionStart = textarea.selectionEnd = start + 4;
      });
    }
  }, [value, onChange]);

  // Auto-resize textarea? No — just use full height with overflow scroll.

  return (
    <div className="h-full">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        className="w-full h-full resize-none p-8 font-mono text-sm leading-relaxed
                   outline-none border-none bg-white text-gray-800
                   placeholder-gray-300"
        style={{
          fontFamily: '"JetBrains Mono", "Fira Code", "Consolas", "Monaco", monospace',
          fontSize: '14px',
          lineHeight: '1.8',
          tabSize: 4,
        }}
        placeholder="开始编写 Markdown 内容...

# 一级标题
## 二级标题
### 三级标题

```cpp
// 代码块支持语法高亮
int main() {
    return 0;
}
```
"
        spellCheck={false}
      />
    </div>
  );
}
