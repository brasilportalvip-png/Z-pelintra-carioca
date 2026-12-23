import React from 'react';
import { parseReading, type TextPart } from '../utils/readingText';

interface ReadingViewerProps {
  content: string;
  className?: string;
  /** Usado no balão do chat, que já define o tamanho da letra. */
  compact?: boolean;
}

const Inline: React.FC<{ parts: TextPart[] }> = ({ parts }) => (
  <>
    {parts.map((p, i) =>
      p.style === 'bold' ? <strong key={i} className="font-bold text-[#F5D67A]">{p.text}</strong> : p.style === 'italic' ? <em key={i}>{p.text}</em> : <React.Fragment key={i}>{p.text}</React.Fragment>
    )}
  </>
);

export const ReadingViewer: React.FC<ReadingViewerProps> = ({ content, className = '', compact = false }) => {
  const blocks = parseReading(content);
  if (blocks.length === 0) return null;
  const body = compact ? '' : 'text-gray-200 font-sans text-sm md:text-base';

  return (
    <div className={`${compact ? 'space-y-2.5' : 'space-y-4'} leading-relaxed ${className}`}>
      {blocks.map((block, idx) => {
        if (block.kind === 'heading') {
          return (
            <h4 key={idx} className="mt-4 border-b border-[#D4AF37]/20 pb-1 font-serif text-base font-bold text-[#D4AF37] first:mt-0">
              <Inline parts={block.parts} />
            </h4>
          );
        }
        if (block.kind === 'item') {
          return (
            <p key={idx} className={`${body} relative pl-4 before:absolute before:left-0 before:text-[#D4AF37] before:content-['•']`}>
              <Inline parts={block.parts} />
            </p>
          );
        }
        return <p key={idx} className={body}><Inline parts={block.parts} /></p>;
      })}
    </div>
  );
};
