import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveVideoUrl, ResolverError, VideoResolver } from '../src/index.js';

const id = 'vod_1ChpMtCcjbCLaQqQX2AQb4';
const embed = `https://embed.eu.videocenter.ovh.net/vod/${id}`;
const hls = `https://vod.eu.videocenter.ovh.net/vod/${id}/hls/main.m3u8`;

test('resolves OVH EU embed URL to HLS', () => {
  const result = resolveVideoUrl(embed);
  assert.equal(result.videoId, id);
  assert.equal(result.url, hls);
  assert.equal(result.format, 'hls');
});

test('accepts an existing direct HLS URL', () => {
  assert.equal(resolveVideoUrl(hls).url, hls);
});

test('rejects HTTP', () => {
  assert.throws(() => resolveVideoUrl(embed.replace('https:', 'http:')), { code: 'HTTPS_REQUIRED' });
});

test('rejects unknown hosts', () => {
  assert.throws(() => resolveVideoUrl('https://example.com/vod/abc'), { code: 'UNSUPPORTED_PROVIDER' });
});

test('rejects malformed paths on a recognized host', () => {
  assert.throws(() => resolveVideoUrl('https://embed.eu.videocenter.ovh.net/not-a-vod'), { code: 'UNSUPPORTED_FORMAT' });
});

test('supports custom provider adapters', () => {
  const custom = {
    id: 'example', hosts: ['video.example.com'], directHosts: [],
    matchEmbed: (url) => url.pathname.split('/').pop() === 'asset-123' ? 'asset-123' : null,
    toStream: (videoId) => ({ url: `https://cdn.example.com/${videoId}.m3u8`, mimeType: 'application/vnd.apple.mpegurl', format: 'hls' })
  };
  const resolver = new VideoResolver({ providers: [custom] });
  assert.equal(resolver.resolve('https://video.example.com/embed/asset-123').url, 'https://cdn.example.com/asset-123.m3u8');
});
