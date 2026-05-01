import type { OutlineItem as OutlineItemType } from 'shared/types';

interface OutlineItemProps {
  item: OutlineItemType;
}

export function OutlineItem({ item }: OutlineItemProps) {
  const indent = (item.level - 1) * 16;

  const handleClick = () => {
    // Try by ID first (works for preview mode with react-markdown)
    const byId = document.getElementById(item.anchor_id);
    if (byId) {
      byId.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    // Try finding heading by text content in rendered DOM (preview mode)
    const allHeadings = document.querySelectorAll('h1, h2, h3, h4, h5, h6');
    for (const el of allHeadings) {
      if (el.textContent?.trim() === item.heading_text) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }

    // Edit mode: search textarea content
    const textarea = document.querySelector('textarea');
    if (textarea) {
      const content = textarea.value;
      // Escape special regex chars in heading text
      const escaped = item.heading_text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Match the heading line: start of line, # marks, then heading text
      const regex = new RegExp(`^#{1,6}\\s+${escaped}\\s*$`, 'm');
      const match = content.match(regex);
      if (match && match.index !== undefined) {
        const beforeMatch = content.substring(0, match.index);
        const lineNumber = beforeMatch.split('\n').length;
        const lineHeight = 25; // approximate monospace line height in px
        textarea.scrollTop = Math.max(0, (lineNumber - 3) * lineHeight);
      }
    }
  };

  return (
    <div>
      <button
        className="w-full text-left px-4 py-1 text-sm text-gray-600 hover:bg-gray-100 hover:text-primary
                   transition-colors truncate block"
        style={{ paddingLeft: 16 + indent }}
        onClick={handleClick}
        title={item.heading_text}
      >
        <span className="text-primary text-xs mr-2 font-mono">{item.number_path}</span>
        {item.heading_text}
      </button>
      {item.children && item.children.length > 0 && (
        item.children.map(child => (
          <OutlineItem key={child.id} item={child} />
        ))
      )}
    </div>
  );
}
