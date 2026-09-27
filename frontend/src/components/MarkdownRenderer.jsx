import React, { useState } from 'react';
import { CopyIcon, CheckIcon } from './Icons.jsx';

function CodeBlock({ language, code }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="code-block-wrapper">
      <div className="code-block-header">
        <span className="code-lang-label">{language || 'text'}</span>
        <button 
          className="code-copy-btn" 
          onClick={handleCopy}
          aria-label="Copy code to clipboard"
          type="button"
        >
          {copied ? (
            <>
              <CheckIcon size={14} className="text-emerald-400" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <CopyIcon size={14} />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>
      <pre className="code-block-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

// Format inline text: **bold**, *italic*, `code`, [links]
function formatInline(text) {
  if (!text) return "";

  // Split by code snippets first: `code`
  const parts = [];
  const codeRegex = /`([^`]+)`/g;
  let lastIdx = 0;
  let match;

  while ((match = codeRegex.exec(text)) !== null) {
    if (match.index > lastIdx) {
      parts.push({ type: 'text', content: text.substring(lastIdx, match.index) });
    }
    parts.push({ type: 'code', content: match[1] });
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < text.length) {
    parts.push({ type: 'text', content: text.substring(lastIdx) });
  }

  return parts.map((part, i) => {
    if (part.type === 'code') {
      return <code key={i} className="inline-code">{part.content}</code>;
    }

    // Process bold **text** and italic *text*
    let subStr = part.content;
    const tokens = [];
    const boldRegex = /\*\*([^*]+)\*\*/g;
    let bLast = 0;
    let bMatch;

    while ((bMatch = boldRegex.exec(subStr)) !== null) {
      if (bMatch.index > bLast) {
        tokens.push({ type: 'regular', content: subStr.substring(bLast, bMatch.index) });
      }
      tokens.push({ type: 'bold', content: bMatch[1] });
      bLast = bMatch.index + bMatch[0].length;
    }
    if (bLast < subStr.length) {
      tokens.push({ type: 'regular', content: subStr.substring(bLast) });
    }

    return (
      <React.Fragment key={i}>
        {tokens.map((tok, j) => {
          if (tok.type === 'bold') {
            return <strong key={j} className="font-semibold text-slate-100">{tok.content}</strong>;
          }
          return tok.content;
        })}
      </React.Fragment>
    );
  });
}

export default function MarkdownRenderer({ content, isStreaming = false }) {
  if (!content) return null;

  // Split text into code blocks and markdown sections
  const elements = [];
  const codeBlockRegex = /```([a-zA-Z0-9_\-\.\+]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    // Content before code block
    if (match.index > lastIndex) {
      elements.push({
        type: 'markdown',
        text: content.substring(lastIndex, match.index)
      });
    }

    // Code block itself
    elements.push({
      type: 'codeblock',
      language: match[1]?.trim() || 'code',
      code: match[2]?.replace(/\n$/, '') || ''
    });

    lastIndex = match.index + match[0].length;
  }

  // Trailing content
  if (lastIndex < content.length) {
    const remaining = content.substring(lastIndex);
    // Check if there is an unclosed code block during active streaming
    const unclosedMatch = remaining.match(/```([a-zA-Z0-9_\-\.\+]*)\n([\s\S]*)$/);
    if (unclosedMatch) {
      const beforeUnclosed = remaining.substring(0, unclosedMatch.index);
      if (beforeUnclosed) {
        elements.push({ type: 'markdown', text: beforeUnclosed });
      }
      elements.push({
        type: 'codeblock',
        language: unclosedMatch[1]?.trim() || 'code',
        code: unclosedMatch[2] || ''
      });
    } else {
      elements.push({
        type: 'markdown',
        text: remaining
      });
    }
  }

  return (
    <div className="markdown-body">
      {elements.map((el, idx) => {
        if (el.type === 'codeblock') {
          return <CodeBlock key={idx} language={el.language} code={el.code} />;
        }

        // Render markdown lines
        const lines = el.text.split('\n');
        const renderedLines = [];
        let inList = false;
        let listItems = [];
        let listType = 'ul';

        const flushList = () => {
          if (listItems.length > 0) {
            if (listType === 'ol') {
              renderedLines.push(
                <ol key={`ol-${renderedLines.length}`} className="md-ol">
                  {listItems.map((li, liIdx) => (
                    <li key={liIdx}>{formatInline(li)}</li>
                  ))}
                </ol>
              );
            } else {
              renderedLines.push(
                <ul key={`ul-${renderedLines.length}`} className="md-ul">
                  {listItems.map((li, liIdx) => (
                    <li key={liIdx}>{formatInline(li)}</li>
                  ))}
                </ul>
              );
            }
            listItems = [];
            inList = false;
          }
        };

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const trimmed = line.trim();

          // Headings
          if (trimmed.startsWith('### ')) {
            flushList();
            renderedLines.push(<h3 key={i} className="md-h3">{formatInline(trimmed.substring(4))}</h3>);
          } else if (trimmed.startsWith('## ')) {
            flushList();
            renderedLines.push(<h2 key={i} className="md-h2">{formatInline(trimmed.substring(3))}</h2>);
          } else if (trimmed.startsWith('# ')) {
            flushList();
            renderedLines.push(<h1 key={i} className="md-h1">{formatInline(trimmed.substring(2))}</h1>);
          }
          // Blockquote
          else if (trimmed.startsWith('> ')) {
            flushList();
            renderedLines.push(<blockquote key={i} className="md-quote">{formatInline(trimmed.substring(2))}</blockquote>);
          }
          // Unordered list
          else if (/^[-*]\s+/.test(trimmed)) {
            if (!inList || listType !== 'ul') {
              flushList();
              inList = true;
              listType = 'ul';
            }
            listItems.push(trimmed.replace(/^[-*]\s+/, ''));
          }
          // Ordered list
          else if (/^\d+\.\s+/.test(trimmed)) {
            if (!inList || listType !== 'ol') {
              flushList();
              inList = true;
              listType = 'ol';
            }
            listItems.push(trimmed.replace(/^\d+\.\s+/, ''));
          }
          // Table or separator
          else if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
            flushList();
            // simple row
            const cells = trimmed.slice(1, -1).split('|').map(c => c.trim());
            // Check if it's separator row |---|---|
            if (cells.every(c => /^:?-+:?$/.test(c))) {
              // skip divider
              continue;
            }
            renderedLines.push(
              <div key={i} className="md-table-row">
                {cells.map((cell, cIdx) => (
                  <span key={cIdx} className="md-table-cell">{formatInline(cell)}</span>
                ))}
              </div>
            );
          }
          // Empty line
          else if (!trimmed) {
            flushList();
          }
          // Normal paragraph
          else {
            flushList();
            renderedLines.push(<p key={i} className="md-p">{formatInline(line)}</p>);
          }
        }
        flushList();

        return <React.Fragment key={idx}>{renderedLines}</React.Fragment>;
      })}
      {isStreaming && <span className="stream-cursor" aria-hidden="true" />}
    </div>
  );
}
