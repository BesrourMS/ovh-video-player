# ovh-video-player
 
Play OVHcloud Video Center videos in the browser. Give it an OVH embed URL; it finds the HLS stream and shows it in a [Video.js](https://videojs.org) player.
 
> **Heads-up:** the OVH stream URL pattern is based on observed behaviour, not on an official OVHcloud API. Test with your own videos before going to production.
 
## Quick start
 
```html
<div id="my-video"></div>
 
<script type="module">
  import OVHPlayer from './src/player.js';
 
  const player = await OVHPlayer.create('#my-video', {
    url: 'https://embed.eu.videocenter.ovh.net/vod/vod_1ChpMtCcjbCLaQqQX2AQb4'
  });
</script>
```
 
That's all you need. The player loads Video.js from the jsDelivr CDN on first use, so there is nothing to install or build.
 
## Options
 
Only `url` is required.
 
| Option | Default | Description |
| --- | --- | --- |
| `url` | – | OVH embed URL or direct HLS URL (see [Supported URLs](#supported-urls)). |
| `lang` | `'en'` | Language of the player controls, e.g. `'es'`, `'fr'`, `'ar'`, `'pt-BR'`. See [Language](#language). |
| `autoplay` | `false` | Start playing automatically. Browsers usually require `muted: true`. |
| `muted` | `false` | Start muted. |
| `loop` | `false` | Restart when finished. |
| `playsinline` | `true` | Play inline on iOS instead of fullscreen. |
| `poster` | – | Image URL shown before playback. |
| `preload` | – | `'none'`, `'metadata'` or `'auto'`. |
| `aspectRatio` | `'16 / 9'` | Player shape. |
| `className` | – | Extra CSS class on the player. |
| `responsive` | `true` | Inject the small stylesheet that makes the player fill its container. |
| `append` | `false` | Add the player to the target instead of replacing its content. |
| `skin` | `'neutral'` | `'neutral'` for the Video.js skin, `'none'` for the browser's native controls. |
| `controls` | `true` | Native controls. Only used with `skin: 'none'`. |
 
## Controller
 
`OVHPlayer.create()` returns a promise for a controller:
 
```js
player.play();
player.pause();
player.getStreamUrl();  // the resolved .m3u8 URL
player.destroy();       // remove the player from the page
 
player.element;         // the <hls-video> element (add event listeners here)
player.container;       // the outer element inserted into your page
player.videoId;         // e.g. 'vod_1ChpMtCcjbCLaQqQX2AQb4'
```
 
Handle playback errors on the media element:
 
```js
player.element.addEventListener('error', () => console.error('Playback failed'));
```
 
## Language
 
English is built in. Any other language is fetched from the CDN once, only when you ask for it:
 
```js
OVHPlayer.create('#my-video', { url, lang: 'es' });
```
 
Region tags are case-insensitive and fall back to the base language (`pt-br` uses `pt` if there is no regional pack). An unknown tag shows English; a malformed one throws.
 
## Supported URLs
 
- `https://embed.eu.videocenter.ovh.net/vod/{videoId}`
- `https://vod.eu.videocenter.ovh.net/vod/{videoId}/hls/main.m3u8`
 
`videoId` looks like `vod_` followed by letters and digits. Only HTTPS is accepted.
 
## Resolver only
 
If you just want the stream URL, without the player:
 
```js
import { resolveVideoUrl } from './src/index.js';
 
const { url } = resolveVideoUrl('https://embed.eu.videocenter.ovh.net/vod/vod_1ChpMtCcjbCLaQqQX2AQb4');
// https://vod.eu.videocenter.ovh.net/vod/vod_1ChpMtCcjbCLaQqQX2AQb4/hls/main.m3u8
```
 
Invalid input throws a `ResolverError` with a `code` such as `INVALID_URL`, `HTTPS_REQUIRED`, `UNSUPPORTED_PROVIDER` or `UNSUPPORTED_FORMAT`. You can add your own providers with `resolveVideoUrl(url, { providers: [...] })`.
 
## Things to know
 
- **CORS:** the OVH manifest and media segments must allow requests from your site's origin.
- **Access:** the video must be publicly playable under its OVH access policy.
- **CDN:** the player needs access to `cdn.jsdelivr.net`. The Video.js version is pinned to `@videojs/cdn@10.8.0`.
- **Browser only:** `OVHPlayer.create()` needs a DOM. The resolver also runs in Node.js.
 
## Try the demo and run the tests
 
```bash
npm test                       # Node.js 18+
python3 -m http.server 8000    # then open http://localhost:8000/examples/player.html
```
 
Serve the folder over HTTP; ES modules don't load from `file://`.
 
