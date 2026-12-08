import { ResolverError } from '../errors.js';

const VIDEO_ID = /^vod_[a-zA-Z0-9]+$/;

/** Adapter for the observed OVHcloud Video Center EU URL convention. */
export const ovhEuProvider = {
  id: 'ovh-videocenter-eu',
  hosts: ['embed.eu.videocenter.ovh.net'],
  directHosts: ['vod.eu.videocenter.ovh.net'],

  matchEmbed(url) {
    const match = url.pathname.match(/^\/vod\/(vod_[a-zA-Z0-9]+)\/?$/);
    return match?.[1] ?? null;
  },

  matchDirect(url) {
    const match = url.pathname.match(/^\/vod\/(vod_[a-zA-Z0-9]+)\/hls\/main\.m3u8$/);
    return match?.[1] ?? null;
  },

  toStream(videoId) {
    if (!VIDEO_ID.test(videoId)) {
      throw new ResolverError('Invalid OVH Video Center video ID.', 'INVALID_VIDEO_ID');
    }

    return {
      url: `https://vod.eu.videocenter.ovh.net/vod/${videoId}/hls/main.m3u8`,
      mimeType: 'application/vnd.apple.mpegurl',
      format: 'hls'
    };
  }
};
