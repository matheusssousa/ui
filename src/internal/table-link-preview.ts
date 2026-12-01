import type { TableLinkPreview } from '../components/data-types.js';
import { safeLinkUrl } from './table-link-value.js';

const previewCache = new Map<string, TableLinkPreview | null>();
type MicrolinkAsset = { url?: unknown } | string | null;

function isMercadoLivre(url: URL): boolean {
  return /(^|\.)mercadolivre\.com\.br$/i.test(url.hostname);
}

function titleFromPath(url: URL): string | undefined {
  const productSegment = url.pathname.split('/').filter(Boolean).find(segment => !/^(p|MLB\d+)$/i.test(segment));
  if (!productSegment) return undefined;
  const title = decodeURIComponent(productSegment).replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
  return title ? title.charAt(0).toUpperCase() + title.slice(1) : undefined;
}

function assetUrl(value: MicrolinkAsset): string | undefined {
  const candidate = typeof value === 'string' ? value : value && typeof value.url === 'string' ? value.url : undefined;
  return safeLinkUrl(candidate);
}

/** Busca e normaliza metadados públicos usados na prévia de um link. */
export async function resolveTableLinkPreview(url: string, signal: AbortSignal): Promise<TableLinkPreview | null> {
  if (previewCache.has(url)) return previewCache.get(url) ?? null;
  const endpoint = new URL('https://api.microlink.io');
  endpoint.searchParams.set('url', url);
  endpoint.searchParams.set('filter', 'title,description,image,logo,publisher,url');
  endpoint.searchParams.set('prerender', 'true');
  const response = await fetch(endpoint, { signal, headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Não foi possível buscar a prévia (${response.status})`);
  const payload = await response.json() as { status?: unknown; data?: Record<string, unknown> };
  if (payload.status !== 'success' || !payload.data) throw new Error('A página não forneceu metadados');
  const data = payload.data;
  const sourceUrl = new URL(url);
  const resolvedUrl = safeLinkUrl(data.url);
  const blockedMercadoLivrePreview = isMercadoLivre(sourceUrl) && (
    typeof data.description === 'string' && /usamos cookies|central de privacidade/i.test(data.description)
    || typeof data.title === 'string' && /^mercado libre$/i.test(data.title)
    || Boolean(resolvedUrl && /\/gz\/account-verification/i.test(new URL(resolvedUrl).pathname))
  );
  const preview: TableLinkPreview = {
    title: blockedMercadoLivrePreview ? titleFromPath(sourceUrl) : typeof data.title === 'string' ? data.title : undefined,
    description: blockedMercadoLivrePreview ? undefined : typeof data.description === 'string' ? data.description : undefined,
    image: blockedMercadoLivrePreview ? undefined : assetUrl(data.image as MicrolinkAsset),
    icon: assetUrl(data.logo as MicrolinkAsset),
    siteName: blockedMercadoLivrePreview ? 'Mercado Livre' : typeof data.publisher === 'string' ? data.publisher : undefined,
  };
  previewCache.set(url, preview);
  return preview;
}
