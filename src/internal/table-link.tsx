'use client';
import * as React from 'react';
import { createPortal } from 'react-dom';
import { ArrowSquareOutIcon, CopySimpleIcon, PencilSimpleIcon } from '@phosphor-icons/react/dist/ssr';
import type { TableLinkOptions, TableLinkPreview, TableLinkValue } from '../components/data-types.js';
import { safeLinkUrl } from './table-link-value.js';
import { resolveTableLinkPreview } from './table-link-preview.js';

/** Prévia sob demanda, fora da área de rolagem da tabela. */
export function TableLink({ value, options, onEdit }: {
  value: TableLinkValue; options?: TableLinkOptions; onEdit?: () => void;
}) {
  const trigger = React.useRef<HTMLButtonElement>(null);
  const panel = React.useRef<HTMLDivElement>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const id = React.useId();
  const [open, setOpen] = React.useState(false);
  const [position, setPosition] = React.useState({ top: 0, left: 0 });
  const [preview, setPreview] = React.useState<TableLinkPreview | null>(null);
  const [status, setStatus] = React.useState<'idle' | 'loading' | 'error'>('idle');
  const url = safeLinkUrl(value.url);
  const resolve = options?.resolvePreview ?? resolveTableLinkPreview;
  const cancelClose = () => clearTimeout(timer.current);
  const closeLater = () => {
    cancelClose();
    timer.current = setTimeout(() => {
      if (!panel.current?.contains(document.activeElement) && document.activeElement !== trigger.current) setOpen(false);
    }, 180);
  };
  React.useEffect(() => () => clearTimeout(timer.current), []);
  React.useEffect(() => {
    setPreview(null);
    if (!open || !url) { setStatus('idle'); return; }
    const controller = new AbortController();
    setStatus('loading');
    Promise.resolve().then(() => resolve(url, controller.signal)).then(result => {
      if (!controller.signal.aborted) { setPreview(result); setStatus('idle'); }
    }, () => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, [open, url, resolve]);
  React.useLayoutEffect(() => {
    if (!open) return;
    const update = () => {
      const rect = trigger.current?.getBoundingClientRect();
      if (!rect) return;
      const height = panel.current?.getBoundingClientRect().height ?? 0;
      setPosition({ left: Math.max(8, Math.min(rect.left, window.innerWidth - 328)), top: Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - height - 8)) });
    };
    const outside = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node) && !panel.current?.contains(event.target as Node)) setOpen(false);
    };
    update();
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);
    document.addEventListener('pointerdown', outside);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
      document.removeEventListener('pointerdown', outside);
    };
  }, [open, preview, status]);
  const escape = (event: React.KeyboardEvent) => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); trigger.current?.focus(); setOpen(false); }
  };
  if (!url) return <>{value.text || value.url}</>;
  const image = safeLinkUrl(preview?.image);
  const icon = safeLinkUrl(preview?.icon);
  const hostname = new URL(url).hostname.replace(/^www\./, '');
  return <span data-input-owner={id} onTouchStart={event => event.stopPropagation()}>
    <button ref={trigger} type="button" className="max-w-full truncate text-primary underline decoration-primary/40 underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
      aria-haspopup="dialog" aria-expanded={open} aria-controls={open ? id : undefined}
      onMouseEnter={() => { cancelClose(); setOpen(true); }} onMouseLeave={closeLater}
      onFocus={() => setOpen(true)} onBlur={closeLater} onKeyDown={event => {
        escape(event);
        if (event.key === 'ArrowDown' || (event.key === 'Tab' && !event.shiftKey && open)) {
          event.preventDefault(); panel.current?.querySelector<HTMLElement>('a,button')?.focus();
        }
      }} onClick={event => { event.stopPropagation(); setOpen(true); }}>{value.text || value.url}</button>
    {open && createPortal(<div ref={panel} id={id} role="dialog" aria-label="Prévia do link" data-input-portal={id}
      style={{ position: 'fixed', ...position, width: 320, maxWidth: 'calc(100vw - 16px)', maxHeight: 'calc(100vh - 16px)', zIndex: 1000 }}
      className="overflow-auto rounded-xl border border-border bg-card p-3 text-left text-sm text-foreground shadow-lg"
      onMouseEnter={cancelClose} onMouseLeave={closeLater} onBlur={closeLater} onKeyDown={escape}
      onClick={event => event.stopPropagation()} onTouchStart={event => event.stopPropagation()}>
      <div className="flex min-w-0 items-center gap-2">
        {icon ? <img key={icon} src={icon} alt="" width={20} height={20} className="size-5 shrink-0 rounded-sm" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true; }} />
          : <span className="size-5 shrink-0 rounded-sm bg-muted" aria-hidden="true" />}
        <a href={url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 truncate font-medium text-primary hover:underline">{preview?.title || value.text || hostname}</a>
        <button type="button" className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Copiar link"
          onClick={() => void navigator.clipboard?.writeText(url)}><CopySimpleIcon size={17} /><span className="sr-only">Copiar link</span></button>
        {onEdit && <button type="button" className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Editar link"
          onClick={() => { setOpen(false); onEdit(); }}><PencilSimpleIcon size={17} /><span className="sr-only">Editar link</span></button>}
        <a href={url} target="_blank" rel="noopener noreferrer" className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label="Abrir link"><ArrowSquareOutIcon size={17} /><span className="sr-only">Abrir link</span></a>
      </div>
      <p className="mt-0.5 truncate pl-7 text-xs text-muted-foreground">{hostname}</p>
      {image && <img key={image} src={image} alt={preview?.title || value.text || 'Prévia'} className="mt-3 h-36 w-full rounded-lg border border-border object-contain" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true; }} />}
      {preview?.description && <p className="mt-3 line-clamp-2 text-xs leading-5 text-muted-foreground">{preview.description}</p>}
      {status === 'loading' && <p role="status" className="mt-3 text-xs text-muted-foreground">Carregando prévia…</p>}
      {status === 'error' && <p role="status" className="mt-3 text-xs text-muted-foreground">Prévia indisponível. Você ainda pode abrir o link.</p>}
      <div className="mt-3 flex items-center gap-2 border-t border-border pt-2 text-xs text-muted-foreground">
        <span className="line-clamp-1 flex-1">{preview?.siteName || hostname}</span>
        <button type="button" className="rounded px-2 py-1 hover:bg-muted hover:text-foreground" onClick={() => { trigger.current?.focus(); setOpen(false); }}>Fechar</button>
      </div>
    </div>, document.body)}
  </span>;
}
