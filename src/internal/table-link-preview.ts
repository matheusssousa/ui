import type { TableLinkPreview } from '../components/data-types.js';
import { safeLinkUrl } from './table-link-value.js';

const previewCache = new Map<string, TableLinkPreview | null>();
type MicrolinkAsset = { url?: unknown } | string | null;

function assetUrl(value: MicrolinkAsset): string | undefined {
  const candidate = typeof value === 'string' ? value : value && typeof value.url === 'string' ? value.url : undefined;
  return safeLinkUrl(candidate);
}

/** Busca e normaliza metadados públicos usados na prévia de um link. */
export async function resolveTableLinkPreview(url: string, signal: AbortSignal): Promise<TableLinkPreview | null> {
  if (previewCache.has(url)) return previewCache.get(url) ?? null;
  const endpoint = new URL('https://api.microlink.io');
  endpoint.searchParams.set('url', url);
  endpoint.searchParams.set('filter', 'title,description,image,logo,publisher');
  endpoint.searchParams.set('prerender', 'auto');
  const response = await fetch(endpoint, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Não foi possível buscar a prévia (${response.status})`);
  const payload = await response.json() as { status?: unknown; data?: Record<string, unknown> };
  if (payload.status !== 'success' || !payload.data) throw new Error('A página não forneceu metadados');
  const data = payload.data;
  const preview: TableLinkPreview = {
    title: typeof data.title === 'string' ? data.title : undefined,
    description: typeof data.description === 'string' ? data.description : undefined,
    image: assetUrl(data.image as MicrolinkAsset),
    icon: assetUrl(data.logo as MicrolinkAsset),
    siteName: typeof data.publisher === 'string' ? data.publisher : undefined,
  };
  previewCache.set(url, preview);
  return preview;
}
