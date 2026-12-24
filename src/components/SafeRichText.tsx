import React from 'react';

interface SafeRichTextProps {
  text: string;
  className?: string;
  as?: 'div' | 'span';
}

type AllowedWrapperTag = 'b' | 'code' | 'span';

interface StackFrame {
  tag: AllowedWrapperTag;
  className?: string;
  children: React.ReactNode[];
}

const TOKEN_REGEX =
  /(<br\s*\/?>|<b>|<\/b>|<code>|<\/code>|<span\s+class="text-slate-400">|<\/span>)/gi;

/**
 * Safely renders a strictly allowlisted subset of inline formatting tags
 * (<b>, <code>, <br>, <span class="text-slate-400">) as React elements.
 * All other angle-bracket sequences (such as CLI placeholders like <vlan-id>
 * or untrusted HTML/script tags) remain escaped plain text.
 */
export function parseSafeRichText(input: string): React.ReactNode[] {
  if (!input) return [];

  const tokens = input.split(TOKEN_REGEX);
  const rootChildren: React.ReactNode[] = [];
  const stack: StackFrame[] = [];
  let keyCounter = 0;

  const pushNode = (node: React.ReactNode) => {
    if (stack.length > 0) {
      stack[stack.length - 1].children.push(node);
    } else {
      rootChildren.push(node);
    }
  };

  for (const token of tokens) {
    if (!token) continue;
    const lower = token.toLowerCase();

    if (/^<br\s*\/?>$/.test(lower)) {
      pushNode(<br key={`br-${keyCounter++}`} />);
    } else if (lower === '<b>') {
      stack.push({ tag: 'b', children: [] });
    } else if (lower === '<code>') {
      stack.push({ tag: 'code', children: [] });
    } else if (lower === '<span class="text-slate-400">') {
      stack.push({ tag: 'span', className: 'text-slate-400', children: [] });
    } else if (lower === '</b>' || lower === '</code>' || lower === '</span>') {
      const closingTag = lower.slice(2, -1) as AllowedWrapperTag;
      if (stack.length > 0 && stack[stack.length - 1].tag === closingTag) {
        const frame = stack.pop()!;
        const key = `${frame.tag}-${keyCounter++}`;
        const element =
          frame.tag === 'b' ? (
            <strong key={key} className="font-semibold">
              {frame.children}
            </strong>
          ) : frame.tag === 'code' ? (
            <code
              key={key}
              className="rounded bg-slate-800/80 px-1 py-0.5 font-mono text-[0.92em]"
            >
              {frame.children}
            </code>
          ) : (
            <span key={key} className={frame.className}>
              {frame.children}
            </span>
          );
        pushNode(element);
      } else {
        // Mismatched closing tag is kept as safe literal text
        pushNode(token);
      }
    } else {
      pushNode(token);
    }
  }

  // Close any unclosed formatting frames safely
  while (stack.length > 0) {
    const frame = stack.pop()!;
    const key = `${frame.tag}-${keyCounter++}`;
    const element =
      frame.tag === 'b' ? (
        <strong key={key} className="font-semibold">
          {frame.children}
        </strong>
      ) : frame.tag === 'code' ? (
        <code
          key={key}
          className="rounded bg-slate-800/80 px-1 py-0.5 font-mono text-[0.92em]"
        >
          {frame.children}
        </code>
      ) : (
        <span key={key} className={frame.className}>
          {frame.children}
        </span>
      );
    pushNode(element);
  }

  return rootChildren;
}

export const SafeRichText: React.FC<SafeRichTextProps> = ({
  text,
  className,
  as = 'div'
}) => {
  const nodes = parseSafeRichText(text);
  if (as === 'span') {
    return <span className={className}>{nodes}</span>;
  }
  return <div className={className}>{nodes}</div>;
};
