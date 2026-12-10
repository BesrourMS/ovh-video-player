import { resolveVideoUrl } from './resolver.js';

const CDN_BASE = 'https://cdn.jsdelivr.net/npm/@videojs/cdn@10.8.0';

// video-neutral.js registers <video-player> and <video-neutral-skin> (and pulls in
// ui/container.js, so <media-container> is registered too). English is built in; other
// languages come from `locales/<tag>.js`, loaded on demand (see loadLocale). Translations are
// provided by a <media-i18n lang="..."> element that must wrap the player (a `lang` attribute
// on <video-player> alone is not enough); see createPlayer.
const VIDEOJS_MODULES = [
  `${CDN_BASE}/video-neutral.js`,
  `${CDN_BASE}/media/hls-video.js`
];

export const DEFAULT_LANG = 'en';
const LANG_TAG = /^[A-Za-z]{2,3}(?:-[A-Za-z0-9]{2,4})?$/;

const REQUIRED_ELEMENTS = ['media-i18n', 'video-player', 'video-neutral-skin', 'media-container', 'hls-video'];

let modulesPromise;

/** Validate and normalise a BCP 47 tag the way the CDN names its files: `pt-br` -> `pt-BR`. */
function normalizeLang(lang) {
  if (typeof lang !== 'string' || !LANG_TAG.test(lang.trim())) {
    throw new Error(`Invalid lang "${lang}". Use a language tag such as "en", "es" or "pt-BR".`);
  }
  const [language, ...rest] = lang.trim().split('-');
  return [language.toLowerCase(), ...rest.map((part) => (part.length === 2 ? part.toUpperCase() : part))].join('-');
}

const localePromises = new Map();

/** Register the CDN translation pack for `lang` once per page. English is built in. */
function loadLocale(lang) {
  const tag = normalizeLang(lang);
  const language = tag.split('-')[0];
  if (language === 'en') return Promise.resolve();
  if (!localePromises.has(tag)) {
    const candidates = tag === language ? [tag] : [tag, language]; // pt-BR, then pt
    const attempt = async () => {
      for (const name of candidates) {
        try {
          await import(`${CDN_BASE}/locales/${name}.js`);
          return;
        } catch { /* try the next candidate */ }
      }
      // Not fatal: the player still works, and the CDN components will try their own lazy
      // loading for built-in languages. Unknown tags simply fall back to English.
      localePromises.delete(tag); // do not cache the miss, so a later call can retry
    };
    localePromises.set(tag, attempt());
  }
  return localePromises.get(tag);
}

/** Load the Video.js CDN Web Components once per page, plus the locale pack for `lang` (default: en). */
export function loadVideoComponents(lang = DEFAULT_LANG) {
  const locale = loadLocale(lang);
  if (!modulesPromise) {
    modulesPromise = Promise.all(VIDEOJS_MODULES.map((url) => import(url)))
      .then(() => {
        const missing = REQUIRED_ELEMENTS.filter((name) => !customElements.get(name));
        if (missing.length) {
          throw new Error(`CDN modules loaded, but these elements were not registered: ${missing.join(', ')}.`);
        }
      })
      .catch((error) => {
        modulesPromise = undefined; // allow retry after a transient CDN/network failure
        throw new Error(`Unable to load Video.js components: ${error.message}`, { cause: error });
      });
  }
  return Promise.all([modulesPromise, locale]).then(() => undefined);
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
    .ovh-player { width:100%; aspect-ratio:16 / 9; overflow:hidden; background:#000; }
    media-container.ovh-player { display:block; }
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
  const lang = normalizeLang(options.lang ?? DEFAULT_LANG);
  await loadVideoComponents(lang);

  // 'neutral' (default) wraps the stream in the Video.js neutral skin; 'none' renders the bare
  // <media-container> with the browser's native controls (the pre-0.3 behaviour).
  const skinName = options.skin ?? 'neutral';
  if (skinName !== 'neutral' && skinName !== 'none') {
    throw new Error(`Unknown skin "${skinName}". Use "neutral" or "none".`);
  }
  const useSkin = skinName === 'neutral';
  const aspectRatio = options.aspectRatio ?? '16 / 9';
  const className = `ovh-player ${options.className ?? ''}`.trim();

  const video = document.createElement('hls-video');
  video.setAttribute('src', source.url);

  const settings = {
    autoplay: options.autoplay ?? false,
    muted: options.muted ?? false,
    playsinline: options.playsinline ?? true,
    loop: options.loop ?? false,
    // The skin brings its own controls; the native attribute is only for skin: 'none'.
    controls: useSkin ? false : (options.controls ?? true)
  };
  for (const attribute of BOOLEAN_ATTRIBUTES) {
    setBooleanAttribute(video, attribute, settings[attribute]);
  }

  if (options.preload) video.setAttribute('preload', options.preload);

  // <media-i18n> supplies the translations (labels, tooltips, error messages) to everything inside it.
  const wrapper = document.createElement('media-i18n');
  wrapper.setAttribute('lang', lang);

  if (useSkin) {
    const player = document.createElement('video-player');
    const skin = document.createElement('video-neutral-skin');
    skin.className = className;
    skin.style.aspectRatio = aspectRatio;
    if (options.poster) {
      const poster = document.createElement('img');
      poster.setAttribute('slot', 'poster');
      poster.setAttribute('src', options.poster);
      poster.setAttribute('alt', '');
      skin.appendChild(poster);
    }
    skin.appendChild(video);
    player.appendChild(skin);
    wrapper.appendChild(player);
  } else {
    const mediaContainer = document.createElement('media-container');
    mediaContainer.className = className;
    mediaContainer.style.aspectRatio = aspectRatio;
    if (options.poster) video.setAttribute('poster', options.poster);
    mediaContainer.appendChild(video);
    wrapper.appendChild(mediaContainer);
  }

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
  static load(lang) { return loadVideoComponents(lang); }
}
