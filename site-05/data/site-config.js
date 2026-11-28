/**
 * Конфигурация Билета № 05 — Архив 2025 / 2024.
 */
window.SITE_CONFIG = {
  ticketNumber: "05 / 10",
  serial: "Серия DR-2026",
  brandTitle: "Архив воспоминаний",
  recipientTag: "Для Вани",

  intro: {
    title: "Капсула времени",
    subtitle:
      "Внутри этого билета — прошлые дни рождения. Переключай 2025 и 2024 годы, смотри фотки и пересматривай видео",
    startButton: "Открыть архив",
  },

  years: {
    "2025": {
      label: "2025",
      sublabel: "1 год назад",
      summary: "7 фото · ноябрь 2025",
      items: [
        { type: "image", src: "./1yearlater/IMG_20251123_162509.jpg", caption: "23.11.2025 · 16:25" },
        { type: "image", src: "./1yearlater/IMG_20251123_162553.jpg", caption: "23.11.2025 · 16:25" },
        { type: "image", src: "./1yearlater/IMG_20251123_162557.jpg", caption: "23.11.2025 · 16:25" },
        { type: "image", src: "./1yearlater/IMG_20251123_163334.jpg", caption: "23.11.2025 · 16:33" },
        { type: "image", src: "./1yearlater/IMG_20251123_164711.jpg", caption: "23.11.2025 · 16:47" },
        { type: "image", src: "./1yearlater/IMG_20251123_164712.jpg", caption: "23.11.2025 · 16:47" },
        { type: "image", src: "./1yearlater/IMG_20251123_164714.jpg", caption: "23.11.2025 · 16:47" },
      ],
    },
    "2024": {
      label: "2024",
      sublabel: "2 года назад",
      summary: "1 фото · 3 видео",
      items: [
        {
          type: "image",
          src: "./2yearlater/Screenshot_2025-11-21-14-02-03-704_com.radolyn.ayugram-edit.jpg",
          caption: "Скрин из чата",
        },
        { type: "video", src: "./2yearlater/VID_20241124_161326.mp4", caption: "24.11.2024 · 16:13" },
        { type: "video", src: "./2yearlater/VID_20241124_182955.mp4", caption: "24.11.2024 · 18:29" },
        { type: "video", src: "./2yearlater/VID_20251123_170041.mp4", caption: "Архив · 17:00" },
      ],
    },
  },

  finalClue: "Архив просмотрен. Двигайся дальше по комнате и ищи Билет № 06",
};
