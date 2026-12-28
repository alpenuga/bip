const CACHE_NAME = 'bip-robot-v2'; // Поменяли на v2!

const ASSETS = [
  './',
  './index.html',
  './style.css',
  './app.js',
  './manifest.json',
  './icon.svg'
];

// 1. Скачиваем новые файлы
self.addEventListener('install', (e) => {
  self.skipWaiting(); // Принудительно активируем сразу
  e.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

// 2. Удаляем старый кэш (v1), чтобы телефон не показывал старый дизайн
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            return caches.delete(key);
          }
        })
      );
    })
  );
});

// 3. Отдаем файлы
self.addEventListener('fetch', (e) => {
  e.respondWith(
    caches.match(e.request).then((res) => res || fetch(e.request))
  );
});