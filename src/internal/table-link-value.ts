import type { TableLinkValue } from '../components/data-types.js';

export function safeLinkUrl(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value.trim())) return undefined;
  try {
    const url = new URL(value.trim());
    return url.username || url.password ? undefined : url.href;
  } catch { return undefined; }
}

export function linkValue(value: unknown): TableLinkValue {
  if (typeof value === 'object' && value !== null && 'url' in value) {
    const link = value as TableLinkValue;
    return { url: typeof link.url === 'string' ? link.url : '', text: typeof link.text === 'string' ? link.text : undefined };
  }
  return { url: typeof value === 'string' ? value : '' };
}

export function parseTableLink(value: unknown): TableLinkValue | undefined {
  const link = linkValue(value);
  if (!link.url.trim() && !link.text?.trim()) return undefined;
  if (!safeLinkUrl(link.url)) throw new Error('Informe uma URL HTTP ou HTTPS válida');
  return link;
}
