const CACHE_PREFIX = 'testforuhs-offline';
const CACHE_VERSION = 'v1.5.9';
const CACHE_NAME = `${CACHE_PREFIX}-${CACHE_VERSION}`;

const APP_SHELL = [
    './',
    './index.html',
    './quiz.html',
    './result.html',
    './account.html',
    './about.html',
    './contact.html',
    './games.html',
    './privacy.html',
    './terms.html',
    './style.css',
    './new-dashboard.css',
    './design-foundation.css',
    './home.css',
    './guides.css',
    './result.css',
    './info-pages.css',
    './design-bootstrap.js',
    './shared.js',
    './storage.js',
    './home.js',
    './site-online-count.js',
    './quiz.js',
    './result.js',
    './account.js',
    './translations.js',
    './about.js',
    './contact.js',
    './manifest.webmanifest',
    './assets/logo.png',
    './assets/logo-64.webp',
    './assets/logo-192.png',
    './assets/logo-192.webp',
    './assets/logo-512.png',
    './assets/fonts/KhmerOSsys.ttf',
    './assets/khqr.png',
    './assets/lucide.js',
    './data/manifest.json',

    // Chess and Stockfish
    './chess.html',
    './game.html',
    './sudoku.html',
    './sudoku-game.html',
    './chess-shared.css',
    './chess-storage.js',
    './chess-constants.js',
    './chess-utils.js',
    './chess-engine.js',
    './stockfish-18-lite-single.js',
    './stockfish-18-lite-single.wasm'
];

const ROUTE_FILES = {
    '/': './index.html',
    '/index': './index.html',
    '/home': './index.html',
    '/account': './account.html',
    '/quiz': './quiz.html',
    '/result': './result.html',
    '/about': './about.html',
    '/contact': './contact.html',
    '/privacy': './privacy.html',
    '/terms': './terms.html',
    '/games': './games.html',
    '/chess': './chess.html',
    '/game': './game.html',
    '/sudoku': './sudoku.html',
    '/sudoku-game': './sudoku-game.html'
};

const DATA_PATH_PATTERNS = [
    /\/data\//i,
    /\.json$/i,
    /\.txt$/i
];

function isSameOriginRequest(request) {
    return new URL(request.url).origin === self.location.origin;
}

function isRouteRequest(url) {
    return Boolean(ROUTE_FILES[url.pathname]);
}

function isDataRequest(url) {
    return DATA_PATH_PATTERNS.some(pattern => pattern.test(url.pathname));
}

function isHtmlRequest(url) {
    return url.pathname.endsWith('.html') || isRouteRequest(url);
}

function isAppAsset(url) {
    return /\.(js|wasm|css|png|jpe?g|gif|webp|svg|ico|woff2?|ttf|map)$/i
        .test(url.pathname);
}

// Cache a fresh response without carrying a followed redirect URL list into
// manual-redirect navigations (Cloudflare Pages redirects .html to clean URLs).
async function cleanCacheResponse(response) {
    if (!response.redirected) return response;
    return new Response(await response.arrayBuffer(), {
        status: response.status,
        statusText: response.statusText,
        headers: response.headers
    });
}

async function cacheResponse(request, response) {
    if (!response || response.status !== 200 || response.type === 'opaque') {
        return;
    }

    try {
        const cache = await caches.open(CACHE_NAME).catch(() => null);
        await cache.put(request, await cleanCacheResponse(response.clone()));
    } catch (_) { /* Cache storage is optional. */ }
}

async function getFallbackResponse(url, cache) {
    if (!cache) return null;
    const routePath = url.pathname.replace(/\/+$/, '') || '/';
    const extensionless = routePath.endsWith('.html') ? routePath.slice(0, -5) : routePath;
    const fallbackFile = ROUTE_FILES[routePath] || ROUTE_FILES[extensionless];
    // Never serve an unrelated page (e.g. the homepage for a chess route).
    if (!fallbackFile) return null;
    try { return (await cache.match(new URL(fallbackFile, self.registration.scope).href)) || null; }
    catch (_) { return null; }
}

// Install and download all essential offline files
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(async cache => {
                const entries = await Promise.all(APP_SHELL.map(async path => {
                    const request = new Request(path);
                    const response = await fetch(request);
                    if (!response.ok) throw new Error('Offline shell fetch failed: ' + path);
                    return [request, await cleanCacheResponse(response)];
                }));
                await Promise.all(entries.map(([request, response]) => cache.put(request, response)));
            })
            .then(() => self.skipWaiting())
    );
});

// Remove outdated caches
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys
                    .filter(key =>
                        (
                            key.startsWith(CACHE_PREFIX) ||
                            key.startsWith('chess-stockfish18-offline-')
                        ) &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    if (event.request.method !== 'GET') return;
    if (!isSameOriginRequest(event.request)) return;

    const url = new URL(event.request.url);
    if (url.pathname === '/api/site-online-count') return;

    event.respondWith((async () => {
        const cache = await caches.open(CACHE_NAME).catch(() => null);

        // HTML pages: network first
        if (event.request.mode === 'navigate' || isHtmlRequest(url)) {
            let response;
            try {
                response = await fetch(event.request);
            } catch (error) {
                // Network failed; try the cached page.
            }

            // A manual navigation fetch exposes the Cloudflare redirect as an
            // opaqueredirect. Return it directly so the browser can follow it.
            if (response?.type === 'opaqueredirect' && event.request.redirect === 'manual') {
                return response;
            }

            if (response?.ok) {
                // A cache write failure must never turn a successful navigation into ERR_FAILED.
                try {
                    const cacheCopy = response.clone();
                    await cacheResponse(event.request, cacheCopy).catch(() => {});
                } catch (error) {
                    // Caching is optional; keep the live response usable.
                }
                return response;
            }

            const cached = await cache?.match(event.request).catch(() => null) || await getFallbackResponse(url, cache);
            return cached || response || Response.error();
        }

        // Data files: network first
        if (isDataRequest(url)) {
            try {
                const response = await fetch(event.request);

                if (response.ok) {
                    await cacheResponse(event.request, response);
                    return response;
                }
            } catch (error) {
                // Continue to offline cache
            }

            return (
                (await cache?.match(event.request).catch(() => null)) ||
                Response.error()
            );
        }

        // Stockfish, scripts, styles and other assets:
        // cache first
        if (
            isAppAsset(url) ||
            url.pathname.includes('/assets/')
        ) {
            const cached = await cache?.match(event.request).catch(() => null);
            if (cached) return cached;

            try {
                const response = await fetch(event.request);

                if (response.ok) {
                    await cacheResponse(event.request, response);
                }

                return response;
            } catch (error) {
                return Response.error();
            }
        }

        // Other same-origin requests
        try {
            const response = await fetch(event.request);

            if (response.ok) {
                await cacheResponse(event.request, response);
            }

            return response;
        } catch (error) {
            return (
                (await cache.match(event.request)) ||
                Response.error()
            );
        }
    })());
});