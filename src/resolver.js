import { ResolverError } from './errors.js';
import { ovhEuProvider } from './providers/ovh-eu.js';

const DEFAULT_PROVIDERS = [ovhEuProvider];

function parseInput(input) {
  if (typeof input !== 'string' || !input.trim()) {
    throw new ResolverError('A video URL is required.', 'URL_REQUIRED');
  }

  let url;
  try {
    url = new URL(input.trim());
  } catch {
    throw new ResolverError('The supplied video URL is invalid.', 'INVALID_URL');
  }

  if (url.protocol !== 'https:') {
    throw new ResolverError('Only HTTPS video URLs are supported.', 'HTTPS_REQUIRED');
  }
  if (url.username || url.password || url.port) {
    throw new ResolverError('Credentials and custom ports are not supported.', 'UNSAFE_URL');
  }
  return url;
}

/** Resolve supported provider URLs. Custom adapters can be supplied in options.providers. */
export function resolveVideoUrl(input, options = {}) {
  const url = parseInput(input);
  const providers = [...DEFAULT_PROVIDERS, ...(options.providers ?? [])];

  for (const provider of providers) {
    if (provider.hosts?.includes(url.hostname)) {
      const videoId = provider.matchEmbed?.(url);
      if (!videoId) {
        throw new ResolverError('Unsupported embed URL format for this provider.', 'UNSUPPORTED_FORMAT');
      }
      const stream = provider.toStream(videoId);
      return {
        provider: provider.id,
        videoId,
        sourceUrl: url.href,
        url: stream.url,
        mimeType: stream.mimeType,
        format: stream.format
      };
    }

    if (provider.directHosts?.includes(url.hostname)) {
      const videoId = provider.matchDirect?.(url);
      if (!videoId) {
        throw new ResolverError('Unsupported direct stream URL format.', 'UNSUPPORTED_FORMAT');
      }
      return {
        provider: provider.id,
        videoId,
        sourceUrl: url.href,
        url: url.href,
        mimeType: 'application/vnd.apple.mpegurl',
        format: 'hls'
      };
    }
  }

  throw new ResolverError(`Unsupported video host: ${url.hostname}`, 'UNSUPPORTED_PROVIDER');
}

export class VideoResolver {
  constructor(options = {}) {
    this.providers = options.providers ?? [];
  }

  resolve(input) {
    return resolveVideoUrl(input, { providers: this.providers });
  }

  static resolve(input, options) {
    return resolveVideoUrl(input, options);
  }
}
