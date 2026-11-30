'use client';
import * as React from 'react';
import { createPortal } from 'react-dom';
import type { TableLinkOptions, TableLinkPreview, TableLinkValue } from '../components/data-types.js';
import { safeLinkUrl } from './table-link-value.js';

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
  const resolve = options?.resolvePreview;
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
    if (!open || !url || !resolve) { setStatus('idle'); return; }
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
      setPosition({ left: Math.max(8, Math.min(rect.left, window.innerWidth - 328)),
        top: Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - height - 8)) });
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
  const image = safeLinkUrl(preview?.image), icon = safeLinkUrl(preview?.icon);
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
      className="overflow-auto rounded-lg border border-border bg-card p-3 text-left text-sm text-foreground shadow-lg"
      onMouseEnter={cancelClose} onMouseLeave={closeLater} onBlur={closeLater} onKeyDown={escape}
      onClick={event => event.stopPropagation()} onTouchStart={event => event.stopPropagation()}>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        {icon && <img key={icon} src={icon} alt="" width={20} height={20} referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true; }} />}
        <span className="truncate">{preview?.siteName || new URL(url).hostname}</span>
      </div>
      {image && <img key={image} src={image} alt={preview?.title || value.text || 'Prévia'} className="mt-3 h-36 w-full rounded object-contain" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true; }} />}
      <a href={url} target="_blank" rel="noopener noreferrer" className="mt-2 block break-words font-medium text-primary underline">{preview?.title || value.text || value.url}</a>
      {preview?.description && <p className="mt-2 line-clamp-3 text-muted-foreground">{preview.description}</p>}
      {status === 'loading' && <p role="status">Carregando prévia…</p>}
      {status === 'error' && <p role="status">Prévia indisponível. Você ainda pode abrir o link.</p>}
      <div className="mt-2 flex gap-3">
        {onEdit && <button type="button" className="min-h-9 underline" onClick={() => { setOpen(false); onEdit(); }}>Editar link</button>}
        <button type="button" className="min-h-9 underline" onClick={() => { trigger.current?.focus(); setOpen(false); }}>Fechar</button>
      </div>
    </div>, document.body)}
  </span>;
}
