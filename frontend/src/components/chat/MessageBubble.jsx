/**
 * components/chat/MessageBubble.jsx
 * ----------------------------------------------------------------------------
 * Affiche un message :
 *  - utilisateur : bulle simple à droite ;
 *  - assistant   : réponse Markdown (react-markdown, sans HTML brut, donc
 *    pas de risque XSS) avec citations [n] cliquables et liste des sources ;
 *  - refus (found=false) : style distinct, pour que l'utilisateur comprenne
 *    que l'information n'est PAS dans ses documents.
 */
import { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Bot, SearchX, User } from 'lucide-react';
import { linkCitations } from '../../utils/format.js';
import { SourceList } from './SourceList.jsx';

export function MessageBubble({ message, index }) {
  const [highlighted, setHighlighted] = useState(null);
  const idPrefix = `msg-${index}-source`;

  if (message.role === 'user') {
    return (
      <div className="flex justify-end gap-3">
        <div className={`max-w-[85%] rounded-2xl rounded-tr-sm bg-indigo-600 px-4 py-2.5 whitespace-pre-wrap text-white shadow-sm ${message.pending ? 'opacity-70' : ''}`}>
          {message.content}
        </div>
        <div className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-200 sm:flex">
          <User className="h-4 w-4 text-slate-600" aria-hidden />
        </div>
      </div>
    );
  }

  const notFound = message.found === false;

  /** Rend les liens « #source-n » comme des pastilles qui surlignent la source. */
  const components = {
    a({ href, children }) {
      const match = href?.match(/^#source-(\d+)$/);
      if (!match) {
        return (
          <a href={href} target="_blank" rel="noreferrer">
            {children}
          </a>
        );
      }
      const ref = Number(match[1]);
      return (
        <button
          type="button"
          onClick={() => {
            setHighlighted(ref);
            document.getElementById(`${idPrefix}-${ref}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }}
          className="mx-0.5 inline-flex h-5 min-w-5 -translate-y-0.5 items-center justify-center rounded-md bg-indigo-100 px-1 align-middle text-[11px] font-semibold text-indigo-700 no-underline hover:bg-indigo-200"
          aria-label={`Voir la source ${ref}`}
        >
          {ref}
        </button>
      );
    },
  };

  return (
    <div className="flex gap-3">
      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${notFound ? 'bg-amber-100' : 'bg-indigo-100'}`}>
        {notFound ? <SearchX className="h-4 w-4 text-amber-700" aria-hidden /> : <Bot className="h-4 w-4 text-indigo-700" aria-hidden />}
      </div>
      <div
        className={`max-w-[90%] min-w-0 rounded-2xl rounded-tl-sm border px-4 py-3 shadow-sm ${
          notFound ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-slate-200 bg-white'
        }`}
      >
        {notFound ? (
          <p>{message.content}</p>
        ) : (
          <div className="prose prose-sm prose-slate max-w-none">
            <ReactMarkdown components={components}>{linkCitations(message.content)}</ReactMarkdown>
          </div>
        )}
        <SourceList sources={message.sources} idPrefix={idPrefix} highlighted={highlighted} />
      </div>
    </div>
  );
}
