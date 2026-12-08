import { resolveVideoUrl } from './resolver.js';

const VIDEOJS_MODULES = [
  'https://cdn.jsdelivr.net/npm/@videojs/cdn@10.8.0/ui/container.js',
  'https://cdn.jsdelivr.net/npm/@videojs/cdn@10.8.0/media/hls-video.js'
];


let modulesPromise;

/** Load the Video.js CDN Web Components once per page. */
export function loadVideoComponents() {
  if (!modulesPromise) {
    modulesPromise = Promise.all(VIDEOJS_MODULES.map((url) => import(url)))
      .then(() => {
        if (!customElements.get('media-container') || !customElements.get('hls-video')) {
          throw new Error('CDN modules loaded, but media-container or hls-video was not registered.');
        }
      })
      .catch((error) => {
        modulesPromise = undefined; // allow retry after a transient CDN/network failure
        throw new Error(`Unable to load Video.js components: ${error.message}`, { cause: error });
      });
  }
  return modulesPromise;
}

const BOOLEAN_ATTRIBUTES = ['autoplay', 'muted', 'playsinline', 'loop', 'controls'];

function setBooleanAttribute(element, name, enabled) {
  if (enabled) element.setAttribute(name, '');
  else element.removeAttribute(name);
}

function injectStyles() {
  if (document.getElementById('ovh-player-styles')) return;
  const style = document.createElement('style');
  style.id = 'ovh-player-styles';
  style.textContent = `
    .ovh-player { display:block; width:100%; aspect-ratio:16 / 9; overflow:hidden; background:#000; }
    .ovh-player hls-video { display:block; width:100%; height:100%; }
  `;
  document.head.appendChild(style);
}

/** Create a player inside a selector or an existing DOM element. */
export async function createPlayer(target, options = {}) {
  if (typeof document === 'undefined') throw new Error('OVHPlayer requires a browser DOM.');
  if (!options.url) throw new Error('A video URL is required.');

  const container = typeof target === 'string' ? document.querySelector(target) : target;
  if (!container || typeof container.replaceChildren !== 'function') {
    throw new Error('Player container not found. Pass a valid selector or DOM element.');
  }

  // Resolve first so malformed/unsupported URLs fail before loading external modules.
  const source = resolveVideoUrl(options.url);
  await loadVideoComponents();

  const wrapper = document.createElement('media-container');
  wrapper.className = `ovh-player ${options.className ?? ''}`.trim();
  wrapper.style.aspectRatio = options.aspectRatio ?? '16 / 9';

  const video = document.createElement('hls-video');
  video.setAttribute('src', source.url);

  const settings = {
    autoplay: options.autoplay ?? false,
    muted: options.muted ?? false,
    playsinline: options.playsinline ?? true,
    loop: options.loop ?? false,
    controls: options.controls ?? true
  };
  for (const attribute of BOOLEAN_ATTRIBUTES) {
    setBooleanAttribute(video, attribute, settings[attribute]);
  }

  if (options.poster) video.setAttribute('poster', options.poster);
  if (options.preload) video.setAttribute('preload', options.preload);

  wrapper.appendChild(video);
  if (options.responsive !== false) injectStyles();

  if (options.append === true) container.appendChild(wrapper);
  else container.replaceChildren(wrapper);

  let destroyed = false;
  return {
    element: video,
    container: wrapper,
    videoId: source.videoId,
    provider: source.provider,
    source,
    getStreamUrl: () => source.url,
    play: () => video.play(),
    pause: () => video.pause(),
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      video.pause?.();
      wrapper.remove();
    }
  };
}

export default class OVHPlayer {
  static create(target, options) { return createPlayer(target, options); }
  static resolve(url, options) { return resolveVideoUrl(url, options); }
  static load() { return loadVideoComponents(); }
}
