# ovh-video-player

A browser-side JavaScript library that resolves OVHcloud Video Center EU embed URLs and renders the resulting HLS stream using the Video.js CDN Web Components specified for this project.

> **Compatibility note:** The direct HLS URL pattern and `@videojs/cdn@10.8.0` custom elements are based on the integration details being tested here. They are not represented as an officially documented OVHcloud API. Verify the stream, CORS policy, and custom-element behavior with your own OVH videos before production use.

## Quick start

```html
<div id="my-video"></div>
<script type="module">
  import OVHPlayer from './src/player.js';
  const player = await OVHPlayer.create('#my-video', {
    url: 'https://embed.eu.videocenter.ovh.net/vod/vod_1ChpMtCcjbCLaQqQX2AQb4',
    autoplay: false, muted: false, playsinline: true,
    loop: false, controls: true, responsive: true,
    aspectRatio: '16 / 9'
  });
</script>
```

The library dynamically loads these modules once per page:

- `https://cdn.jsdelivr.net/npm/@videojs/cdn@10.8.0/ui/container.js`
- `https://cdn.jsdelivr.net/npm/@videojs/cdn@10.8.0/media/hls-video.js`

It then creates `<media-container><hls-video src="..."></hls-video></media-container>`.

## API

`OVHPlayer.create(target, options)` returns a Promise resolving to a controller with:

- `element`, `container`, `videoId`, `provider`, `source`
- `getStreamUrl()`, `play()`, `pause()`, `destroy()`

Options: `url` (required), `autoplay` (false), `muted` (false), `playsinline` (true), `loop` (false), `controls` (true), `responsive` (true), `aspectRatio` (`16 / 9`), `poster`, `preload`, `className`, and `append` (false).

## Resolver-only use

```js
import { resolveVideoUrl } from './src/index.js';
const result = resolveVideoUrl(ovhEmbedUrl);
console.log(result.url);
```

## Supported URL patterns

- `https://embed.eu.videocenter.ovh.net/vod/{videoId}`
- `https://vod.eu.videocenter.ovh.net/vod/{videoId}/hls/main.m3u8`

## Local test and demo

Requires Node.js 18+:

```bash
npm test
```

Serve this folder over HTTP and open `examples/player.html`. ES modules generally cannot be loaded from `file://`.

## Playback caveats

- The HLS manifest and media segments must allow cross-origin requests (CORS) from your website.
- The video must be accessible under the OVH access policy for that asset.
- Browsers commonly block autoplay unless muted.
- `controls` is passed as an attribute to the supplied `hls-video` custom element; its actual behavior depends on that component.
- CDN module loading requires access to jsDelivr.
