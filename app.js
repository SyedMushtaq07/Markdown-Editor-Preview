/* ── MARKDOWN PARSER ─────────────────────────────────────── */

function parseMarkdown(md) {
  if (!md) return '';

  let html = md;

  // Escape HTML entities first (in code blocks only — we'll protect those)
  const codeBlocks = [];
  const inlineCodes = [];

  // Protect fenced code blocks
  html = html.replace(/```(\w*)\n?([\s\S]*?)```/g, (_, lang, code) => {
    const idx = codeBlocks.length;
    const escaped = escHtml(code.trimEnd());
    const langClass = lang ? ` class="language-${lang}"` : '';
    codeBlocks.push(`<pre><code${langClass}>${escaped}</code></pre>`);
    return `\x00CB${idx}\x00`;
  });

  // Protect inline code
  html = html.replace(/`([^`]+)`/g, (_, code) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code>${escHtml(code)}</code>`);
    return `\x00IC${idx}\x00`;
  });

  // Tables
  html = html.replace(/^\|(.+)\|\n\|[-: |]+\|\n((?:\|.+\|\n?)+)/gm, (_, header, body) => {
    const ths = header.split('|').filter(c => c.trim()).map(c => `<th>${c.trim()}</th>`).join('');
    const rows = body.trim().split('\n').map(row => {
      const tds = row.split('|').filter(c => c.trim()).map(c => `<td>${c.trim()}</td>`).join('');
      return `<tr>${tds}</tr>`;
    }).join('');
    return `<table><thead><tr>${ths}</tr></thead><tbody>${rows}</tbody></table>\n`;
  });

  // Task lists (must be before ul)
  html = html.replace(/^- \[( |x)\] (.+)$/gm, (_, checked, text) =>
    `<li><input type="checkbox" ${checked === 'x' ? 'checked' : ''} disabled /> ${text}</li>`
  );

  // Headings
  html = html.replace(/^###### (.+)$/gm, '<h6>$1</h6>');
  html = html.replace(/^##### (.+)$/gm, '<h5>$1</h5>');
  html = html.replace(/^#### (.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>');

  // Setext headings
  html = html.replace(/^([^\n]+)\n={3,}$/gm, '<h1>$1</h1>');
  html = html.replace(/^([^\n]+)\n-{3,}$/gm, '<h2>$1</h2>');

  // Horizontal rule
  html = html.replace(/^(-{3,}|_{3,}|\*{3,})$/gm, '<hr>');

  // Blockquotes (nested support)
  html = html.replace(/^(> .+(\n> .+)*)/gm, match => {
    const inner = match.replace(/^> /gm, '');
    return `<blockquote><p>${inner}</p></blockquote>`;
  });

  // Unordered lists
  html = html.replace(/(^[-*+] .+\n?)+/gm, match => {
    const items = match.trim().split('\n')
      .map(l => l.replace(/^[-*+] /, ''))
      .map(l => l.startsWith('<li>') ? l : `<li>${l}</li>`)
      .join('');
    return `<ul>${items}</ul>\n`;
  });

  // Ordered lists
  html = html.replace(/(^\d+\. .+\n?)+/gm, match => {
    const items = match.trim().split('\n')
      .map(l => l.replace(/^\d+\. /, ''))
      .map(l => `<li>${l}</li>`)
      .join('');
    return `<ol>${items}</ol>\n`;
  });

  // Bold+italic
  html = html.replace(/\*{3}(.+?)\*{3}/g, '<strong><em>$1</em></strong>');
  html = html.replace(/_{3}(.+?)_{3}/g, '<strong><em>$1</em></strong>');

  // Bold
  html = html.replace(/\*{2}(.+?)\*{2}/g, '<strong>$1</strong>');
  html = html.replace(/_{2}(.+?)_{2}/g, '<strong>$1</strong>');

  // Italic
  html = html.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
  html = html.replace(/_([^_\n]+)_/g, '<em>$1</em>');

  // Strikethrough
  html = html.replace(/~~(.+?)~~/g, '<del>$1</del>');

  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  // Auto-links
  html = html.replace(/(?<!\()(https?:\/\/[^\s<>"']+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');

  // Images
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');

  // Paragraphs — wrap blocks of text
  html = html.replace(/^(?!<[a-z]|$)(.+)/gm, line => {
    // Don't wrap lines that are already block elements
    if (/^<(h[1-6]|ul|ol|li|blockquote|pre|hr|table|tr|th|td|input)/.test(line)) return line;
    return `<p>${line}</p>`;
  });

  // Clean up multiple blank lines
  html = html.replace(/\n{3,}/g, '\n\n');

  // Restore inline codes
  html = html.replace(/\x00IC(\d+)\x00/g, (_, i) => inlineCodes[+i]);

  // Restore code blocks
  html = html.replace(/\x00CB(\d+)\x00/g, (_, i) => codeBlocks[+i]);

  return html;
}

function escHtml(str) {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* ── INITIAL CONTENT ─────────────────────────────────────── */
const STARTER = `# Welcome to Ink ✦

A **distraction-free** markdown editor with _live preview_.

---

## Features

- **Live preview** — synced as you type
- **Toolbar** — quick formatting buttons
- **Resizable panes** — drag the divider
- **Dark / Light** theme toggle
- **Export** — download as \`.md\`, \`.html\`, or \`.txt\`
- **Word count**, **read time**, cursor position

---

## Formatting

### Text Styles
**Bold**, *italic*, ***bold italic***, ~~strikethrough~~

### Blockquote

> "The secret of getting ahead is getting started."
> — Mark Twain

### Code

Inline \`code\` and blocks:

\`\`\`javascript
function greet(name) {
  return \`Hello, \${name}!\`;
}
console.log(greet('World'));
\`\`\`

### Table

| Feature | Status | Notes |
|---------|--------|-------|
| Live Preview | ✅ | Synced |
| Dark Mode | ✅ | Toggle ◑ |
| Export | ✅ | MD / HTML / TXT |
| Task Lists | ✅ | See below |

### Task List

- [x] Build the editor
- [x] Add live preview
- [ ] Add cloud sync
- [ ] Publish to the world

### Links & Images

[Visit GitHub](https://github.com) — auto-links: https://example.com

---

*Start writing your own document above this line — or clear everything and start fresh.*
`;

/* ── ELEMENTS ────────────────────────────────────────────── */
const editor     = document.getElementById('editor');
const preview    = document.getElementById('preview');
const lineNums   = document.getElementById('lineNumbers');
const stats      = document.getElementById('stats');
const saveInd    = document.getElementById('saveIndicator');
const cursorPos  = document.getElementById('cursorPos');
const readTime   = document.getElementById('readTime');
const charCount  = document.getElementById('charCount');
const layout     = document.getElementById('editorLayout');
const exportMenu = document.getElementById('exportMenu');

/* ── RENDER ──────────────────────────────────────────────── */
let saveTimer = null;

function render() {
  preview.innerHTML = parseMarkdown(editor.value);
  updateStats();
  updateLineNumbers();
  markDirty();
}

function updateStats() {
  const text   = editor.value;
  const words  = text.trim() ? text.trim().split(/\s+/).length : 0;
  const lines  = text.split('\n').length;
  const chars  = text.length;
  const minRead = Math.max(1, Math.ceil(words / 200));

  stats.textContent    = `${words.toLocaleString()} words · ${lines} lines`;
  charCount.textContent = `${chars.toLocaleString()} chars`;
  readTime.textContent  = `${minRead} min read`;
}

function updateLineNumbers() {
  const lines = editor.value.split('\n');
  const activeLine = editor.value.substr(0, editor.selectionStart).split('\n').length;
  lineNums.innerHTML = lines.map((_, i) =>
    `<span class="ln ${i + 1 === activeLine ? 'active' : ''}">${i + 1}</span>`
  ).join('');
  // Sync scroll
  lineNums.scrollTop = editor.scrollTop;
}

function updateCursor() {
  const val = editor.value;
  const sel = editor.selectionStart;
  const before = val.substring(0, sel);
  const ln  = before.split('\n').length;
  const col = before.split('\n').pop().length + 1;
  cursorPos.textContent = `Ln ${ln}, Col ${col}`;
  updateLineNumbers();
}

function markDirty() {
  saveInd.textContent = 'Unsaved';
  saveInd.className = 'save-indicator dirty';
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveInd.textContent = 'Saving…';
    saveInd.className = 'save-indicator saving';
    setTimeout(() => {
      localStorage.setItem('ink-content', editor.value);
      localStorage.setItem('ink-title', document.getElementById('docTitle').value);
      saveInd.textContent = 'Saved';
      saveInd.className = 'save-indicator';
    }, 400);
  }, 800);
}

/* ── EDITOR EVENTS ───────────────────────────────────────── */
editor.addEventListener('input', render);
editor.addEventListener('keyup', updateCursor);
editor.addEventListener('click', updateCursor);
editor.addEventListener('scroll', () => { lineNums.scrollTop = editor.scrollTop; });

// Tab key → insert spaces
editor.addEventListener('keydown', e => {
  if (e.key === 'Tab') {
    e.preventDefault();
    const start = editor.selectionStart, end = editor.selectionEnd;
    const spaces = '  ';
    editor.value = editor.value.slice(0, start) + spaces + editor.value.slice(end);
    editor.selectionStart = editor.selectionEnd = start + spaces.length;
    render();
  }

  // Ctrl/Cmd shortcuts
  if ((e.ctrlKey || e.metaKey)) {
    switch(e.key.toLowerCase()) {
      case 'b': e.preventDefault(); insertWrap('**','**'); break;
      case 'i': e.preventDefault(); insertWrap('*','*'); break;
      case 'k': e.preventDefault(); insertLink(); break;
      case 's': e.preventDefault(); forceSave(); break;
    }
  }

  // Auto-close brackets
  const pairs = { '(':')', '[':']', '{':'}', '"':'"', "'":"'" };
  if (pairs[e.key]) {
    const start = editor.selectionStart, end = editor.selectionEnd;
    if (start !== end) {
      e.preventDefault();
      const sel = editor.value.slice(start, end);
      const wrapped = e.key + sel + pairs[e.key];
      editor.value = editor.value.slice(0, start) + wrapped + editor.value.slice(end);
      editor.selectionStart = start + 1;
      editor.selectionEnd   = end + 1;
      render();
    }
  }

  // Enter in list → continue list
  if (e.key === 'Enter') {
    const val  = editor.value;
    const pos  = editor.selectionStart;
    const line = val.slice(0, pos).split('\n').pop();
    const listMatch = line.match(/^([-*+]|\d+\.) /);
    if (listMatch) {
      e.preventDefault();
      const prefix = listMatch[0];
      const insert = '\n' + prefix;
      editor.value = val.slice(0, pos) + insert + val.slice(pos);
      editor.selectionStart = editor.selectionEnd = pos + insert.length;
      render();
    }
  }
});

/* ── TOOLBAR ACTIONS ─────────────────────────────────────── */
function insertWrap(before, after, placeholder = '') {
  const start = editor.selectionStart, end = editor.selectionEnd;
  const sel = editor.value.slice(start, end) || placeholder;
  const wrapped = before + sel + after;
  editor.value = editor.value.slice(0, start) + wrapped + editor.value.slice(end);
  if (sel === placeholder) {
    editor.selectionStart = start + before.length;
    editor.selectionEnd   = start + before.length + sel.length;
  } else {
    editor.selectionStart = start + wrapped.length;
    editor.selectionEnd   = start + wrapped.length;
  }
  editor.focus(); render();
}

function insertLine(prefix) {
  const start = editor.selectionStart;
  const val   = editor.value;
  const lineStart = val.lastIndexOf('\n', start - 1) + 1;
  const lineEnd   = val.indexOf('\n', start);
  const line = val.slice(lineStart, lineEnd === -1 ? val.length : lineEnd);
  const newLine = line.startsWith(prefix) ? line.slice(prefix.length) : prefix + line;
  editor.value = val.slice(0, lineStart) + newLine + (lineEnd === -1 ? '' : val.slice(lineEnd));
  editor.selectionStart = editor.selectionEnd = start + (line.startsWith(prefix) ? -prefix.length : prefix.length);
  editor.focus(); render();
}

function insertLink() {
  const sel = editor.value.slice(editor.selectionStart, editor.selectionEnd);
  const url  = prompt('Enter URL:', 'https://');
  if (!url) return;
  const text = sel || 'Link text';
  const md   = `[${text}](${url})`;
  const start = editor.selectionStart;
  editor.value = editor.value.slice(0, start) + md + editor.value.slice(editor.selectionEnd);
  editor.selectionStart = editor.selectionEnd = start + md.length;
  editor.focus(); render();
}

function insertAtCursor(text) {
  const start = editor.selectionStart;
  editor.value = editor.value.slice(0, start) + text + editor.value.slice(editor.selectionEnd);
  editor.selectionStart = editor.selectionEnd = start + text.length;
  editor.focus(); render();
}

document.getElementById('toolbar').addEventListener('click', e => {
  const btn = e.target.closest('[data-cmd]');
  if (!btn) return;
  const cmd = btn.dataset.cmd;

  const cmds = {
    bold:        () => insertWrap('**','**','bold text'),
    italic:      () => insertWrap('*','*','italic text'),
    strikethrough: () => insertWrap('~~','~~','strikethrough'),
    h1:          () => insertLine('# '),
    h2:          () => insertLine('## '),
    h3:          () => insertLine('### '),
    ul:          () => insertLine('- '),
    ol:          () => insertLine('1. '),
    quote:       () => insertLine('> '),
    code:        () => insertWrap('`','`','code'),
    codeblock:   () => insertAtCursor('\n```\n\n```\n'),
    link:        () => insertLink(),
    hr:          () => insertAtCursor('\n---\n'),
    table:       () => insertAtCursor('\n| Column 1 | Column 2 | Column 3 |\n|----------|----------|----------|\n| Cell 1   | Cell 2   | Cell 3   |\n'),
  };

  cmds[cmd]?.();
});

/* ── FORCE SAVE ──────────────────────────────────────────── */
function forceSave() {
  clearTimeout(saveTimer);
  localStorage.setItem('ink-content', editor.value);
  localStorage.setItem('ink-title', document.getElementById('docTitle').value);
  saveInd.textContent = 'Saved';
  saveInd.className = 'save-indicator';
}

/* ── TITLE ───────────────────────────────────────────────── */
document.getElementById('docTitle').addEventListener('input', markDirty);

/* ── THEME ───────────────────────────────────────────────── */
let isDark = localStorage.getItem('ink-theme') === 'dark';

function applyTheme() {
  document.body.className = isDark ? 'theme-dark' : 'theme-light';
  localStorage.setItem('ink-theme', isDark ? 'dark' : 'light');
}

document.getElementById('themeBtn').addEventListener('click', () => {
  isDark = !isDark;
  applyTheme();
});

/* ── VIEW MODES ──────────────────────────────────────────── */
const splitBtn   = document.getElementById('splitBtn');
const editBtn    = document.getElementById('editBtn');
const previewBtn = document.getElementById('previewBtn');

function setView(mode) {
  layout.className = `editor-layout${mode !== 'split' ? ' ' + mode : ''}`;
  splitBtn.classList.toggle('active', mode === 'split');
  editBtn.classList.toggle('active',  mode === 'editor-only');
  previewBtn.classList.toggle('active', mode === 'preview-only');
}

splitBtn.addEventListener('click',   () => setView('split'));
editBtn.addEventListener('click',    () => setView('editor-only'));
previewBtn.addEventListener('click', () => setView('preview-only'));

/* ── RESIZABLE PANES ─────────────────────────────────────── */
const divider   = document.getElementById('divider');
const editorPane= document.getElementById('editorPane');
const previewPane= document.getElementById('previewPane');

let isResizing  = false;
let startX      = 0;
let startEditorW= 0;

divider.addEventListener('mousedown', e => {
  isResizing  = true;
  startX      = e.clientX;
  startEditorW= editorPane.getBoundingClientRect().width;
  divider.classList.add('dragging');
  document.body.style.cursor = 'col-resize';
  document.body.style.userSelect = 'none';
});

document.addEventListener('mousemove', e => {
  if (!isResizing) return;
  const container = layout.getBoundingClientRect();
  const dx = e.clientX - startX;
  const newW = Math.max(200, Math.min(container.width - 200, startEditorW + dx));
  editorPane.style.flex = 'none';
  editorPane.style.width = newW + 'px';
  previewPane.style.flex = '1';
  previewPane.style.width = '';
});

document.addEventListener('mouseup', () => {
  if (!isResizing) return;
  isResizing = false;
  divider.classList.remove('dragging');
  document.body.style.cursor = '';
  document.body.style.userSelect = '';
});

/* ── EXPORT ──────────────────────────────────────────────── */
document.getElementById('exportBtn').addEventListener('click', e => {
  e.stopPropagation();
  exportMenu.classList.toggle('hidden');
});

document.addEventListener('click', () => exportMenu.classList.add('hidden'));

exportMenu.addEventListener('click', e => {
  const btn = e.target.closest('[data-export]');
  if (!btn) return;
  const type = btn.dataset.export;
  const title = document.getElementById('docTitle').value || 'document';
  const md = editor.value;

  if (type === 'md') {
    download(title + '.md', md, 'text/markdown');
  } else if (type === 'html') {
    const fullHtml = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8"/>
<title>${escHtml(title)}</title>
<style>
  body { font-family: Georgia, serif; max-width: 720px; margin: 60px auto; padding: 0 24px; line-height: 1.8; color: #1c1917; }
  h1,h2,h3 { font-family: system-ui, sans-serif; }
  h1 { border-bottom: 2px solid #e85d3a; padding-bottom: 10px; }
  code { background: #f4f0eb; padding: 2px 6px; border-radius: 4px; font-size: 0.85em; }
  pre { background: #f4f0eb; padding: 18px; border-radius: 6px; overflow-x: auto; }
  blockquote { border-left: 3px solid #e85d3a; margin: 0; padding: 4px 20px; color: #78716c; }
  table { border-collapse: collapse; width: 100%; } th,td { border: 1px solid #e0dbd3; padding: 9px 14px; }
  a { color: #e85d3a; }
</style>
</head>
<body>${parseMarkdown(md)}</body>
</html>`;
    download(title + '.html', fullHtml, 'text/html');
  } else if (type === 'txt') {
    download(title + '.txt', md.replace(/[#*_~`>]/g,'').replace(/\[([^\]]+)\]\([^)]+\)/g,'$1'), 'text/plain');
  } else if (type === 'copy') {
    navigator.clipboard.writeText(parseMarkdown(md)).then(() => {
      btn.textContent = '✓ Copied!';
      setTimeout(() => { btn.textContent = 'Copy HTML'; }, 2000);
    });
  }
});

function download(filename, content, mime) {
  const a = Object.assign(document.createElement('a'), {
    href: URL.createObjectURL(new Blob([content], { type: mime })),
    download: filename,
  });
  a.click();
  URL.revokeObjectURL(a.href);
}

/* ── INIT ────────────────────────────────────────────────── */
const saved = localStorage.getItem('ink-content');
const savedTitle = localStorage.getItem('ink-title');
editor.value = saved ?? STARTER;
if (savedTitle) document.getElementById('docTitle').value = savedTitle;
applyTheme();
render();
updateCursor();