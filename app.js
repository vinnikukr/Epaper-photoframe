(() => {
  "use strict";

  const CONFIG = window.EPAPER_CONFIG || {};
  const APP_KEY = String(CONFIG.DROPBOX_APP_KEY || "").trim();
  const REDIRECT_URI = String(CONFIG.DROPBOX_REDIRECT_URI || "").trim() || `${window.location.origin}${window.location.pathname}`;
  const SCOPES = [
    "account_info.read",
    "files.metadata.read",
    "files.content.read",
    "files.content.write",
    "sharing.read",
    "sharing.write"
  ];
  const API = "https://api.dropboxapi.com/2";
  const CONTENT_API = "https://content.dropboxapi.com/2";
  const SESSION_TOKEN_KEY = "epaper_dropbox_access_token";
  const SESSION_EXPIRY_KEY = "epaper_dropbox_token_expiry";
  const PKCE_VERIFIER_KEY = "epaper_dropbox_pkce_verifier";
  const OAUTH_STATE_KEY = "epaper_dropbox_oauth_state";
  const HISTORY_PATH = String(CONFIG.HISTORY_PATH || "/history.json");
  const CONFIG_PATH = String(CONFIG.CONFIG_PATH || "/config.json");
  const HISTORY_VERSION = 1;
  const DEFAULT_PROFILES = CONFIG.DISPLAY_PROFILES || {
    "bwr-880x528": { name: "BWR · 880 × 528", width: 880, height: 528, palette: "BWR" },
    "bwry-800x480": { name: "BWRY · 800 × 480", width: 800, height: 480, palette: "BWRY" }
  };
  const PALETTES = CONFIG.PALETTES || {
    BWR: [{ name: "Чорний", hex: "#000000" }, { name: "Білий", hex: "#FFFFFF" }, { name: "Червоний", hex: "#FF0000" }],
    BWRY: [{ name: "Чорний", hex: "#000000" }, { name: "Білий", hex: "#FFFFFF" }, { name: "Червоний", hex: "#FF0000" }, { name: "Жовтий", hex: "#FFFF00" }]
  };

  const $ = (id) => document.getElementById(id);
  const els = {
    loginView: $("loginView"), appView: $("appView"), loginButton: $("loginButton"), logoutButton: $("logoutButton"),
    accountBadge: $("accountBadge"), accountEmail: $("accountEmail"), configWarning: $("configWarning"), loginMessage: $("loginMessage"),
    accountMenuButton: $("accountMenuButton"), accountMenu: $("accountMenu"), accountMenuDivider: $("accountMenuDivider"), profileSettingsButton: $("profileSettingsButton"), profileBackButton: $("profileBackButton"), profileSettingsArea: $("profileSettingsArea"), profileSetupIntro: $("profileSetupIntro"),
    appLoadingPanel: $("appLoadingPanel"), appLoadingTitle: $("appLoadingTitle"), appLoadingDescription: $("appLoadingDescription"), retryBootstrapButton: $("retryBootstrapButton"),
    workspaceGrid: document.querySelector(".workspace-grid"), workspaceNavigation: $("workspaceNavigation"),
    editorWorkspacePanel: $("editorWorkspacePanel"), libraryWorkspacePanel: $("libraryWorkspacePanel"), appFooter: document.querySelector(".app-footer"),
    rotatePhotoLeftButton: $("rotatePhotoLeftButton"), rotatePhotoRightButton: $("rotatePhotoRightButton"),
    photoInput: $("photoInput"), dropZone: $("dropZone"), editor: $("editor"), editorTitle: $("editorTitle"),
    cropCanvas: $("cropCanvas"), zoomSlider: $("zoomSlider"), zoomValue: $("zoomValue"), resetZoomButton: $("resetZoomButton"), thresholdSlider: $("thresholdSlider"), thresholdValue: $("thresholdValue"), resetThresholdButton: $("resetThresholdButton"), shadowSlider: $("shadowSlider"), shadowValue: $("shadowValue"), resetShadowButton: $("resetShadowButton"), targetDimensions: $("targetDimensions"), targetPaletteNote: $("targetPaletteNote"),
    displayProfile: $("displayProfile"), customProfileFields: $("customProfileFields"), customWidth: $("customWidth"), customHeight: $("customHeight"), customPalette: $("customPalette"), profileSummary: $("profileSummary"), saveDisplayProfile: $("saveDisplayProfile"), paletteRow: $("paletteRow"),
    configJsonUrl: $("configJsonUrl"), copyConfigUrl: $("copyConfigUrl"),
    processedPanel: $("processedPanel"), resultCanvas: $("resultCanvas"), processButton: $("processButton"),
    saveButton: $("saveButton"), cancelPhotoButton: $("cancelPhotoButton"), editAgainButton: $("editAgainButton"),
    startOverButton: $("startOverButton"), photoGrid: $("photoGrid"),
    libraryLoading: $("libraryLoading"), libraryEmpty: $("libraryEmpty"), landscapeCount: $("landscapeCount"),
    portraitCount: $("portraitCount"), landscapeListUrl: $("landscapeListUrl"), portraitListUrl: $("portraitListUrl"),
    statusMessage: $("statusMessage"),
    photoPreviewDialog: $("photoPreviewDialog"), photoPreviewImage: $("photoPreviewImage"),
    photoPreviewName: $("photoPreviewName"), photoPreviewDate: $("photoPreviewDate"),
    photoPreviewError: $("photoPreviewError"), closePhotoPreviewButton: $("closePhotoPreviewButton"),
    photoPreviewStage: document.querySelector(".photo-preview-stage"),
    previousPhotoButton: $("previousPhotoButton"), nextPhotoButton: $("nextPhotoButton"),
    deleteConfirmDialog: $("deleteConfirmDialog"), deleteConfirmFilename: $("deleteConfirmFilename"),
    cancelDeleteButton: $("cancelDeleteButton"), confirmDeleteButton: $("confirmDeleteButton"),
    pwaUpdateBanner: $("pwaUpdateBanner"), applyPwaUpdateButton: $("applyPwaUpdateButton"),
    dismissPwaUpdateButton: $("dismissPwaUpdateButton")
  };

  const LANGUAGE_STORAGE_KEY = "epaper_manager_language";
  let uiLanguage = "uk";
  try {
    uiLanguage = localStorage.getItem(LANGUAGE_STORAGE_KEY) === "en" ? "en" : "uk";
  } catch { /* Language preference is optional when storage is unavailable. */ }

  const EN_TEXT = {
    "Керування фотографіями для E-Paper фоторамки через Dropbox": "Manage photos for your E-Paper frame through Dropbox",
    "E-Paper Manager — головна": "E-Paper Manager — home",
    "ПРОФІЛЬ ДИСПЛЕЯ": "DISPLAY PROFILE",
    "ПОСИЛАННЯ ДЛЯ ESPHOME": "ESPHOME LINKS",
    "Орієнтація рамки": "Frame orientation",
    "Попередній перегляд кадрування": "Crop preview",
    "Скинути поріг до значення за замовчуванням": "Reset threshold to default",
    "Скинути тіні до значення за замовчуванням": "Reset shadows to default",
    "Папки фотографій": "Photo folders",
    "Закрити перегляд": "Close preview",
    "Закрити повідомлення": "Dismiss notification",
    "Мова інтерфейсу": "Interface language",
    "Dropbox не підключено": "Dropbox not connected",
    "Профіль дисплея": "Display profile",
    "Меню облікового запису": "Account menu",
    "Вийти": "Sign out",
    "Твоя фоторамка.": "Your photo frame.",
    "Твій Dropbox.": "Your Dropbox.",
    "Завантажуй фотографії, готуй їх для E-Paper дисплея та керуй списками зображень. Файли зберігаються у твоєму Dropbox.": "Upload photos, prepare them for your E-Paper display, and manage image lists. Your files are stored in your Dropbox.",
    "Увійти через Dropbox": "Sign in with Dropbox",
    "Спочатку вкажи Dropbox App Key у файлі": "Set your Dropbox App Key in",
    "Підключаємо Dropbox…": "Connecting to Dropbox…",
    "Перевіряємо акаунт, профіль дисплея та бібліотеку.": "Checking your account, display profile, and library.",
    "Спробувати ще раз": "Try again",
    "Керування фотографіями": "Photo management",
    "Обробляй зображення та надсилай їх безпосередньо у свою папку Dropbox.": "Prepare images and send them directly to your Dropbox folder.",
    "Початкове налаштування фоторамки": "Initial frame setup",
    "Обери дисплей один раз. Профіль і посилання для ESPHome збережуться у твоєму Dropbox.": "Choose your display once. The profile and ESPHome link will be saved in your Dropbox.",
    "Дисплей цієї фоторамки": "This frame's display",
    "Налаштування зберігаються в твоєму Dropbox і не залежать від інших користувачів.": "Settings are stored in your Dropbox and are independent of other users.",
    "Модель дисплея": "Display model",
    "Оберіть дисплей…": "Select a display…",
    "Власні параметри": "Custom settings",
    "Ширина панелі (px)": "Panel width (px)",
    "Висота панелі (px)": "Panel height (px)",
    "Палітра": "Palette",
    "BWR · 3 кольори": "BWR · 3 colors",
    "BWRY · 4 кольори": "BWRY · 4 colors",
    "Спочатку обери модель дисплея та збережи налаштування.": "Choose a display model and save the settings first.",
    "Зберегти профіль": "Save profile",
    "Конфігурація фоторамки": "Frame configuration",
    "У прошивці потрібне лише одне постійне посилання — на config.json цієї Dropbox-рамки.": "The firmware needs just one permanent link: the config.json file for this frame's Dropbox account.",
    "Спочатку збережи профіль дисплея": "Save the display profile first",
    "Копіювати URL": "Copy URL",
    "ESPHome завантажує config.json, вибирає landscape або portrait і отримує URL відповідного списку. Сам config.json і списки мають публічні посилання для читання; доступ самого сайту до Dropbox обмежений App Folder.": "ESPHome downloads config.json, selects landscape or portrait, and retrieves the URL of the corresponding list. The config.json file and lists have public read-only links; the website itself has access only to the Dropbox App Folder.",
    "Додати фото": "Add photo",
    "Орієнтація рамки": "Frame orientation",
    "Альбомна": "Landscape",
    "Портретна": "Portrait",
    "Перетягни фото сюди": "Drop a photo here",
    "або": "or",
    "обери файл": "choose a file",
    "на пристрої": "on your device",
    "JPG, PNG або WebP · одне фото за раз. Спочатку збережи профіль дисплея.": "JPG, PNG, or WebP · one photo at a time. Save the display profile first.",
    "Кадрування": "Crop",
    "Редактор": "Editor",
    "Бібліотека": "Library",
    "Навігація робочої області": "Workspace navigation",
    "Поворот фото": "Photo rotation",
    "Повернути фото вліво на 90°": "Rotate photo left by 90°",
    "Повернути фото вправо на 90°": "Rotate photo right by 90°",
    "Скасувати": "Cancel",
    "Перетягни фото · два пальці — масштабування": "Drag the photo · use two fingers to zoom",
    "Налаштування фото": "Photo settings",
    "Масштаб · Поріг · Тіні": "Zoom · Threshold · Shadows",
    "Масштаб": "Zoom",
    "Поріг": "Threshold",
    "Скинути": "Reset",
    "Темніше": "Darker",
    "Світліше": "Lighter",
    "Тіні": "Shadows",
    "Без змін": "No change",
    "Менше зернистості": "Less grain",
    "Затемнює темні ділянки перед Atkinson, не змінюючи світлі тони.": "Darkens shadow areas before Atkinson without changing lighter tones.",
    "Оберіть дисплей": "Select a display",
    "PNG · Atkinson": "PNG · Atkinson",
    "Обробити фото": "Process photo",
    "Результат обробки": "Processed result",
    "Зберегти у Dropbox": "Save to Dropbox",
    "Змінити кадр": "Adjust crop",
    "Обрати інше фото": "Choose another photo",
    "Моя бібліотека": "My library",
    "Завантаження бібліотеки…": "Loading library…",
    "Синхронізуємо файли з Dropbox": "Syncing files with Dropbox",
    "Тут поки немає фотографій": "No photos here yet",
    "Додай перше фото — воно з’явиться тут після обробки.": "Add your first photo. It will appear here after processing.",
    "Dropbox / Apps / E-Paper Manager": "Dropbox / Apps / E-Paper Manager",
    "Перегляд фотографії": "Photo preview",
    "Закрити перегляд": "Close preview",
    "Попереднє фото": "Previous photo",
    "Наступне фото": "Next photo",
    "Не вдалося завантажити фотографію.": "Could not load the photo.",
    "Видалити фотографію?": "Delete photo?",
    "Цю дію не можна скасувати": "This action cannot be undone",
    "Фото буде видалено з Dropbox і з відповідного списку фоторамки.": "The photo will be deleted from Dropbox and from the corresponding frame list.",
    "Видалити фото": "Delete photo",
    "Обробка зображень відбувається локально у браузері": "Image processing runs locally in your browser",
    "Доступна нова версія": "An update is available",
    "Онови застосунок, щоб отримати останні зміни.": "Update the app to get the latest changes.",
    "Оновити": "Update",
    "Чорний": "Black",
    "Білий": "White",
    "Червоний": "Red",
    "Жовтий": "Yellow",
    "Профіль ще не налаштовано. Обери BWR, BWRY або власні параметри.": "No display profile has been configured yet. Choose BWR, BWRY, or custom settings.",
    "Власний профіль.": "Custom profile.",
    "Профіль збережено у Dropbox.": "Profile saved to Dropbox.",
    "Закрити": "Close",
    "Профіль": "Profile",
    "Назад": "Back",
    "Відкрити налаштування профілю дисплея": "Open display profile settings",
    "Скинути масштаб до 100%": "Reset zoom to 100%",
    "config.json містить некоректний профіль дисплея.": "config.json contains an invalid display profile.",
    "Не вдалося завантажити дані Dropbox": "Could not load Dropbox data",
    "Перевір підключення та спробуй ще раз.": "Check your connection and try again.",
    "OAuth потребує HTTPS. Відкрий сайт через GitHub Pages або localhost.": "OAuth requires HTTPS. Open the site through GitHub Pages or localhost.",
    "Не вдалося перевірити OAuth state. Спробуй увійти ще раз.": "Could not verify the OAuth state. Please sign in again.",
    "Завершуємо підключення Dropbox…": "Finishing Dropbox connection…",
    "Підтверджуємо авторизацію та готуємо робочу область.": "Confirming authorization and preparing your workspace.",
    "Сесія Dropbox завершилася. Увійди знову.": "Your Dropbox session has expired. Please sign in again.",
    "Некоректний history.json": "Invalid history.json file",
    "У config.json відсутні посилання landscape або portrait.": "The config.json file is missing the landscape or portrait link.",
    "Не вдалося завантажити бібліотеку": "Could not load the library",
    "Підключаємо Dropbox…": "Connecting to Dropbox…",
    "Перевіряємо акаунт, профіль дисплея та бібліотеку.": "Checking your account, display profile, and library.",
    "Синхронізуємо бібліотеку…": "Syncing library…",
    "Не вдалося завершити синхронізацію. Перевір інтернет-з'єднання та повтори спробу.": "Could not complete synchronization. Check your internet connection and try again.",
    "Dropbox акаунт": "Dropbox account",
    "Dropbox підключено. Бібліотека синхронізована.": "Dropbox connected. Library synchronized.",
    "Ти вийшов із Dropbox.": "You have signed out of Dropbox.",
    "Створюється…": "Creating…",
    "Фотографія": "Photo",
    "Перегляд фотографії": "Photo preview",
    "Для цієї фотографії немає посилання для перегляду.": "There is no preview link for this photo.",
    "Переглянути фото": "View photo",
    "Копіювати URL": "Copy URL",
    "Посилання на фото скопійовано.": "Photo link copied.",
    "Видалити": "Delete",
    "Видаляємо…": "Deleting…",
    "Видаляємо фотографію та оновлюємо списки…": "Deleting photo and updating lists…",
    "Фотографію видалено. Списки ESPHome оновлено.": "Photo deleted. ESPHome lists updated.",
    "Спочатку обери та збережи профіль дисплея.": "Choose and save a display profile first.",
    "Формат файлу не підтримується. Використай JPG, PNG або WebP.": "This file format is not supported. Use JPG, PNG, or WebP.",
    "Файл завеликий. Максимальний розмір для прототипу — 30 МБ.": "The file is too large. The prototype supports files up to 30 MB.",
    "Не вдалося відкрити це зображення.": "Could not open this image.",
    "Обробка…": "Processing…",
    "Браузер не зміг створити PNG.": "The browser could not create the PNG file.",
    "Не знайдено підготовлене зображення для експорту. Оброби фото ще раз.": "No prepared image was found for export. Please process the photo again.",
    "Завантаження у Dropbox…": "Uploading to Dropbox…",
    "Перевір ширину, висоту та палітру власного профілю.": "Check the width, height, and palette of the custom profile.",
    "Обери модель дисплея перед збереженням.": "Choose a display model before saving.",
    "Збереження…": "Saving…",
    "Списки та config.json перезаписано.": "Lists and config.json have been rewritten.",
    "URL config.json скопійовано.": "config.json URL copied.",
    "Налаштуй Dropbox App Key у config.js": "Set the Dropbox App Key in config.js",
    "Неочікувана помилка": "Unexpected error",
    "Не вдалося відкрити це зображення.": "Could not open this image.",
    "Вкажи роздільність панелі та одну з доступних палітр.": "Enter the panel resolution and choose one of the available palettes."
  };

  const EN_PATTERNS = [
    [/^Скинути до (\d+)%?$/, (_m, value) => `Reset to ${value}${_m.endsWith("%") ? "%" : ""}`],
    [/^Скинути поріг до (\d+)$/, (_m, value) => `Reset threshold to ${value}`],
    [/^Скинути тіні до (\d+)%$/, (_m, value) => `Reset shadows to ${value}%`],
    [/^([A-Z]+) · ([\d.]+) × ([\d.]+) px · (\d+) кольори\. (Власний профіль\.|Профіль збережено у Dropbox\.)$/, (_m, palette, width, height, count, ending) => `${palette} · ${width} × ${height} px · ${count} colors. ${ending === "Власний профіль." ? "Custom profile." : "Profile saved to Dropbox."}`],
    [/^([A-Z]+) · ([\d.]+) × ([\d.]+) px · (\d+) кольори\. Натисни «Зберегти профіль»\.$/, (_m, palette, width, height, count) => `${palette} · ${width} × ${height} px · ${count} colors. Click “Save profile”.`],
    [/^Не вдалося розпочати авторизацію: (.*)$/, (_m, error) => `Could not start authorization: ${error}`],
    [/^Dropbox не надав доступ: (.*)$/, (_m, error) => `Dropbox did not grant access: ${error}`],
    [/^Помилка авторизації Dropbox: (.*)$/, (_m, error) => `Dropbox authorization error: ${error}`],
    [/^Перевір підключення та спробуй ще раз: (.*)$/, (_m, error) => `Check your connection and try again: ${error}`],
    [/^Не вдалося завантажити (.*)$/, (_m, path) => `Could not download ${path}`],
    [/^Не вдалося записати (.*) \(HTTP (\d+)\)$/, (_m, path, status) => `Could not upload ${path} (HTTP ${status})`],
    [/^Помилка синхронізації: (.*)$/, (_m, error) => `Synchronization error: ${error}`],
    [/^Не вдалося видалити фото: (.*)$/, (_m, error) => `Could not delete photo: ${error}`],
    [/^Не вдалося оновити списки: (.*)$/, (_m, error) => `Could not update lists: ${error}`],
    [/^Не вдалося зберегти профіль: (.*)$/, (_m, error) => `Could not save profile: ${error}`],
    [/^Не вдалося зберегти фото: (.*)$/, (_m, error) => `Could not save photo: ${error}`],
    [/^Помилка обробки зображення: (.*)$/, (_m, error) => `Image processing error: ${error}`],
    [/^Неочікувана помилка: (.*)$/, (_m, error) => `Unexpected error: ${error}`],
    [/^Переглянути фото: (.*)$/, (_m, name) => `View photo: ${name}`],
    [/^Видалити фотографію (.*) з Dropbox та зі списку фоторамки\?$/, (_m, name) => `Delete ${name} from Dropbox and the frame's photo list?`],
    [/^Завантажено: (.*)$/, (_m, name) => `Loaded: ${name}`],
    [/^Кадрування · (вертикальне|горизонтальне)$/, (_m, orientation) => `Crop · ${orientation === "вертикальне" ? "portrait" : "landscape"}`],
    [/^Невірний розмір результату: (.*); очікується (.*)\.$/, (_m, actual, expected) => `Unexpected output dimensions: ${actual}; expected ${expected}.`],
    [/^Фото підготовлено: (.*) px для E-Paper, палітра (.*)\. Перегляд вертикальний, файл для рамки — альбомний\.$/, (_m, dimensions, palette) => `Photo prepared: ${dimensions} px for E-Paper, ${palette} palette. The preview is portrait; the frame file is landscape.`],
    [/^Завантажуємо (.*) у Dropbox…$/, (_m, filename) => `Uploading ${filename} to Dropbox…`],
    [/^Фото збережено\. (.*) оновлено — посилання готове для ESPHome\.$/, (_m, list) => `Photo saved. ${list} updated — the link is ready for ESPHome.`],
    [/^Профіль (.*) (\d+) × (\d+) збережено\. config\.json оновлено\.$/, (_m, palette, width, height) => `Profile ${palette} ${width} × ${height} saved. config.json updated.`],
    [/^Невідомий режим інтерфейсу: (.*)$/, (_m, mode) => `Unknown interface mode: ${mode}`]
  ];

  function translateSourceText(source) {
    if (uiLanguage !== "en" || !source) return source;
    const trimmed = source.trim();
    const leading = source.match(/^\s*/)?.[0] || "";
    const trailing = source.match(/\s*$/)?.[0] || "";
    let translated = EN_TEXT[trimmed];
    if (translated === undefined) {
      for (const [pattern, replace] of EN_PATTERNS) {
        const match = trimmed.match(pattern);
        if (match) {
          translated = replace(...match);
          break;
        }
      }
    }
    return translated === undefined ? source : `${leading}${translated}${trailing}`;
  }

  const originalTextNodes = new WeakMap();
  const renderedTextNodes = new WeakMap();
  const originalAttributes = new WeakMap();
  const renderedAttributes = new WeakMap();
  let localizationObserver = null;
  let applyingLocalization = false;
  const LOCALIZED_ATTRIBUTES = ["aria-label", "title", "placeholder", "alt"];

  function translateTextNode(node) {
    if (!originalTextNodes.has(node)) {
      originalTextNodes.set(node, node.nodeValue);
    } else if (renderedTextNodes.has(node) && node.nodeValue !== renderedTextNodes.get(node)) {
      originalTextNodes.set(node, node.nodeValue);
    }
    const translated = translateSourceText(originalTextNodes.get(node));
    if (node.nodeValue !== translated) {
      applyingLocalization = true;
      node.nodeValue = translated;
      applyingLocalization = false;
    }
    renderedTextNodes.set(node, translated);
  }

  function translateElementAttributes(element) {
    let originals = originalAttributes.get(element);
    let rendered = renderedAttributes.get(element);
    if (!originals) { originals = new Map(); originalAttributes.set(element, originals); }
    if (!rendered) { rendered = new Map(); renderedAttributes.set(element, rendered); }

    for (const attribute of LOCALIZED_ATTRIBUTES) {
      if (!element.hasAttribute(attribute)) continue;
      const current = element.getAttribute(attribute);
      if (!originals.has(attribute) || (rendered.has(attribute) && current !== rendered.get(attribute))) {
        originals.set(attribute, current);
      }
      const translated = translateSourceText(originals.get(attribute));
      if (current !== translated) {
        applyingLocalization = true;
        element.setAttribute(attribute, translated);
        applyingLocalization = false;
      }
      rendered.set(attribute, translated);
    }
  }

  function translateSubtree(root) {
    if (!root) return;
    if (root.nodeType === Node.TEXT_NODE) {
      translateTextNode(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE && root !== document) return;
    if (root.nodeType === Node.ELEMENT_NODE) translateElementAttributes(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) translateTextNode(node);
    if (root.querySelectorAll) root.querySelectorAll("*").forEach(translateElementAttributes);
  }

  function applyLanguage(language, persist = true) {
    uiLanguage = language === "en" ? "en" : "uk";
    document.documentElement.lang = uiLanguage;
    const description = document.querySelector('meta[name="description"]');
    if (description) {
      const original = "Керування фотографіями для E-Paper фоторамки через Dropbox";
      description.setAttribute("content", uiLanguage === "en" ? EN_TEXT[original] : original);
    }
    document.querySelectorAll("[data-language]").forEach(button => {
      const active = button.dataset.language === uiLanguage;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (persist) {
      try { localStorage.setItem(LANGUAGE_STORAGE_KEY, uiLanguage); } catch { /* Ignore unavailable storage. */ }
    }
    translateSubtree(document.head);
    translateSubtree(document.body);
    if (state.accessToken) renderLibrary();
    if (els.photoPreviewDialog.open) renderPhotoPreview();
  }

  function startLocalization() {
    applyLanguage(uiLanguage, false);
    localizationObserver = new MutationObserver(mutations => {
      if (applyingLocalization) return;
      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          translateTextNode(mutation.target);
        } else if (mutation.type === "attributes") {
          translateElementAttributes(mutation.target);
        } else if (mutation.type === "childList") {
          mutation.addedNodes.forEach(node => translateSubtree(node));
        }
      }
    });
    localizationObserver.observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: LOCALIZED_ATTRIBUTES
    });
  }

  const state = {
    accessToken: null,
    tokenExpiry: 0,
    account: null,
    history: { version: HISTORY_VERSION, updatedAt: null, photos: [] },
    listUrls: { landscape: "", portrait: "" },
    configUrl: "",
    display: null,
    // UI is driven by one explicit mode to avoid showing workspace content
    // before Dropbox has finished loading the account profile and library.
    viewMode: "loading",
    workspaceSection: "editor",
    currentOrientation: "landscape",
    libraryOrientation: "landscape",
    sourceFile: null,
    sourceImage: null,
    sourceRotation: 0,
    threshold: 120,
    shadowStrength: 40,
    sourceObjectUrl: null,
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    baseScale: 1,
    drawScale: 1,
    drawingWidth: 0,
    drawingHeight: 0,
    processed: false,
    // Keeps the final landscape-oriented image that will be uploaded to the frame.
    // The visible preview may use a portrait-oriented copy for portrait photos.
    exportCanvas: null,
    busy: false,
    previewItems: [],
    previewIndex: -1,
    pendingDeletePath: null
  };

  let serviceWorkerRegistration = null;
  let waitingServiceWorker = null;
  let reloadAfterPwaUpdate = false;

  function targetFor(orientation = state.currentOrientation) {
    const fallback = orientation === "portrait"
      ? { folder: "Portrait", list: "portrait_list.txt" }
      : { folder: "Landscape", list: "landscape_list.txt" };
    const supplied = CONFIG.TARGETS && CONFIG.TARGETS[orientation];
    return { ...fallback, ...(supplied || {}) };
  }

  function currentDisplay() {
    if (!state.display) return null;
    const width = Math.max(100, Math.min(3000, Math.round(Number(state.display.width) || 0)));
    const height = Math.max(100, Math.min(3000, Math.round(Number(state.display.height) || 0)));
    const palette = String(state.display.palette || "").toUpperCase();
    if (!width || !height || !PALETTES[palette]) return null;
    return { ...state.display, width, height, palette, colors: PALETTES[palette] };
  }

  function getProcessingDefaults(display = currentDisplay()) {
    // The three-color BWR panel benefits from a lighter threshold and no
    // shadow compression. BWRY keeps the established Atkinson defaults.
    return display && String(display.palette).toUpperCase() === "BWR"
      ? { threshold: 150, shadowStrength: 20 }
      : { threshold: 120, shadowStrength: 40 };
  }

  function syncProcessingControls() {
    const defaults = getProcessingDefaults();
    els.thresholdSlider.value = String(state.threshold);
    els.thresholdValue.textContent = String(state.threshold);
    els.shadowSlider.value = String(state.shadowStrength);
    els.shadowValue.textContent = `${state.shadowStrength}%`;
    els.resetThresholdButton.title = `Скинути до ${defaults.threshold}`;
    els.resetThresholdButton.setAttribute("aria-label", `Скинути поріг до ${defaults.threshold}`);
    els.resetShadowButton.title = `Скинути до ${defaults.shadowStrength}%`;
    els.resetShadowButton.setAttribute("aria-label", `Скинути тіні до ${defaults.shadowStrength}%`);
  }

  function applyProcessingDefaults(display = currentDisplay()) {
    const defaults = getProcessingDefaults(display);
    state.threshold = defaults.threshold;
    state.shadowStrength = defaults.shadowStrength;
    syncProcessingControls();
  }

  function resetThresholdToDefault() {
    state.threshold = getProcessingDefaults().threshold;
    syncProcessingControls();
  }

  function resetShadowToDefault() {
    state.shadowStrength = getProcessingDefaults().shadowStrength;
    syncProcessingControls();
  }

  function resetZoomToDefault() {
    if (!state.sourceImage) {
      state.zoom = 1;
      syncZoomControl();
      return;
    }
    setZoomAt(1, els.cropCanvas.width / 2, els.cropCanvas.height / 2);
  }

  function cropDimensions(orientation = state.currentOrientation) {
    const display = currentDisplay();
    if (!display) return { width: 880, height: 528 };
    // Portrait photos are cropped upright, then rotated 90° counter-clockwise
    // into the panel's fixed landscape output dimensions.
    return orientation === "portrait"
      ? { width: display.height, height: display.width }
      : { width: display.width, height: display.height };
  }

  function normalizeDisplayConfig(config) {
    if (!config || typeof config !== "object" || !config.display) return null;
    const display = config.display;
    const width = Number(display.width);
    const height = Number(display.height);
    const palette = String(display.palette || "").toUpperCase();
    if (!Number.isInteger(width) || !Number.isInteger(height) || width < 100 || height < 100 || width > 3000 || height > 3000 || !PALETTES[palette]) {
      throw new Error("config.json містить некоректний профіль дисплея.");
    }
    const preset = Object.entries(DEFAULT_PROFILES).find(([, value]) => value.width === width && value.height === height && value.palette === palette);
    return { profile: display.profile || (preset ? preset[0] : "custom"), width, height, palette };
  }

  function renderDisplaySettings() {
    const display = currentDisplay();
    if (!state.display) {
      els.displayProfile.value = "";
      els.customProfileFields.classList.add("hidden");
      els.profileSummary.textContent = "Профіль ще не налаштовано. Обери BWR, BWRY або власні параметри.";
      els.photoInput.disabled = true;
      els.dropZone.classList.add("profile-required");
      els.targetDimensions.textContent = "Оберіть дисплей";
      els.targetPaletteNote.textContent = "PNG · Atkinson";
      renderPalette([]);
      return;
    }
    els.photoInput.disabled = false;
    els.dropZone.classList.remove("profile-required");
    const match = Object.entries(DEFAULT_PROFILES).find(([, value]) => value.width === state.display.width && value.height === state.display.height && value.palette === state.display.palette);
    const profileValue = match ? match[0] : "custom";
    els.displayProfile.value = profileValue;
    els.customWidth.value = String(state.display.width);
    els.customHeight.value = String(state.display.height);
    els.customPalette.value = state.display.palette;
    els.customProfileFields.classList.toggle("hidden", profileValue !== "custom");
    els.profileSummary.textContent = `${display.palette} · ${display.width} × ${display.height} px · ${display.colors.length} кольори. ${state.display.profile === "custom" ? "Власний профіль." : "Профіль збережено у Dropbox."}`;
    els.targetDimensions.textContent = `${display.width} × ${display.height} px`;
    els.targetPaletteNote.textContent = `PNG · Atkinson · ${display.palette}`;
    renderPalette(display.colors);
  }

  function renderPalette(colors) {
    els.paletteRow.replaceChildren();
    for (const color of colors) {
      const item = document.createElement("span");
      item.className = "palette-swatch";
      const swatch = document.createElement("i");
      swatch.style.backgroundColor = color.hex;
      const label = document.createElement("span");
      label.textContent = color.name;
      item.append(swatch, label);
      els.paletteRow.append(item);
    }
  }

  function setStatus(message, isError = false, persistent = false) {
    els.statusMessage.textContent = message;
    els.statusMessage.classList.toggle("error", Boolean(isError));
    els.statusMessage.classList.remove("hidden");
    if (!persistent) {
      window.clearTimeout(setStatus.timeoutId);
      setStatus.timeoutId = window.setTimeout(() => els.statusMessage.classList.add("hidden"), 6500);
    }
  }

  function clearStatus() {
    window.clearTimeout(setStatus.timeoutId);
    els.statusMessage.classList.add("hidden");
  }

  function setAccountMenuOpen(open) {
    const shouldOpen = Boolean(open) && !els.accountMenuButton.classList.contains("hidden");
    els.accountMenu.classList.toggle("hidden", !shouldOpen);
    els.accountMenuButton.setAttribute("aria-expanded", String(shouldOpen));
  }

  function updateViewUI() {
    const loggedIn = Boolean(state.accessToken);
    const isLoading = state.viewMode === "loading";
    const isSetup = state.viewMode === "setup";
    const isProfile = state.viewMode === "profile";
    const isWorkspace = state.viewMode === "workspace";
    const showProfileSettings = isSetup || isProfile;

    els.appLoadingPanel.classList.toggle("hidden", !isLoading);
    els.profileSettingsArea.classList.toggle("hidden", !showProfileSettings);
    els.workspaceGrid.classList.toggle("hidden", !isWorkspace);
    els.workspaceNavigation.classList.toggle("hidden", !isWorkspace);
    els.appFooter.classList.toggle("hidden", !isWorkspace);
    updateWorkspaceSection();

    // Keep the account menu available even when signed out so the language can be changed.
    // The profile action is available only after a display profile has been saved.
    els.accountMenuButton.classList.remove("hidden");
    els.accountMenuDivider.classList.toggle("hidden", !loggedIn);
    els.profileSettingsButton.classList.toggle("hidden", !loggedIn || !state.display || !isWorkspace);
    els.profileSettingsButton.textContent = "Профіль";
    els.profileSettingsButton.title = "Відкрити налаштування профілю дисплея";
    els.profileBackButton.classList.toggle("hidden", !isProfile);
    els.logoutButton.classList.toggle("hidden", !loggedIn);
    if (!loggedIn) setAccountMenuOpen(false);
    els.profileSetupIntro.classList.toggle("hidden", !isSetup);
  }

  function updateLibraryTabSelection() {
    document.querySelectorAll(".library-tab").forEach(button => {
      const active = button.dataset.library === state.libraryOrientation;
      button.classList.toggle("active", active);
      button.setAttribute("aria-selected", String(active));
    });
  }

  function updateWorkspaceSection() {
    const isMobileLayout = window.matchMedia("(max-width: 760px)").matches;
    els.editorWorkspacePanel.classList.toggle("mobile-section-hidden", isMobileLayout && state.workspaceSection !== "editor");
    els.libraryWorkspacePanel.classList.toggle("mobile-section-hidden", isMobileLayout && state.workspaceSection !== "library");
    document.querySelectorAll(".workspace-nav-button").forEach(button => {
      const active = button.dataset.workspace === state.workspaceSection;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    updateLibraryTabSelection();
  }

  function setWorkspaceSection(section) {
    if (section !== "editor" && section !== "library") return;
    state.workspaceSection = section;
    updateWorkspaceSection();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function setViewMode(mode) {
    if (!["loading", "setup", "workspace", "profile"].includes(mode)) {
      throw new Error(`Невідомий режим інтерфейсу: ${mode}`);
    }
    state.viewMode = mode;
    updateViewUI();
  }

  function setProfileSettingsOpen(open) {
    if (!state.display) return;
    if (open) clearStatus();
    setViewMode(open ? "profile" : "workspace");
  }

  function showLoadingError(message) {
    clearStatus();
    setViewMode("loading");
    els.appLoadingTitle.textContent = "Не вдалося завантажити дані Dropbox";
    els.appLoadingDescription.textContent = message || "Перевір підключення та спробуй ще раз.";
    els.retryBootstrapButton.classList.remove("hidden");
  }

  function showLogin(message = "") {
    els.appView.classList.add("hidden");
    els.loginView.classList.remove("hidden");
    setViewMode("loading");
    els.accountBadge.classList.add("hidden");
    // The menu remains available while signed out because it contains the language selector.
    els.accountMenuButton.classList.remove("hidden");
    els.accountMenuDivider.classList.add("hidden");
    setAccountMenuOpen(false);
    els.logoutButton.classList.add("hidden");
    els.profileSettingsButton.classList.add("hidden");
    if (message) {
      els.loginMessage.textContent = message;
      els.loginMessage.classList.remove("hidden");
    } else {
      els.loginMessage.classList.add("hidden");
    }
  }

  function showApp() {
    els.loginView.classList.add("hidden");
    els.appView.classList.remove("hidden");
    els.accountBadge.classList.toggle("hidden", !state.account);
    updateViewUI();
  }

  function randomUrlSafe(byteLength = 64) {
    const bytes = new Uint8Array(byteLength);
    crypto.getRandomValues(bytes);
    let binary = "";
    for (const byte of bytes) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  async function sha256Base64Url(value) {
    const bytes = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    let binary = "";
    for (const byte of new Uint8Array(digest)) binary += String.fromCharCode(byte);
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function isConfigured() {
    return APP_KEY.length > 10 && !APP_KEY.includes("YOUR_");
  }

  async function beginOAuth() {
    if (!isConfigured()) {
      els.configWarning.classList.remove("hidden");
      return;
    }
    if (!window.isSecureContext && location.hostname !== "localhost" && location.hostname !== "127.0.0.1") {
      setStatus("OAuth потребує HTTPS. Відкрий сайт через GitHub Pages або localhost.", true);
      return;
    }
    try {
      const verifier = randomUrlSafe(64);
      const challenge = await sha256Base64Url(verifier);
      const oauthState = randomUrlSafe(24);
      sessionStorage.setItem(PKCE_VERIFIER_KEY, verifier);
      sessionStorage.setItem(OAUTH_STATE_KEY, oauthState);

      const url = new URL("https://www.dropbox.com/oauth2/authorize");
      url.searchParams.set("client_id", APP_KEY);
      url.searchParams.set("response_type", "code");
      url.searchParams.set("redirect_uri", REDIRECT_URI);
      url.searchParams.set("token_access_type", "online");
      url.searchParams.set("code_challenge", challenge);
      url.searchParams.set("code_challenge_method", "S256");
      url.searchParams.set("state", oauthState);
      url.searchParams.set("scope", SCOPES.join(" "));
      window.location.assign(url.toString());
    } catch (error) {
      setStatus(`Не вдалося розпочати авторизацію: ${error.message}`, true);
    }
  }

  async function finishOAuthFromRedirect() {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error_description") || params.get("error");
    const code = params.get("code");
    if (error) {
      window.history.replaceState({}, document.title, REDIRECT_URI);
      sessionStorage.removeItem(PKCE_VERIFIER_KEY);
      sessionStorage.removeItem(OAUTH_STATE_KEY);
      showLogin(`Dropbox не надав доступ: ${error}`);
      return true;
    }
    if (!code) return false;

    const receivedState = params.get("state");
    const expectedState = sessionStorage.getItem(OAUTH_STATE_KEY);
    const verifier = sessionStorage.getItem(PKCE_VERIFIER_KEY);
    window.history.replaceState({}, document.title, REDIRECT_URI);
    sessionStorage.removeItem(PKCE_VERIFIER_KEY);
    sessionStorage.removeItem(OAUTH_STATE_KEY);

    if (!verifier || !expectedState || receivedState !== expectedState) {
      showLogin("Не вдалося перевірити OAuth state. Спробуй увійти ще раз.");
      return true;
    }

    setViewMode("loading");
    showApp();
    els.appLoadingTitle.textContent = "Завершуємо підключення Dropbox…";
    els.appLoadingDescription.textContent = "Підтверджуємо авторизацію та готуємо робочу область.";
    els.retryBootstrapButton.classList.add("hidden");
    try {
      const body = new URLSearchParams({
        code,
        grant_type: "authorization_code",
        client_id: APP_KEY,
        redirect_uri: REDIRECT_URI,
        code_verifier: verifier
      });
      const response = await fetch("https://api.dropboxapi.com/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error_description || payload.error || `HTTP ${response.status}`);
      storeToken(payload);
      await bootApplication();
    } catch (error) {
      showLogin(`Помилка авторизації Dropbox: ${error.message}`);
    }
    return true;
  }

  function storeToken(payload) {
    state.accessToken = payload.access_token;
    state.tokenExpiry = Date.now() + Math.max(60, Number(payload.expires_in) || 14400) * 1000;
    sessionStorage.setItem(SESSION_TOKEN_KEY, state.accessToken);
    sessionStorage.setItem(SESSION_EXPIRY_KEY, String(state.tokenExpiry));
  }

  function restoreToken() {
    const token = sessionStorage.getItem(SESSION_TOKEN_KEY);
    const expiry = Number(sessionStorage.getItem(SESSION_EXPIRY_KEY) || 0);
    if (!token || !expiry || Date.now() > expiry - 30000) return false;
    state.accessToken = token;
    state.tokenExpiry = expiry;
    return true;
  }

  function clearToken() {
    state.accessToken = null;
    state.tokenExpiry = 0;
    sessionStorage.removeItem(SESSION_TOKEN_KEY);
    sessionStorage.removeItem(SESSION_EXPIRY_KEY);
  }

  async function apiRpc(route, argument = null) {
    const response = await fetch(`${API}/${route}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${state.accessToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(argument)
    });
    const text = await response.text();
    let payload = null;
    try { payload = text ? JSON.parse(text) : null; } catch { payload = text; }
    if (!response.ok) {
      const summary = payload && (payload.error_summary || payload.error_description || payload.error && JSON.stringify(payload.error));
      if (response.status === 401) {
        clearToken();
        throw new Error("Сесія Dropbox завершилася. Увійди знову.");
      }
      throw new Error(summary || `Dropbox API ${route}: HTTP ${response.status}`);
    }
    return payload;
  }

  // Dropbox-API-Arg is an HTTP header: non-ASCII path characters must be
  // represented as JSON \uXXXX escapes instead of raw Unicode bytes.
  function serializeDropboxHeader(value) {
    return JSON.stringify(value).replace(/[\u007F-\uFFFF]/g, character =>
      `\\u${character.charCodeAt(0).toString(16).padStart(4, "0")}`
    );
  }

  async function apiDownload(path) {
    const response = await fetch(`${CONTENT_API}/files/download`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${state.accessToken}`,
        "Dropbox-API-Arg": serializeDropboxHeader({ path })
      }
    });
    if (!response.ok) {
      const text = await response.text();
      if (response.status === 401) {
        clearToken();
        throw new Error("Сесія Dropbox завершилася. Увійди знову.");
      }
      let summary = text;
      try { summary = JSON.parse(text).error_summary || text; } catch { /* keep response text */ }
      throw new Error(summary || `Не вдалося завантажити ${path}`);
    }
    return response.blob();
  }

  async function apiUpload(path, blob, mode = "overwrite") {
    const response = await fetch(`${CONTENT_API}/files/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${state.accessToken}`,
        "Content-Type": "application/octet-stream",
        "Dropbox-API-Arg": serializeDropboxHeader({
          path,
          mode,
          autorename: false,
          mute: true,
          strict_conflict: false
        })
      },
      body: blob
    });
    const text = await response.text();
    let payload = null;
    try { payload = text ? JSON.parse(text) : null; } catch { payload = text; }
    if (!response.ok) {
      const summary = payload && (payload.error_summary || payload.error_description);
      if (response.status === 401) {
        clearToken();
        throw new Error("Сесія Dropbox завершилася. Увійди знову.");
      }
      throw new Error(summary || `Не вдалося записати ${path} (HTTP ${response.status})`);
    }
    return payload;
  }

  async function listFolderAll(path) {
    let result = await apiRpc("files/list_folder", { path, recursive: false, include_deleted: false });
    const entries = [...(result.entries || [])];
    while (result.has_more && result.cursor) {
      result = await apiRpc("files/list_folder/continue", { cursor: result.cursor });
      entries.push(...(result.entries || []));
    }
    return entries;
  }

  async function ensureFolder(path, rootEntries) {
    const normalizedPath = path.toLowerCase();
    const findFolder = entries => (entries || []).find(entry =>
      String(entry.path_lower || "").toLowerCase() === normalizedPath
    );
    const existing = findFolder(rootEntries);
    if (existing) {
      if (existing[".tag"] !== "folder") {
        throw new Error(`Dropbox path already exists but is not a folder: ${path}`);
      }
      return;
    }

    try {
      await apiRpc("files/create_folder_v2", { path, autorename: false });
    } catch (error) {
      // Another request may have created the folder after the root listing.
      if (!String(error.message).includes("path/conflict") && !String(error.message).includes("conflict")) throw error;
      const latestEntries = await listFolderAll("");
      const createdByAnotherRequest = findFolder(latestEntries);
      if (!createdByAnotherRequest || createdByAnotherRequest[".tag"] !== "folder") throw error;
    }
  }

  async function ensureSharedLink(path) {
    // Look up an existing direct link first instead of deliberately triggering
    // shared_link_already_exists on every workspace update.
    const findExistingLink = async () => {
      const result = await apiRpc("sharing/list_shared_links", { path, direct_only: true });
      return (result.links || []).find(item => item.url)?.url || "";
    };

    const existingUrl = await findExistingLink();
    if (existingUrl) return existingUrl;

    try {
      const result = await apiRpc("sharing/create_shared_link_with_settings", {
        path,
        settings: { requested_visibility: "public" }
      });
      return result.url;
    } catch (error) {
      // Handle a race where another request created the link after our lookup.
      if (!String(error.message).includes("shared_link_already_exists") && !String(error.message).includes("already_exists")) throw error;
      const linkUrl = await findExistingLink();
      if (!linkUrl) throw error;
      return linkUrl;
    }
  }

  function directDownloadUrl(url) {
    const parsed = new URL(url);
    parsed.searchParams.set("dl", "1");
    parsed.searchParams.delete("raw");
    return parsed.toString();
  }

  function rawImageUrl(url) {
    const parsed = new URL(url);
    parsed.searchParams.set("raw", "1");
    parsed.searchParams.delete("dl");
    return parsed.toString();
  }

  async function getAccount() {
    return apiRpc("users/get_current_account", null);
  }

  async function loadHistory() {
    try {
      const blob = await apiDownload(HISTORY_PATH);
      const parsed = JSON.parse(await blob.text());
      if (!parsed || !Array.isArray(parsed.photos)) throw new Error("Некоректний history.json");
      return { version: HISTORY_VERSION, updatedAt: parsed.updatedAt || null, photos: parsed.photos };
    } catch (error) {
      const message = String(error.message || error);
      if (message.includes("path/not_found") || message.includes("not_found")) {
        return { version: HISTORY_VERSION, updatedAt: null, photos: [] };
      }
      throw error;
    }
  }

  async function loadDeviceConfig() {
    try {
      const blob = await apiDownload(CONFIG_PATH);
      const parsed = JSON.parse(await blob.text());
      const previousDisplay = state.display;
      state.display = normalizeDisplayConfig(parsed);
      if (!previousDisplay || String(previousDisplay.palette).toUpperCase() !== String(state.display.palette).toUpperCase()) {
        applyProcessingDefaults(state.display);
      }
      if (typeof parsed.landscape !== "string" || typeof parsed.portrait !== "string") {
        throw new Error("У config.json відсутні посилання landscape або portrait.");
      }
      state.configUrl = await ensureSharedLink(CONFIG_PATH);
      return parsed;
    } catch (error) {
      const message = String(error.message || error);
      if (message.includes("path/not_found") || message.includes("not_found")) {
        state.display = null;
        state.configUrl = "";
        return null;
      }
      throw error;
    }
  }

  function isImageEntry(entry) {
    if (!entry || entry[".tag"] !== "file") return false;
    return /\.(png|jpe?g|webp|bmp)$/i.test(entry.name || "");
  }

  function normalizePath(entry) {
    return entry.path_display || entry.path_lower || `/${entry.name}`;
  }

  async function persistWorkspace() {
    const photos = [...state.history.photos].sort((a, b) => String(a.addedAt).localeCompare(String(b.addedAt)));
    for (const photo of photos) {
      if (!photo.sharedUrl) photo.sharedUrl = await ensureSharedLink(photo.path);
    }
    state.history = {
      version: HISTORY_VERSION,
      updatedAt: new Date().toISOString(),
      photos
    };

    const historyBlob = new Blob([JSON.stringify(state.history, null, 2)], { type: "application/json" });
    await apiUpload(HISTORY_PATH, historyBlob, "overwrite");

    for (const orientation of ["landscape", "portrait"]) {
      const target = targetFor(orientation);
      const lines = photos
        .filter(photo => photo.orientation === orientation && photo.sharedUrl)
        .map(photo => directDownloadUrl(photo.sharedUrl));
      const listText = lines.length ? `${lines.join("\n")}\n` : "";
      await apiUpload(`/${target.list}`, new Blob([listText], { type: "text/plain;charset=utf-8" }), "overwrite");
      state.listUrls[orientation] = await ensureSharedLink(`/${target.list}`);
    }

    // A single per-account config.json is the only URL the matching ESPHome
    // firmware needs. Its contents are overwritten in place as lists/profiles change.
    if (currentDisplay()) {
      const display = currentDisplay();
      const deviceConfig = {
        version: 1,
        display: { profile: state.display.profile || "custom", width: display.width, height: display.height, palette: display.palette },
        landscape: directDownloadUrl(state.listUrls.landscape),
        portrait: directDownloadUrl(state.listUrls.portrait)
      };
      await apiUpload(CONFIG_PATH, new Blob([JSON.stringify(deviceConfig, null, 2)], { type: "application/json" }), "overwrite");
      state.configUrl = await ensureSharedLink(CONFIG_PATH);
    } else {
      state.configUrl = "";
    }
    renderAll();
  }

  async function syncLibrary() {
    if (state.busy) return;
    state.busy = true;
    els.libraryLoading.classList.remove("hidden");
    els.photoGrid.classList.add("hidden");
    els.libraryEmpty.classList.add("hidden");
    try {
      const rootEntries = await listFolderAll("");
      await ensureFolder(`/${targetFor("landscape").folder}`, rootEntries);
      await ensureFolder(`/${targetFor("portrait").folder}`, rootEntries);
      await loadDeviceConfig();
      state.history = await loadHistory();

      const remoteEntries = [];
      for (const orientation of ["landscape", "portrait"]) {
        const target = targetFor(orientation);
        const entries = await listFolderAll(`/${target.folder}`);
        for (const entry of entries.filter(isImageEntry)) remoteEntries.push({ entry, orientation });
      }

      const remotePaths = new Set(remoteEntries.map(({ entry }) => normalizePath(entry).toLowerCase()));
      state.history.photos = state.history.photos.filter(photo => remotePaths.has(String(photo.path || "").toLowerCase()));

      const knownPaths = new Set(state.history.photos.map(photo => String(photo.path || "").toLowerCase()));
      for (const { entry, orientation } of remoteEntries) {
        const path = normalizePath(entry);
        if (!knownPaths.has(path.toLowerCase())) {
          const sharedUrl = await ensureSharedLink(path);
          state.history.photos.push({
            id: entry.id || path,
            name: entry.name,
            sourceName: entry.name,
            path,
            orientation,
            sharedUrl,
            addedAt: entry.server_modified || new Date().toISOString()
          });
        }
      }

      await persistWorkspace();
      els.libraryLoading.classList.add("hidden");
      clearStatus();
      return true;
    } catch (error) {
      els.libraryLoading.classList.add("hidden");
      if (!state.accessToken) {
        showLogin(error.message);
      } else {
        els.libraryEmpty.classList.remove("hidden");
        els.libraryEmpty.querySelector("strong").textContent = "Не вдалося завантажити бібліотеку";
        els.libraryEmpty.querySelector("small").textContent = error.message;
        setStatus(`Помилка синхронізації: ${error.message}`, true, true);
      }
      return false;
    } finally {
      state.busy = false;
    }
  }

  async function bootApplication() {
    // Keep the authenticated shell in a dedicated loading state until both
    // config.json and the Dropbox library have been synchronized successfully.
    setViewMode("loading");
    els.appLoadingTitle.textContent = "Підключаємо Dropbox…";
    els.appLoadingDescription.textContent = "Перевіряємо акаунт, профіль дисплея та бібліотеку.";
    els.retryBootstrapButton.classList.add("hidden");
    showApp();
    clearStatus();

    try {
      const account = await getAccount();
      state.account = account;
      const display = account.email || account.name && account.name.display_name || "Dropbox акаунт";
      els.accountEmail.textContent = display;
      els.accountEmail.title = display;
      els.accountBadge.classList.remove("hidden");

      els.appLoadingTitle.textContent = "Синхронізуємо бібліотеку…";
      const synchronized = await syncLibrary();
      if (!synchronized) {
        // syncLibrary() already switches to the login screen when Dropbox
        // invalidates the token; do not overwrite that with the loading view.
        if (!state.accessToken) return;
        showLoadingError("Не вдалося завершити синхронізацію. Перевір інтернет-з'єднання та повтори спробу.");
        return;
      }

      renderDisplaySettings();
      // No config.json/profile means first-time setup. Otherwise go straight
      // to the workspace. No workspace DOM is exposed while boot is pending.
      setViewMode(state.display ? "workspace" : "setup");
      renderAll();
      if (state.display) {
        setStatus("Dropbox підключено. Бібліотека синхронізована.");
      } else {
        // Keep first-time setup focused on display configuration only.
        clearStatus();
      }
    } catch (error) {
      const message = String(error.message || error);
      if (message.includes("401") || !state.accessToken) {
        clearToken();
        showLogin(message);
      } else {
        showLoadingError(message);
      }
    }
  }

  async function logout() {
    try {
      if (state.accessToken) {
        await fetch(`${API}/auth/token/revoke`, {
          method: "POST",
          headers: { Authorization: `Bearer ${state.accessToken}`, "Content-Type": "application/json" },
          body: "null"
        });
      }
    } catch { /* Local sign-out still proceeds if revocation is unavailable. */ }
    clearToken();
    state.account = null;
    state.history = { version: HISTORY_VERSION, updatedAt: null, photos: [] };
    state.listUrls = { landscape: "", portrait: "" };
    state.configUrl = "";
    state.display = null;
    state.viewMode = "loading";
    renderDisplaySettings();
    renderAll();
    updateViewUI();
    showLogin("Ти вийшов із Dropbox.");
  }

  function renderAll() {
    renderLibrary();
    renderConfigUrl();
    renderDisplaySettings();
    updateViewUI();
  }

  function renderConfigUrl() {
    els.configJsonUrl.textContent = state.configUrl ? directDownloadUrl(state.configUrl) : (currentDisplay() ? "Створюється…" : "Спочатку збережи профіль дисплея");
    els.copyConfigUrl.disabled = !state.configUrl;
  }

  function getLibraryPhotos(orientation = state.libraryOrientation) {
    return (state.history.photos || [])
      .filter(photo => photo.orientation === orientation)
      .sort((a, b) => String(b.addedAt).localeCompare(String(a.addedAt)));
  }

  function fitPhotoPreviewImage(photo) {
    const image = els.photoPreviewImage;
    const stage = els.photoPreviewStage;
    if (!photo || !image.naturalWidth || !image.naturalHeight) return;

    const stageStyle = window.getComputedStyle(stage);
    const availableWidth = Math.max(1, stage.clientWidth
      - parseFloat(stageStyle.paddingLeft || 0)
      - parseFloat(stageStyle.paddingRight || 0));
    const availableHeight = Math.max(1, stage.clientHeight
      - parseFloat(stageStyle.paddingTop || 0)
      - parseFloat(stageStyle.paddingBottom || 0));

    // Portrait files are stored landscape for the e-paper panel. Fit the
    // post-rotation bounds, then size the unrotated image explicitly. This
    // avoids mobile browsers clipping a CSS-rotated image using its old box.
    const visualWidth = photo.orientation === "portrait" ? image.naturalHeight : image.naturalWidth;
    const visualHeight = photo.orientation === "portrait" ? image.naturalWidth : image.naturalHeight;
    const scale = Math.min(availableWidth / visualWidth, availableHeight / visualHeight);
    image.style.width = `${Math.max(1, image.naturalWidth * scale)}px`;
    image.style.height = `${Math.max(1, image.naturalHeight * scale)}px`;
  }

  function renderPhotoPreview() {
    const photo = state.previewItems[state.previewIndex];
    if (!photo || !photo.sharedUrl) return;

    const isPortrait = photo.orientation === "portrait";
    els.photoPreviewName.textContent = photo.name || "Фотографія";
    els.photoPreviewDate.textContent = formatDate(photo.addedAt);
    els.photoPreviewError.classList.add("hidden");
    els.photoPreviewImage.classList.remove("hidden");
    els.photoPreviewImage.classList.toggle("is-rotated", isPortrait);
    els.photoPreviewImage.style.width = "";
    els.photoPreviewImage.style.height = "";
    els.photoPreviewImage.alt = photo.name || "Перегляд фотографії";
    els.photoPreviewImage.onerror = () => {
      els.photoPreviewImage.classList.add("hidden");
      els.photoPreviewError.classList.remove("hidden");
    };
    els.photoPreviewImage.onload = () => requestAnimationFrame(() => fitPhotoPreviewImage(photo));
    els.photoPreviewImage.src = rawImageUrl(photo.sharedUrl);

    els.previousPhotoButton.disabled = state.previewIndex <= 0;
    els.nextPhotoButton.disabled = state.previewIndex >= state.previewItems.length - 1;
    els.previousPhotoButton.setAttribute("aria-label", "Попереднє фото");
    els.nextPhotoButton.setAttribute("aria-label", "Наступне фото");
  }

  function navigatePhotoPreview(direction) {
    if (!els.photoPreviewDialog.open) return;
    const nextIndex = state.previewIndex + direction;
    if (nextIndex < 0 || nextIndex >= state.previewItems.length) return;
    state.previewIndex = nextIndex;
    renderPhotoPreview();
  }

  function openPhotoPreview(photo) {
    if (!photo || !photo.sharedUrl) {
      setStatus("Для цієї фотографії немає посилання для перегляду.", true);
      return;
    }

    state.previewItems = getLibraryPhotos(photo.orientation);
    state.previewIndex = state.previewItems.findIndex(item => item.path === photo.path || item.id === photo.id);
    if (state.previewIndex < 0) {
      state.previewItems = [photo];
      state.previewIndex = 0;
    }

    if (typeof els.photoPreviewDialog.showModal === "function") {
      if (!els.photoPreviewDialog.open) els.photoPreviewDialog.showModal();
      renderPhotoPreview();
    } else {
      // Fallback for older browsers without the native dialog API.
      window.open(rawImageUrl(photo.sharedUrl), "_blank", "noopener,noreferrer");
    }
  }

  function renderLibrary() {
    const photos = state.history.photos || [];
    const landscape = photos.filter(photo => photo.orientation === "landscape");
    const portrait = photos.filter(photo => photo.orientation === "portrait");
    els.landscapeCount.textContent = String(landscape.length);
    els.portraitCount.textContent = String(portrait.length);
    const current = getLibraryPhotos(state.libraryOrientation);

    els.photoGrid.replaceChildren();
    const fragment = document.createDocumentFragment();
    for (const photo of current) {
      const card = document.createElement("article");
      card.className = "photo-card";
      const previewButton = document.createElement("button");
      previewButton.className = `photo-preview-button${photo.orientation === "portrait" ? " is-portrait" : ""}`;
      previewButton.type = "button";
      previewButton.disabled = !photo.sharedUrl;
      previewButton.setAttribute("aria-label", `Переглянути фото: ${photo.name || "photo.png"}`);
      previewButton.title = "Переглянути фото";
      const img = document.createElement("img");
      img.className = `photo-thumb${photo.orientation === "portrait" ? " is-rotated" : ""}`;
      img.alt = photo.name || "E-Paper photo";
      img.loading = "lazy";
      img.src = photo.sharedUrl ? rawImageUrl(photo.sharedUrl) : "";
      previewButton.append(img);
      previewButton.addEventListener("click", () => openPhotoPreview(photo));
      const info = document.createElement("div");
      info.className = "photo-info";
      const name = document.createElement("span");
      name.className = "photo-name";
      name.textContent = photo.name || "photo.png";
      name.title = photo.name || "photo.png";
      const date = document.createElement("span");
      date.className = "photo-date";
      date.textContent = formatDate(photo.addedAt);
      const actions = document.createElement("div");
      actions.className = "photo-actions";
      const copy = document.createElement("button");
      copy.className = "photo-action";
      copy.type = "button";
      copy.setAttribute("aria-label", "Копіювати URL");
      copy.title = "Копіювати URL";
      copy.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path></svg>';
      copy.addEventListener("click", () => copyText(directDownloadUrl(photo.sharedUrl), "Посилання на фото скопійовано."));
      const remove = document.createElement("button");
      remove.className = "photo-action danger";
      remove.type = "button";
      remove.setAttribute("aria-label", "Видалити");
      remove.title = "Видалити";
      remove.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m3 0-.8 13H6.8L6 7m4 4v5m4-5v5"></path></svg>';
      remove.addEventListener("click", () => requestDeletePhoto(photo.path));
      actions.append(copy, remove);
      info.append(name, date, actions);
      card.append(previewButton, info);
      fragment.append(card);
    }
    els.photoGrid.append(fragment);

    const hasPhotos = current.length > 0;
    els.photoGrid.classList.toggle("hidden", !hasPhotos);
    els.libraryEmpty.classList.toggle("hidden", hasPhotos || !state.accessToken);
    if (!hasPhotos) {
      els.libraryEmpty.querySelector("strong").textContent = "Тут поки немає фотографій";
      els.libraryEmpty.querySelector("small").textContent = "Додай перше фото — воно з’явиться тут після обробки.";
    }
    updateLibraryTabSelection();
  }

  function formatDate(value) {
    if (!value) return "";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat(uiLanguage === "en" ? "en-US" : "uk-UA", { day: "2-digit", month: "short", year: "numeric" }).format(date);
  }

  async function copyText(text, successMessage) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(successMessage);
    } catch {
      const temporary = document.createElement("textarea");
      temporary.value = text;
      document.body.append(temporary);
      temporary.select();
      document.execCommand("copy");
      temporary.remove();
      setStatus(successMessage);
    }
  }

  function requestDeletePhoto(path) {
    const photo = state.history.photos.find(item => item.path === path);
    if (!photo || state.busy) return;

    state.pendingDeletePath = path;
    els.deleteConfirmFilename.textContent = photo.name;
    if (typeof els.deleteConfirmDialog.showModal === "function") {
      els.deleteConfirmDialog.showModal();
    } else if (window.confirm(`Видалити фотографію ${photo.name} з Dropbox та зі списку фоторамки?`)) {
      state.pendingDeletePath = null;
      void deletePhoto(path);
    }
  }

  async function confirmDeletePhoto() {
    const path = state.pendingDeletePath;
    if (!path) return;
    state.pendingDeletePath = null;
    els.deleteConfirmDialog.close();
    await deletePhoto(path);
  }

  async function deletePhoto(path) {
    const photo = state.history.photos.find(item => item.path === path);
    if (!photo || state.busy) return;

    state.busy = true;
    els.confirmDeleteButton.disabled = true;
    els.cancelDeleteButton.disabled = true;
    els.confirmDeleteButton.textContent = "Видаляємо…";
    try {
      setStatus("Видаляємо фотографію та оновлюємо списки…", false, true);
      await apiRpc("files/delete_v2", { path });
      state.history.photos = state.history.photos.filter(item => item.path !== path);
      await persistWorkspace();
      setStatus("Фотографію видалено. Списки ESPHome оновлено.");
    } catch (error) {
      setStatus(`Не вдалося видалити фото: ${error.message}`, true, true);
    } finally {
      state.busy = false;
      els.confirmDeleteButton.disabled = false;
      els.cancelDeleteButton.disabled = false;
      els.confirmDeleteButton.textContent = "Видалити фото";
    }
  }

  function setOrientation(orientation) {
    state.currentOrientation = orientation;
    document.querySelectorAll(".orientation-button[data-orientation]").forEach(button => button.classList.toggle("active", button.dataset.orientation === orientation));
    const display = currentDisplay();
    els.targetDimensions.textContent = display ? `${display.width} × ${display.height} px` : "Оберіть дисплей";
    els.targetPaletteNote.textContent = display ? `PNG · Atkinson · ${display.palette}` : "PNG · Atkinson";
    if (state.sourceImage) {
      resetCropGeometry();
      els.editorTitle.textContent = `Кадрування · ${orientation === "portrait" ? "вертикальне" : "горизонтальне"}`;
    }
  }

  function setLibraryOrientation(orientation) {
    state.libraryOrientation = orientation;
    renderLibrary();
  }

  function getRotatedSourceDimensions() {
    if (!state.sourceImage) return { width: 0, height: 0 };
    const swapsDimensions = Math.abs(state.sourceRotation % 180) === 90;
    return swapsDimensions
      ? { width: state.sourceImage.naturalHeight, height: state.sourceImage.naturalWidth }
      : { width: state.sourceImage.naturalWidth, height: state.sourceImage.naturalHeight };
  }

  function resetCropGeometry() {
    if (!state.sourceImage) return;
    const size = cropDimensions();
    const canvas = els.cropCanvas;
    const sourceSize = getRotatedSourceDimensions();
    canvas.width = size.width;
    canvas.height = size.height;
    state.baseScale = Math.max(canvas.width / sourceSize.width, canvas.height / sourceSize.height);
    state.drawScale = state.baseScale * state.zoom;
    state.drawingWidth = sourceSize.width * state.drawScale;
    state.drawingHeight = sourceSize.height * state.drawScale;
    state.offsetX = (canvas.width - state.drawingWidth) / 2;
    state.offsetY = (canvas.height - state.drawingHeight) / 2;
    clampCropOffset();
    renderCrop();
  }

  function clampCropOffset() {
    const canvas = els.cropCanvas;
    state.offsetX = Math.min(0, Math.max(canvas.width - state.drawingWidth, state.offsetX));
    state.offsetY = Math.min(0, Math.max(canvas.height - state.drawingHeight, state.offsetY));
  }

  function renderCrop() {
    if (!state.sourceImage) return;
    const canvas = els.cropCanvas;
    const ctx = canvas.getContext("2d", { alpha: false });
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    const centerX = state.offsetX + state.drawingWidth / 2;
    const centerY = state.offsetY + state.drawingHeight / 2;
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(state.sourceRotation * Math.PI / 180);
    ctx.scale(state.drawScale, state.drawScale);
    ctx.drawImage(state.sourceImage, -state.sourceImage.naturalWidth / 2, -state.sourceImage.naturalHeight / 2);
    ctx.restore();
  }

  function rotateSourcePhoto(direction) {
    if (!state.sourceImage) return;
    state.sourceRotation = (state.sourceRotation + direction + 360) % 360;
    state.zoom = 1;
    resetCropGeometry();
    syncZoomControl();
  }

  async function loadPhoto(file) {
    if (!file) return;
    if (!currentDisplay()) {
      setStatus("Спочатку обери та збережи профіль дисплея.", true);
      els.photoInput.value = "";
      return;
    }
    if (!/^image\/(jpeg|png|webp|bmp)$/i.test(file.type)) {
      setStatus("Формат файлу не підтримується. Використай JPG, PNG або WebP.", true);
      return;
    }
    if (file.size > 30 * 1024 * 1024) {
      setStatus("Файл завеликий. Максимальний розмір для прототипу — 30 МБ.", true);
      return;
    }
    clearStatus();
    cleanupSourceImage();
    state.sourceFile = file;
    state.zoom = 1;
    state.sourceRotation = 0;
    state.processed = false;
    state.sourceObjectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      state.sourceImage = image;
      els.dropZone.classList.add("hidden");
      els.editor.classList.remove("hidden");
      els.processedPanel.classList.add("hidden");
      els.zoomSlider.value = "1";
      els.zoomValue.textContent = "100%";
      setOrientation(state.currentOrientation);
      setStatus(`Завантажено: ${file.name}`);
    };
    image.onerror = () => {
      cleanupSourceImage();
      setStatus("Не вдалося відкрити це зображення.", true);
    };
    image.src = state.sourceObjectUrl;
  }

  function cleanupSourceImage() {
    if (state.sourceObjectUrl) URL.revokeObjectURL(state.sourceObjectUrl);
    state.sourceObjectUrl = null;
    state.sourceImage = null;
    state.sourceFile = null;
    state.sourceRotation = 0;
    state.processed = false;
    state.exportCanvas = null;
  }

  // Compress only the darker tonal range before dithering. RGB channels are
  // scaled equally so the original hue is preserved as much as possible.
  // A strength of 0 leaves the source pixels untouched.
  function applyShadowCompression(imageData, strength = 0) {
    const amount = Math.max(0, Math.min(50, Number(strength) || 0)) / 100;
    if (amount === 0) return imageData;

    const { width, height, data } = imageData;
    const adjusted = new Uint8ClampedArray(data);
    const shadowLimit = 190;

    for (let i = 0; i < adjusted.length; i += 4) {
      const r = adjusted[i];
      const g = adjusted[i + 1];
      const b = adjusted[i + 2];
      const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const shadowWeight = Math.max(0, (shadowLimit - luminance) / shadowLimit);
      const factor = 1 - amount * shadowWeight * shadowWeight;

      adjusted[i] = r * factor;
      adjusted[i + 1] = g * factor;
      adjusted[i + 2] = b * factor;
    }

    return new ImageData(adjusted, width, height);
  }

  function applyAtkinson(imageData, threshold = 120, paletteName = "BWR") {
    const { width, height, data } = imageData;
    const buffer = new Float32Array(data.length);
    for (let i = 0; i < data.length; i += 4) {
      buffer[i] = data[i];
      buffer[i + 1] = data[i + 1];
      buffer[i + 2] = data[i + 2];
      buffer[i + 3] = 255;
    }
    const out = new Uint8ClampedArray(data.length);
    const palette = (PALETTES[paletteName] || PALETTES.BWR).map(color => {
      const hex = color.hex.replace("#", "");
      return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
    });
    const neighbors = [
      [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [0, 2]
    ];
    // Lower slider values discourage white (darker output); higher values favor white (lighter output).
    const whitePenalty = 3 * 510 * (127.5 - threshold);

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const index = (y * width + x) * 4;
        const oldR = Math.max(0, Math.min(255, buffer[index]));
        const oldG = Math.max(0, Math.min(255, buffer[index + 1]));
        const oldB = Math.max(0, Math.min(255, buffer[index + 2]));
        let best = palette[0];
        let bestDistance = Number.POSITIVE_INFINITY;
        for (const color of palette) {
          const dr = oldR - color[0];
          const dg = oldG - color[1];
          const db = oldB - color[2];
          const distance = dr * dr + dg * dg + db * db + (color[0] === 255 && color[1] === 255 && color[2] === 255 ? whitePenalty : 0);
          if (distance < bestDistance) {
            bestDistance = distance;
            best = color;
          }
        }
        out[index] = best[0];
        out[index + 1] = best[1];
        out[index + 2] = best[2];
        out[index + 3] = 255;

        const errorR = (oldR - best[0]) / 8;
        const errorG = (oldG - best[1]) / 8;
        const errorB = (oldB - best[2]) / 8;
        for (const [dx, dy] of neighbors) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          const neighborIndex = (ny * width + nx) * 4;
          buffer[neighborIndex] += errorR;
          buffer[neighborIndex + 1] += errorG;
          buffer[neighborIndex + 2] += errorB;
        }
      }
    }
    return new ImageData(out, width, height);
  }

  function rotateCanvasLeft(sourceCanvas) {
    const rotated = document.createElement("canvas");
    rotated.width = sourceCanvas.height;
    rotated.height = sourceCanvas.width;
    const context = rotated.getContext("2d", { alpha: false });
    context.translate(0, rotated.height);
    context.rotate(-Math.PI / 2);
    context.drawImage(sourceCanvas, 0, 0);
    return rotated;
  }

  function rotateCanvasRight(sourceCanvas) {
    const rotated = document.createElement("canvas");
    rotated.width = sourceCanvas.height;
    rotated.height = sourceCanvas.width;
    const context = rotated.getContext("2d", { alpha: false });
    context.translate(rotated.width, 0);
    context.rotate(Math.PI / 2);
    context.drawImage(sourceCanvas, 0, 0);
    return rotated;
  }

  async function processPhoto() {
    if (!state.sourceImage) return;
    const display = currentDisplay();
    if (!display) {
      setStatus("Спочатку обери та збережи профіль дисплея.", true);
      return;
    }
    try {
      els.processButton.disabled = true;
      els.processButton.textContent = "Обробка…";
      await new Promise(resolve => requestAnimationFrame(resolve));
      renderCrop();
      let sourceCanvas = els.cropCanvas;
      if (state.currentOrientation === "portrait") {
        sourceCanvas = rotateCanvasLeft(els.cropCanvas);
      }
      // The physical panel and every stored PNG always use landscape panel dimensions.
      if (sourceCanvas.width !== display.width || sourceCanvas.height !== display.height) {
        throw new Error(`Невірний розмір результату: ${sourceCanvas.width} × ${sourceCanvas.height}; очікується ${display.width} × ${display.height}.`);
      }
      const sourcePixels = sourceCanvas.getContext("2d", { willReadFrequently: true }).getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
      const shadowAdjustedPixels = applyShadowCompression(sourcePixels, state.shadowStrength);
      const result = applyAtkinson(shadowAdjustedPixels, state.threshold, display.palette);

      // Keep the actual export in the panel's landscape orientation. For a
      // portrait photo, show a clockwise-rotated copy so the preview remains upright.
      const exportCanvas = document.createElement("canvas");
      exportCanvas.width = result.width;
      exportCanvas.height = result.height;
      exportCanvas.getContext("2d").putImageData(result, 0, 0);
      state.exportCanvas = exportCanvas;

      const previewCanvas = state.currentOrientation === "portrait"
        ? rotateCanvasRight(exportCanvas)
        : exportCanvas;
      els.resultCanvas.width = previewCanvas.width;
      els.resultCanvas.height = previewCanvas.height;
      const previewContext = els.resultCanvas.getContext("2d", { alpha: false });
      previewContext.clearRect(0, 0, els.resultCanvas.width, els.resultCanvas.height);
      previewContext.drawImage(previewCanvas, 0, 0);

      state.processed = true;
      els.editor.classList.add("hidden");
      els.processedPanel.classList.remove("hidden");
      setStatus(`Фото підготовлено: ${display.width} × ${display.height} px для E-Paper, палітра ${display.palette}. Перегляд вертикальний, файл для рамки — альбомний.`);
    } catch (error) {
      setStatus(`Помилка обробки зображення: ${error.message}`, true);
    } finally {
      els.processButton.disabled = false;
      els.processButton.innerHTML = 'Обробити фото <span>→</span>';
    }
  }

  function sanitizeFileName(name) {
    const withoutExtension = String(name || "photo").replace(/\.[^.]+$/, "");
    // Keep the original Unicode name (including Ukrainian characters), while removing path separators/control chars.
    const safe = withoutExtension.normalize("NFC")
      .replace(/[\u0000-\u001F\u007F\/\\<>:\"|?*]/g, "-")
      .replace(/\s+/g, "_")
      .replace(/-+/g, "-")
      .replace(/^[.\s-]+|[.\s-]+$/g, "")
      .slice(0, 72);
    return safe || "photo";
  }

  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Браузер не зміг створити PNG.")), "image/png");
    });
  }

  async function saveProcessedPhoto() {
    if (!state.processed || !state.sourceFile || state.busy) return;
    state.busy = true;
    els.saveButton.disabled = true;
    els.saveButton.textContent = "Завантаження у Dropbox…";
    try {
      const target = targetFor(state.currentOrientation);
      if (!state.exportCanvas) throw new Error("Не знайдено підготовлене зображення для експорту. Оброби фото ще раз.");
      const blob = await canvasToBlob(state.exportCanvas);
      const timestamp = new Date().toISOString().replace(/[-:T.Z]/g, "").slice(0, 17);
      const filename = `${sanitizeFileName(state.sourceFile.name)}_${timestamp}.png`;
      const path = `/${target.folder}/${filename}`;
      setStatus(`Завантажуємо ${filename} у Dropbox…`, false, true);
      await apiUpload(path, blob, "add");
      const sharedUrl = await ensureSharedLink(path);
      state.history.photos.push({
        id: path,
        name: filename,
        sourceName: state.sourceFile.name,
        path,
        orientation: state.currentOrientation,
        sharedUrl,
        addedAt: new Date().toISOString()
      });
      await persistWorkspace();
      setLibraryOrientation(state.currentOrientation);
      cleanupSourceImage();
      els.editor.classList.add("hidden");
      els.processedPanel.classList.add("hidden");
      els.dropZone.classList.remove("hidden");
      els.photoInput.value = "";
      setStatus(`Фото збережено. ${target.list} оновлено — посилання готове для ESPHome.`);
    } catch (error) {
      setStatus(`Не вдалося зберегти фото: ${error.message}`, true, true);
    } finally {
      state.busy = false;
      els.saveButton.disabled = false;
      els.saveButton.innerHTML = 'Зберегти у Dropbox <span>↗</span>';
    }
  }

  function resetPhotoFlow() {
    cleanupSourceImage();
    els.photoInput.value = "";
    els.editor.classList.add("hidden");
    els.processedPanel.classList.add("hidden");
    els.dropZone.classList.remove("hidden");
  }

  async function saveDisplayProfile() {
    if (state.busy) return;
    const selected = els.displayProfile.value;
    let nextDisplay;
    if (selected && DEFAULT_PROFILES[selected]) {
      nextDisplay = { profile: selected, ...DEFAULT_PROFILES[selected] };
    } else if (selected === "custom") {
      const width = Number(els.customWidth.value);
      const height = Number(els.customHeight.value);
      const palette = String(els.customPalette.value || "BWR").toUpperCase();
      if (!Number.isInteger(width) || !Number.isInteger(height) || width < 100 || height < 100 || width > 3000 || height > 3000 || !PALETTES[palette]) {
        setStatus("Перевір ширину, висоту та палітру власного профілю.", true);
        return;
      }
      nextDisplay = { profile: "custom", width, height, palette };
    } else {
      setStatus("Обери модель дисплея перед збереженням.", true);
      return;
    }

    const previous = state.display;
    state.display = nextDisplay;
    try {
      state.busy = true;
      els.saveDisplayProfile.disabled = true;
      els.saveDisplayProfile.textContent = "Збереження…";
      if (state.sourceImage) resetCropGeometry();
      await persistWorkspace();
      if (!previous || String(previous.palette).toUpperCase() !== String(nextDisplay.palette).toUpperCase()) {
        applyProcessingDefaults(nextDisplay);
      }
      setViewMode("workspace");
      setStatus(`Профіль ${nextDisplay.palette} ${nextDisplay.width} × ${nextDisplay.height} збережено. config.json оновлено.`);
    } catch (error) {
      state.display = previous;
      renderDisplaySettings();
      setStatus(`Не вдалося зберегти профіль: ${error.message}`, true, true);
    } finally {
      state.busy = false;
      els.saveDisplayProfile.disabled = false;
      els.saveDisplayProfile.textContent = "Зберегти профіль";
      renderAll();
    }
  }

  function bindEvents() {
    document.querySelectorAll("[data-language]").forEach(button => {
      button.addEventListener("click", () => {
        applyLanguage(button.dataset.language);
        setAccountMenuOpen(false);
      });
    });
    els.loginButton.addEventListener("click", beginOAuth);
    els.accountMenuButton.addEventListener("click", () => {
      setAccountMenuOpen(els.accountMenu.classList.contains("hidden"));
    });
    els.logoutButton.addEventListener("click", () => {
      setAccountMenuOpen(false);
      logout();
    });
    els.profileSettingsButton.addEventListener("click", () => {
      setAccountMenuOpen(false);
      setProfileSettingsOpen(state.viewMode !== "profile");
    });
    els.profileBackButton.addEventListener("click", () => setProfileSettingsOpen(false));
    document.addEventListener("pointerdown", event => {
      if (!event.target.closest(".account-area")) setAccountMenuOpen(false);
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !els.accountMenu.classList.contains("hidden")) {
        setAccountMenuOpen(false);
        els.accountMenuButton.focus();
      }
    });
    document.querySelectorAll(".workspace-nav-button").forEach(button => {
      button.addEventListener("click", () => setWorkspaceSection(button.dataset.workspace));
    });
    els.retryBootstrapButton.addEventListener("click", bootApplication);
    els.closePhotoPreviewButton.addEventListener("click", () => els.photoPreviewDialog.close());
    els.cancelDeleteButton.addEventListener("click", () => els.deleteConfirmDialog.close());
    els.confirmDeleteButton.addEventListener("click", confirmDeletePhoto);
    els.deleteConfirmDialog.addEventListener("click", event => {
      if (event.target === els.deleteConfirmDialog) els.deleteConfirmDialog.close();
    });
    els.deleteConfirmDialog.addEventListener("close", () => {
      state.pendingDeletePath = null;
    });
    els.previousPhotoButton.addEventListener("click", () => navigatePhotoPreview(-1));
    els.nextPhotoButton.addEventListener("click", () => navigatePhotoPreview(1));

    let previewGestureStart = null;
    els.photoPreviewStage.addEventListener("pointerdown", event => {
      if (event.target.closest(".photo-preview-nav") || (event.pointerType === "mouse" && event.button !== 0)) return;
      previewGestureStart = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
      try { els.photoPreviewStage.setPointerCapture(event.pointerId); } catch { /* Pointer capture is optional. */ }
    });
    els.photoPreviewStage.addEventListener("pointerup", event => {
      if (!previewGestureStart || previewGestureStart.pointerId !== event.pointerId) return;
      const deltaX = event.clientX - previewGestureStart.x;
      const deltaY = event.clientY - previewGestureStart.y;
      previewGestureStart = null;
      if (Math.abs(deltaX) >= 48 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
        navigatePhotoPreview(deltaX < 0 ? 1 : -1);
      }
    });
    els.photoPreviewStage.addEventListener("pointercancel", () => { previewGestureStart = null; });
    const refitOpenPhotoPreview = () => {
      if (!els.photoPreviewDialog.open || !els.photoPreviewImage.complete) return;
      const photo = state.previewItems[state.previewIndex];
      if (photo) requestAnimationFrame(() => fitPhotoPreviewImage(photo));
    };
    window.addEventListener("resize", () => {
      updateWorkspaceSection();
      refitOpenPhotoPreview();
    });
    window.visualViewport?.addEventListener("resize", refitOpenPhotoPreview);
    document.addEventListener("keydown", event => {
      if (!els.photoPreviewDialog.open) return;
      if (event.key === "ArrowLeft") {
        event.preventDefault();
        navigatePhotoPreview(-1);
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        navigatePhotoPreview(1);
      }
    });

    els.photoPreviewDialog.addEventListener("click", event => {
      // A click on the dialog backdrop (outside the preview card) closes it.
      if (event.target === els.photoPreviewDialog) els.photoPreviewDialog.close();
    });
    els.photoPreviewDialog.addEventListener("close", () => {
      els.photoPreviewImage.removeAttribute("src");
      els.photoPreviewImage.onerror = null;
      els.photoPreviewImage.onload = null;
      els.photoPreviewImage.classList.remove("is-rotated");
      els.photoPreviewImage.style.width = "";
      els.photoPreviewImage.style.height = "";
      state.previewItems = [];
      state.previewIndex = -1;
    });
    els.photoInput.addEventListener("change", event => loadPhoto(event.target.files && event.target.files[0]));
    document.querySelectorAll(".orientation-button[data-orientation]").forEach(button => button.addEventListener("click", () => setOrientation(button.dataset.orientation)));
    document.querySelectorAll(".library-tab").forEach(button => button.addEventListener("click", () => setLibraryOrientation(button.dataset.library)));

    els.displayProfile.addEventListener("change", () => {
      els.customProfileFields.classList.toggle("hidden", els.displayProfile.value !== "custom");
      if (els.displayProfile.value && DEFAULT_PROFILES[els.displayProfile.value]) {
        const preset = DEFAULT_PROFILES[els.displayProfile.value];
        els.profileSummary.textContent = `${preset.palette} · ${preset.width} × ${preset.height} px · ${PALETTES[preset.palette].length} кольори. Натисни «Зберегти профіль».`;
      } else if (els.displayProfile.value === "custom") {
        els.profileSummary.textContent = "Вкажи роздільність панелі та одну з доступних палітр.";
      }
    });
    els.saveDisplayProfile.addEventListener("click", saveDisplayProfile);

    els.zoomSlider.addEventListener("input", () => {
      setZoomAt(Number(els.zoomSlider.value), els.cropCanvas.width / 2, els.cropCanvas.height / 2);
    });
    els.thresholdSlider.addEventListener("input", () => {
      state.threshold = Number(els.thresholdSlider.value);
      els.thresholdValue.textContent = String(state.threshold);
    });
    els.shadowSlider.addEventListener("input", () => {
      state.shadowStrength = Number(els.shadowSlider.value);
      els.shadowValue.textContent = `${state.shadowStrength}%`;
    });
    els.resetZoomButton.addEventListener("click", resetZoomToDefault);
    els.resetThresholdButton.addEventListener("click", resetThresholdToDefault);
    els.resetShadowButton.addEventListener("click", resetShadowToDefault);
    els.processButton.addEventListener("click", processPhoto);
    els.saveButton.addEventListener("click", saveProcessedPhoto);
    els.cancelPhotoButton.addEventListener("click", resetPhotoFlow);
    els.startOverButton.addEventListener("click", resetPhotoFlow);
    els.rotatePhotoLeftButton.addEventListener("click", () => rotateSourcePhoto(-90));
    els.rotatePhotoRightButton.addEventListener("click", () => rotateSourcePhoto(90));
    els.editAgainButton.addEventListener("click", () => {
      if (!state.sourceImage) return;
      els.processedPanel.classList.add("hidden");
      els.editor.classList.remove("hidden");
    });
    els.copyConfigUrl.addEventListener("click", () => {
      if (state.configUrl) copyText(directDownloadUrl(state.configUrl), "URL config.json скопійовано.");
      else setStatus("Спочатку збережи профіль дисплея.", true);
    });

    ["dragenter", "dragover"].forEach(type => els.dropZone.addEventListener(type, event => {
      event.preventDefault();
      els.dropZone.classList.add("dragover");
    }));
    ["dragleave", "drop"].forEach(type => els.dropZone.addEventListener(type, event => {
      event.preventDefault();
      els.dropZone.classList.remove("dragover");
    }));
    els.dropZone.addEventListener("drop", event => {
      const file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) loadPhoto(file);
    });

    // Pointer Events provide mouse drag, one-finger pan and two-finger pinch-to-zoom.
    const activePointers = new Map();
    let gesture = null;
    const pointFor = event => {
      const rect = els.cropCanvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * (els.cropCanvas.width / rect.width),
        y: (event.clientY - rect.top) * (els.cropCanvas.height / rect.height)
      };
    };
    const pointerPair = () => [...activePointers.values()].slice(0, 2);
    const beginGesture = () => {
      if (activePointers.size >= 2) {
        const [a, b] = pointerPair();
        const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        gesture = {
          type: "pinch",
          startDistance: Math.max(1, Math.hypot(dx, dy)),
          startZoom: state.zoom,
          anchorImageX: (center.x - state.offsetX) / state.drawScale,
          anchorImageY: (center.y - state.offsetY) / state.drawScale
        };
      } else if (activePointers.size === 1) {
        const [pointer] = pointerPair();
        gesture = { type: "drag", pointerId: pointer.id, lastX: pointer.x, lastY: pointer.y };
      } else {
        gesture = null;
      }
    };
    const updatePinch = () => {
      const [a, b] = pointerPair();
      const centerX = (a.x + b.x) / 2;
      const centerY = (a.y + b.y) / 2;
      const distance = Math.max(1, Math.hypot(b.x - a.x, b.y - a.y));
      const nextZoom = Math.max(1, Math.min(3, gesture.startZoom * distance / gesture.startDistance));
      state.zoom = nextZoom;
      state.drawScale = state.baseScale * state.zoom;
      const sourceSize = getRotatedSourceDimensions();
      state.drawingWidth = sourceSize.width * state.drawScale;
      state.drawingHeight = sourceSize.height * state.drawScale;
      state.offsetX = centerX - gesture.anchorImageX * state.drawScale;
      state.offsetY = centerY - gesture.anchorImageY * state.drawScale;
      clampCropOffset();
      syncZoomControl();
      renderCrop();
    };

    els.cropCanvas.addEventListener("pointerdown", event => {
      if (!state.sourceImage) return;
      event.preventDefault();
      const point = pointFor(event);
      activePointers.set(event.pointerId, { id: event.pointerId, ...point });
      els.cropCanvas.setPointerCapture(event.pointerId);
      beginGesture();
    });
    els.cropCanvas.addEventListener("pointermove", event => {
      if (!activePointers.has(event.pointerId)) return;
      const point = pointFor(event);
      activePointers.set(event.pointerId, { id: event.pointerId, ...point });
      if (activePointers.size >= 2 && gesture && gesture.type === "pinch") {
        updatePinch();
      } else if (activePointers.size === 1 && gesture && gesture.type === "drag") {
        const dx = point.x - gesture.lastX;
        const dy = point.y - gesture.lastY;
        gesture.lastX = point.x;
        gesture.lastY = point.y;
        state.offsetX += dx;
        state.offsetY += dy;
        clampCropOffset();
        renderCrop();
      }
    });
    const finishPointer = event => {
      activePointers.delete(event.pointerId);
      beginGesture();
    };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => els.cropCanvas.addEventListener(type, finishPointer));
    els.cropCanvas.addEventListener("wheel", event => {
      if (!state.sourceImage) return;
      event.preventDefault();
      const point = pointFor(event);
      setZoomAt(state.zoom * Math.exp(-event.deltaY * 0.001), point.x, point.y);
    }, { passive: false });
  }

  function syncZoomControl() {
    els.zoomSlider.value = String(state.zoom);
    els.zoomValue.textContent = `${Math.round(state.zoom * 100)}%`;
  }

  function setZoomAt(value, anchorX, anchorY) {
    if (!state.sourceImage) {
      state.zoom = Math.max(1, Math.min(3, Number(value) || 1));
      syncZoomControl();
      return;
    }
    const nextZoom = Math.max(1, Math.min(3, Number(value) || 1));
    const imageX = (anchorX - state.offsetX) / state.drawScale;
    const imageY = (anchorY - state.offsetY) / state.drawScale;
    state.zoom = nextZoom;
    state.drawScale = state.baseScale * state.zoom;
    const sourceSize = getRotatedSourceDimensions();
    state.drawingWidth = sourceSize.width * state.drawScale;
    state.drawingHeight = sourceSize.height * state.drawScale;
    state.offsetX = anchorX - imageX * state.drawScale;
    state.offsetY = anchorY - imageY * state.drawScale;
    clampCropOffset();
    syncZoomControl();
    renderCrop();
  }

  function showPwaUpdateBanner(registration) {
    const waiting = registration && registration.waiting;
    if (!waiting || !navigator.serviceWorker.controller) return;
    waitingServiceWorker = waiting;
    els.pwaUpdateBanner?.classList.remove("hidden");
  }

  async function registerPwaServiceWorker() {
    if (!("serviceWorker" in navigator)) return;

    try {
      serviceWorkerRegistration = await navigator.serviceWorker.register("./sw.js");
      showPwaUpdateBanner(serviceWorkerRegistration);

      serviceWorkerRegistration.addEventListener("updatefound", () => {
        const installing = serviceWorkerRegistration.installing;
        if (!installing) return;
        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            showPwaUpdateBanner(serviceWorkerRegistration);
          }
        });
      });

      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if (reloadAfterPwaUpdate) window.location.reload();
      });

      // Ask the browser to check for a new service worker on each app launch.
      serviceWorkerRegistration.update().catch(() => undefined);
    } catch (error) {
      // The site remains fully usable in the browser even if PWA caching is unavailable.
      console.warn("Service Worker registration failed:", error);
    }
  }

  function bindPwaUpdateEvents() {
    els.applyPwaUpdateButton?.addEventListener("click", () => {
      if (!waitingServiceWorker) {
        serviceWorkerRegistration?.update().catch(() => undefined);
        return;
      }
      reloadAfterPwaUpdate = true;
      waitingServiceWorker.postMessage({ type: "SKIP_WAITING" });
      els.applyPwaUpdateButton.disabled = true;
      els.applyPwaUpdateButton.textContent = "Оновлюємо…";
    });

    els.dismissPwaUpdateButton?.addEventListener("click", () => {
      els.pwaUpdateBanner.classList.add("hidden");
    });
  }

  function isLocalDevelopment() {
    return ["localhost", "127.0.0.1"].includes(window.location.hostname);
  }

  async function disablePwaForLocalDevelopment() {
    if (!("serviceWorker" in navigator)) return false;

    const reloadGuardKey = "epaper_manager_local_sw_cleanup_reload";
    try {
      const registrations = await navigator.serviceWorker.getRegistrations();
      const appBasePath = new URL("./", window.location.href).pathname;
      const appRegistrations = registrations.filter(registration => {
        const scope = new URL(registration.scope);
        return scope.origin === window.location.origin
          && (scope.pathname === appBasePath || scope.pathname.startsWith(appBasePath));
      });
      const hadController = Boolean(navigator.serviceWorker.controller);
      const hadAppRegistration = appRegistrations.length > 0;

      await Promise.all(appRegistrations.map(registration => registration.unregister()));

      // Remove only this application's caches; leave other localhost projects untouched.
      const cacheNames = await caches.keys();
      await Promise.all(cacheNames
        .filter(name => name.startsWith("epaper-manager-shell-"))
        .map(name => caches.delete(name)));

      // A page already controlled by a worker stays controlled until navigation.
      // Reload once after unregistering so OAuth starts in a worker-free page.
      if (hadController || hadAppRegistration) {
        if (sessionStorage.getItem(reloadGuardKey) !== "1") {
          sessionStorage.setItem(reloadGuardKey, "1");
          window.location.reload();
          return true;
        }
      } else {
        sessionStorage.removeItem(reloadGuardKey);
      }
    } catch (error) {
      console.warn("Could not disable the Service Worker for local development:", error);
    }

    return false;
  }

  async function init() {
    startLocalization();
    bindEvents();

    if (isLocalDevelopment()) {
      // Local Dropbox OAuth must not be intercepted by a stale PWA worker.
      // Any previously registered worker and only this app's caches are removed automatically.
      const reloadStarted = await disablePwaForLocalDevelopment();
      if (reloadStarted) return;
    } else {
      bindPwaUpdateEvents();
      registerPwaServiceWorker();
    }

    renderDisplaySettings();
    syncProcessingControls();
    renderConfigUrl();
    setOrientation("landscape");
    if (!isConfigured()) {
      els.configWarning.classList.remove("hidden");
      els.loginButton.disabled = true;
      els.loginButton.title = "Налаштуй Dropbox App Key у config.js";
    }

    const handledCallback = await finishOAuthFromRedirect();
    if (handledCallback) return;
    if (restoreToken()) {
      await bootApplication();
    } else {
      showLogin();
    }
  }

  init().catch(error => showLogin(`Неочікувана помилка: ${error.message}`));
})();
