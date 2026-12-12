const CACHE_VERSION = "in-motion-app-v2026-12-12-31";
const SHARE_CACHE = "in-motion-share-v1";

const APP_SHELL = [
  "./",
  "./index.html",
  "./publish.html",
  "./404.html",
  "./site.webmanifest",
  "./assets/css/styles.css",
  "./assets/css/publish.css",
  "./assets/js/main.js",
  "./assets/js/guide.js",
  "./assets/js/store.js",
  "./assets/js/guide-avatar-3d.js",
  "./assets/js/media-utils.js",
  "./assets/js/publish.js",
  "./assets/js/three-scene.js",
  "./assets/images/favicon.svg",
  "./assets/images/icon-180.png",
  "./assets/images/icon-192.png",
  "./assets/images/icon-512.png",
  "./media/guide/anime-guide.svg",
  "./media/guide/cartoon-guide.webp",
  "./media/voice/intro-1.mp3",
  "./media/voice/intro-2.mp3",
  "./media/voice/reopen.mp3",
  "./media/voice/section-top.mp3",
  "./media/voice/section-life.mp3",
  "./media/voice/section-community.mp3",
  "./media/voice/section-works.mp3",
  "./media/voice/section-about.mp3",
  "./media/voice/section-contact.mp3",
  "./media/voice/tour-1.mp3",
  "./media/voice/tour-2.mp3",
  "./media/voice/tour-3.mp3",
  "./media/voice/tour-4.mp3",
  "./media/voice/tour-5.mp3",
  "./vendor/three.module.min.js",
  "./vendor/supabase.js",
  "./vendor/GLTFLoader.js",
  "./vendor/utils/BufferGeometryUtils.js",
  "./content/site.json",
  "./content/guide.json",
  "./content/guide-voice.json",
  "./content/life.json",
  "./content/places.json",
  "./content/works.json",
  "./content/messages.json",
  "./config/supabase.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_VERSION && key !== SHARE_CACHE)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

async function handleShareTarget(request) {
  const formData = await request.formData();
  const files = formData.getAll("media").filter((value) => value instanceof File);
  const title = String(formData.get("title") || "");
  const text = String(formData.get("text") || "");
  const shareId = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const cache = await caches.open(SHARE_CACHE);
  const fileUrls = [];

  for (const [index, file] of files.entries()) {
    const fileUrl = new URL(`./__share-${shareId}-${index}`, self.registration.scope).href;
    const response = new Response(file, {
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "X-File-Name": encodeURIComponent(file.name || `shared-${index + 1}.jpg`),
      },
    });
    await cache.put(fileUrl, response);
    fileUrls.push(fileUrl);
  }

  const metaUrl = new URL("./__share-meta", self.registration.scope).href;
  await cache.put(
    metaUrl,
    new Response(JSON.stringify({ files: fileUrls, title, text, createdAt: Date.now() }), {
      headers: { "Content-Type": "application/json" },
    }),
  );

  return Response.redirect(
    new URL("./publish.html?shared=1", self.registration.scope).href,
    303,
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);

  if (
    request.method === "POST" &&
    url.origin === self.location.origin &&
    url.pathname.endsWith("/publish.html")
  ) {
    event.respondWith(
      handleShareTarget(request).catch((error) => {
        console.error("系统分享处理失败", error);
        return Response.redirect(
          new URL("./publish.html?shared_error=1", self.registration.scope).href,
          303,
        );
      }),
    );
    return;
  }

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_VERSION);
        const cached =
          (await cache.match(request)) ||
          (await cache.match("./index.html")) ||
          (await cache.match("./"));
        const network = fetch(request)
          .then((response) => {
            if (response.ok) cache.put(request, response.clone());
            return response;
          })
          .catch(() => null);
        return cached || (await network) || Response.error();
      })(),
    );
    return;
  }

  const isDynamic =
    url.pathname.includes("/content/") || url.pathname.includes("/config/");
  if (isDynamic) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
          return response;
        })
        .catch(() => caches.match(request)),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (!response.ok) return response;
        const copy = response.clone();
        caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy));
        return response;
      });
    }),
  );
});
