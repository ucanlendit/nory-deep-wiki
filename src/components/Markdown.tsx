import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { tomorrow } from 'react-syntax-highlighter/dist/cjs/styles/prism';
import Mermaid from './Mermaid';

interface MarkdownProps {
  content: string;
}

// Mermaid diagram type keywords that appear at the start of a diagram definition
const MERMAID_KEYWORDS = /^(graph\s|graph\n|flowchart\s|flowchart\n|sequenceDiagram|classDiagram|stateDiagram|erDiagram|gantt|pie|gitgraph|journey|mindmap|timeline|quadrantChart|sankey|xychart|block-beta)/;

/**
 * Removes plain-text "Sources: [file1], [file2]." citations that duplicate
 * the markdown-link "Sources: [file1:1-200](), [file2:1-200]()" citations.
 * Matches "Sources:" followed by [bracket] entries that are NOT markdown links (no trailing "()" ).
 */
function removeDuplicateSourceCitations(content: string): string {
  // Remove plain-text Sources citations (not markdown links)
  let processed = content.replace(/Sources:\s*(?:\[[^\]]+\](?!\s*\()[\s,.]*)+/g, '');
  // Put remaining Sources: citations on their own line for readability
  processed = processed.replace(/([^\n])\s+(Sources:\s*\[)/g, '$1<br/>\n$2');
  return processed;
}

/**
 * Preprocesses markdown content to ensure mermaid diagrams are properly fenced.
 * Handles cases where:
 * - Code blocks use ``` without the `mermaid` language tag
 * - Content is wrapped in """ (triple double-quotes) instead of backticks
 */
function preprocessMermaidContent(content: string): string {
  // Replace """ delimited blocks containing mermaid content with proper fenced blocks
  let processed = content.replace(/"{3}\s*\n([\s\S]*?)"{3}/g, (_match, code: string) => {
    const trimmedCode = code.trim();
    if (MERMAID_KEYWORDS.test(trimmedCode)) {
      return '```mermaid\n' + trimmedCode + '\n```';
    }
    // Not mermaid, convert to regular code block
    return '```\n' + code + '```';
  });

  // Re-tag untagged ``` code blocks that contain mermaid content
  processed = processed.replace(/```\s*\n([\s\S]*?)```/g, (match, code: string) => {
    const trimmedCode = code.trim();
    if (MERMAID_KEYWORDS.test(trimmedCode)) {
      return '```mermaid\n' + trimmedCode + '\n```';
    }
    return match;
  });

  return processed;
}

const Markdown: React.FC<MarkdownProps> = ({ content }) => {
  // Define markdown components
  // Note: react-markdown v9+ passes a `node` prop to all components.
  // We must destructure it out to avoid leaking it onto DOM elements as `node="[object Object]"`.
  const MarkdownComponents: React.ComponentProps<typeof ReactMarkdown>['components'] = {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    p({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <p className="mb-3 text-sm leading-relaxed dark:text-white" {...props}>{children}</p>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    h1({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <h1 className="text-xl font-bold mt-6 mb-3 dark:text-white" {...props}>{children}</h1>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    h2({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      // Special styling for ReAct headings
      if (children && typeof children === 'string') {
        const text = children.toString();
        if (text.includes('Thought') || text.includes('Action') || text.includes('Observation') || text.includes('Answer')) {
          return (
            <h2
              className={`text-base font-bold mt-5 mb-3 p-2 rounded ${
                text.includes('Thought') ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' :
                text.includes('Action') ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                text.includes('Observation') ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300' :
                text.includes('Answer') ? 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300' :
                'dark:text-white'
              }`}
              {...props}
            >
              {children}
            </h2>
          );
        }
      }
      return <h2 className="text-lg font-bold mt-5 mb-3 dark:text-white" {...props}>{children}</h2>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    h3({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <h3 className="text-base font-semibold mt-4 mb-2 dark:text-white" {...props}>{children}</h3>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    h4({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <h4 className="text-sm font-semibold mt-3 mb-2 dark:text-white" {...props}>{children}</h4>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ul({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <ul className="list-disc pl-6 mb-4 text-sm dark:text-white space-y-2" {...props}>{children}</ul>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    ol({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <ol className="list-decimal pl-6 mb-4 text-sm dark:text-white space-y-2" {...props}>{children}</ol>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    li({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <li className="mb-2 text-sm leading-relaxed dark:text-white" {...props}>{children}</li>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    a({ children, href, node, ...props }: { children?: React.ReactNode; href?: string; node?: unknown }) {
      // Render empty/missing hrefs as plain text (e.g. source citations like [file.ts:1-200]())
      if (!href) {
        return (
          <code className="font-mono text-xs bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded text-gray-600 dark:text-gray-400">
            {children}
          </code>
        );
      }
      return (
        <a
          href={href}
          className="text-purple-600 dark:text-purple-400 hover:underline font-medium"
          target="_blank"
          rel="noopener noreferrer"
          {...props}
        >
          {children}
        </a>
      );
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    blockquote({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return (
        <blockquote
          className="border-l-4 border-gray-300 dark:border-gray-700 pl-4 py-1 text-gray-700 dark:text-gray-300 italic my-4 text-sm"
          {...props}
        >
          {children}
        </blockquote>
      );
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    table({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return (
        <div className="overflow-x-auto my-6 rounded-md">
          <table className="min-w-full text-sm border-collapse" {...props}>
            {children}
          </table>
        </div>
      );
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    thead({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <thead className="bg-gray-100 dark:bg-gray-800" {...props}>{children}</thead>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    tbody({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <tbody className="divide-y divide-gray-200 dark:divide-gray-700" {...props}>{children}</tbody>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    tr({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <tr className="hover:bg-gray-50 dark:hover:bg-gray-900" {...props}>{children}</tr>;
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    th({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return (
        <th
          className="px-4 py-3 text-left font-medium text-gray-700 dark:text-gray-300"
          {...props}
        >
          {children}
        </th>
      );
    },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    td({ children, node, ...props }: { children?: React.ReactNode; node?: unknown }) {
      return <td className="px-4 py-3 border-t border-gray-200 dark:border-gray-700" {...props}>{children}</td>;
    },
    code(props: {
      inline?: boolean;
      className?: string;
      children?: React.ReactNode;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      [key: string]: any; // Using any here as it's required for ReactMarkdown components
    }) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { inline, className, children, node, ...otherProps } = props;
      const match = /language-(\w+)/.exec(className || '');
      const codeContent = children ? String(children).replace(/\n$/, '') : '';

      // Handle Mermaid diagrams
      if (!inline && match && match[1] === 'mermaid') {
        return (
          <div className="my-8 bg-gray-50 dark:bg-gray-800 rounded-md overflow-hidden shadow-sm">
            <Mermaid
              chart={codeContent}
              className="w-full max-w-full"
              zoomingEnabled={true}
            />
          </div>
        );
      }

      // Handle code blocks
      if (!inline && match) {
        return (
          <div className="my-6 rounded-md overflow-hidden text-sm shadow-sm">
            <div className="bg-gray-800 text-gray-200 px-5 py-2 text-sm flex justify-between items-center">
              <span>{match[1]}</span>
              <button
                onClick={() => {
                  navigator.clipboard.writeText(codeContent);
                }}
                className="text-gray-400 hover:text-white"
                title="Copy code"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                  />
                </svg>
              </button>
            </div>
            <SyntaxHighlighter
              language={match[1]}
              style={tomorrow}
              className="!text-sm"
              customStyle={{ margin: 0, borderRadius: '0 0 0.375rem 0.375rem', padding: '1rem' }}
              showLineNumbers={true}
              wrapLines={true}
              wrapLongLines={true}
              {...otherProps}
            >
              {codeContent}
            </SyntaxHighlighter>
          </div>
        );
      }

      // Handle inline code
      return (
        <code
          className={`${className} font-mono bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-pink-500 dark:text-pink-400 text-sm`}
          {...otherProps}
        >
          {children}
        </code>
      );
    },
  };

  const processedContent = removeDuplicateSourceCitations(preprocessMermaidContent(content));

  return (
    <div className="prose prose-base dark:prose-invert max-w-none px-2 py-4">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeRaw]}
        components={MarkdownComponents}
      >
        {processedContent}
      </ReactMarkdown>
    </div>
  );
};

export default Markdown;