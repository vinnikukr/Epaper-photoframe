# E-Paper Manager

A static web app for preparing photos for E-Paper photo frames and managing them through Dropbox. The site can be hosted on GitHub Pages; no separate server or custom database is required.

The interface, cropping, and Atkinson dithering run directly in the browser. Each user signs in to their own Dropbox account, so photos, history, and frame configuration are stored separately in that user's App Folder.

## Features

- One Dropbox App Key shared by all users; each user signs in to their own account using OAuth 2.0 Authorization Code + PKCE.
- Isolated storage for each user in their Dropbox App Folder.
- Display profiles for BWR 880 × 528, BWRY 800 × 480, and custom dimensions with a choice of supported palette.
- Landscape photos are stored at the panel's native resolution.
- Portrait photos are cropped in portrait orientation, automatically rotated 90° counter-clockwise, and stored at the panel's native landscape resolution.
- Portrait photos are displayed upright in the library. This is only a display-time rotation; the PNG stored in Dropbox remains prepared for the frame.
- Crop control with a mouse or touch, slider zoom, pinch-to-zoom, and mouse wheel support.
- Atkinson threshold with “Darker” and “Lighter” labels; BWR and BWRY palettes.
- Full-size photo preview with navigation buttons, keyboard controls, and swipe gestures.
- Uploading and deleting photos in Dropbox, and updating the lists and `history.json`.
- One permanent `config.json` URL for ESPHome. The `landscape_list.txt` and `portrait_list.txt` files can be updated without reflashing the frame.
- PWA support: add to the Android or iPhone home screen, launch in a standalone window, cache the application shell, and receive controlled updates.

## 1. Create a Dropbox App

The Dropbox App is created once by the project owner. All users use the same App Key, but each user authorizes access to their own Dropbox account.

1. Open the [Dropbox App Console](https://www.dropbox.com/developers/apps) and create an app.
2. Select **Scoped access**.
3. For file access, choose **App folder**, not Full Dropbox.
4. Name the app `E-Paper Manager` (or use another name; Dropbox will create the App Folder with that name).
5. On the **Permissions** tab, enable these scopes:
   - `account_info.read`
   - `files.metadata.read`
   - `files.content.read`
   - `files.content.write`
   - `sharing.read`
   - `sharing.write`
6. On the **Settings** tab, copy the **App Key** and enable **Allow public clients** for PKCE.
7. After publishing the site on GitHub Pages, add its Redirect URI. For local testing, you can also add `http://localhost:8080/`.
8. If other people need to use the app, enable **Enable additional users** in the **Development users** section on the **Settings** tab. Otherwise, other Dropbox accounts will not be able to authorize the app.

Only the public App Key needs to be specified in `config.js`:

```js
window.EPAPER_CONFIG = {
  DROPBOX_APP_KEY: "YOUR_DROPBOX_APP_KEY",
  DROPBOX_REDIRECT_URI: ""
};
```

`DROPBOX_REDIRECT_URI` can be left empty: the app uses the current page URL. This URL must exactly match the Redirect URI registered in the Dropbox App.

**The App Key is a public application identifier and can be stored on GitHub. Never add the App Secret, access token, refresh token, or user passwords to the repository.** The app uses PKCE and does not need an App Secret in JavaScript.

## 2. Publish on GitHub Pages

The local project folder is named `epaper-manager`. For publishing, it is easiest to upload the **contents of this folder** directly to the root of your GitHub repository. This keeps the site URL shorter and makes it easier to enter the correct URL in Dropbox.

1. Create a new GitHub repository, for example `epaper-manager`.
2. Upload all files and folders from `epaper-manager` (`index.html`, `app.js`, `styles.css`, `config.js`, configuration examples, YAML files, and so on) to the repository. Important: `index.html` must be in the repository root, not inside another nested folder.
3. Open the repository on GitHub and go to **Settings → Pages**.
4. Under **Build and deployment**, set:
   - **Source:** `Deploy from a branch`;
   - **Branch:** `main`;
   - **Folder:** `/ (root)`.
5. Click **Save**. GitHub will save the settings and publish the site. Once publishing is complete, the site URL will appear on the same page. A project repository URL usually has this format: `https://USERNAME.github.io/REPOSITORY/`.
6. Copy the full site URL. Open **Dropbox App Console → your app → Settings → OAuth 2 → Redirect URIs** and add that URL **exactly**, including the repository name and the trailing `/`.
7. Make sure your App Key is set in `config.js`, commit the changes, and open the published site.
8. Click **“Sign in with Dropbox”** and grant the app access to its App Folder.

After that, you can share the same site URL with other users. They do not need access to GitHub or their own Dropbox App: each user simply signs in to their own Dropbox account using the button on the site.

### Run locally for testing

OAuth works over HTTPS or on `localhost`. In PowerShell:

```powershell
cd path\to\epaper-manager
py -m http.server 8080
```

Open `http://localhost:8080/`. This URL must also be added to Dropbox App → OAuth 2 → Redirect URIs in advance.

## 3. Display Profile and Dropbox Structure

When you sign in for the first time, the app will ask you to configure the display. Choose a preset profile or enter a custom width, height, and palette, then click **“Save profile”**. The site will create `config.json` and show the link for ESPHome.

After the initial setup, the main page contains the photo upload area and library. You can open the display settings and the `config.json` link later using the **“Profile”** button in the top bar.

### Built-in profiles

| Profile | PNG resolution | Palette |
|---|---:|---|
| BWR | 880 × 528 | Black, white, red |
| BWRY | 800 × 480 | Black, white, red, yellow |
| Custom | User-defined | BWR or BWRY |

The dimensions in a profile represent the display's physical resolution in landscape orientation. For a portrait photo, the crop area is rotated to portrait orientation (for example, 528 × 880), but after processing the image is rotated **90° counter-clockwise**. Therefore, the final PNG has the same landscape panel dimensions for both landscape and portrait source photos.

In the library, portrait images are automatically rotated **90° clockwise** for convenient viewing only. The PNG file in Dropbox is not modified.

### Dropbox structure

Each Dropbox account gets its own independent structure:

```text
Dropbox/
└── Apps/
    └── E-Paper Manager/
        ├── Landscape/
        ├── Portrait/
        ├── landscape_list.txt
        ├── portrait_list.txt
        ├── config.json
        └── history.json
```

- `Landscape/` — processed landscape PNG files.
- `Portrait/` — portrait photos rotated into the format required by the E-Paper panel.
- `landscape_list.txt` and `portrait_list.txt` — one direct PNG URL per line.
- `config.json` — the display profile and the URLs of both lists used by ESPHome.
- `history.json` — photo metadata used by the web app.

Example `config.json` for BWR 880 × 528:

```json
{
  "version": 1,
  "display": {
    "profile": "bwr-880x528",
    "width": 880,
    "height": 528,
    "palette": "BWR"
  },
  "landscape": "https://www.dropbox.com/.../landscape_list.txt?dl=1",
  "portrait": "https://www.dropbox.com/.../portrait_list.txt?dl=1"
}
```

For BWRY, the `display` object will contain `width: 800`, `height: 480`, and `palette: "BWRY"`. Examples are available in `config.example.json` and `config-bwry.example.json`.

When a photo is added or deleted, the site updates the relevant list and `history.json`, and also overwrites `config.json` at the same Dropbox path. This keeps the `config.json` URL unchanged even when the contents of the lists change.

## 4. ESPHome: Connect to config.json

For each photo frame, you only need to copy the URL of its `config.json` into the corresponding firmware once. Make sure the URL belongs to the Dropbox account associated with that frame.

1. Sign in to the appropriate Dropbox account on the E-Paper Manager site.
2. Open **“Profile”** and copy the `config.json` link.
3. In your YAML file, find the substitution near the beginning:

```yaml
substitutions:
  frame_config_url: "PASTE_THIS_FRAME_CONFIG_JSON_URL_HERE"
```

4. Replace the placeholder with the copied URL.
5. Build and flash the corresponding ESPHome configuration.

When the ESP32 wakes up, it downloads `config.json`, selects `landscape` or `portrait` according to the current `list_type`, and then downloads the relevant list. You can change the list URLs later through the app without reflashing the frame.

The current photo frame behavior remains as follows:

- Wakes up on a timer every 12 hours.
- The **Wake up** button can trigger a manual wake-up.
- The **Orientation** button switches between the landscape and portrait lists. To switch the list orientation, hold the Orientation button and press Wake up without releasing Orientation.
- Selects a random photo without repeating one until all entries in the current list have been viewed.
- Downloads the PNG, updates the display, and returns to Deep Sleep.

### Choose the E-Paper display model

Choose the physical display model and driver in your own YAML according to the ESPHome documentation: [ePaper SPI Display (`epaper_spi`)](https://esphome.io/components/display/epaper_spi/).

The following models have been tested in my builds:

| ESPHome model | Panel / profile | Notes |
|---|---|---|
| `Waveshare-7.5in-HD-B` | BWR, 880 × 528 | 7.5” HD (B), SSD1677 controller |
| `Waveshare-7.5in-H` | BWRY, 800 × 480 | Second tested panel; check BUSY and other pin settings against the current documentation |

**Important:** `config.json` defines the size and palette of the PNG prepared by the web app. It does not switch the physical driver, controller, or GPIO settings in ESPHome. If you change the panel model or driver board, update the hardware `display:` block in your YAML accordingly.

The `esphome_config` folder contains example files (YAML and images for error and no-internet screens) for each display.

## 5. Hardware and Wiring

### General power and display layout

```text
Battery + BMS
      │
      ▼
   TP5000
      │
      ▼
  Booster → 5V  (a stable 5V supply is required for the ESP32 WROVER E)
      │
      ▼
    ESP32 WROVER E
      │  SPI + control pins
      ▼
  E-Paper driver
  (DESPI-C02 or Universal Waveshare Driver HAT)
      │
      ▼
   E-Paper display
```

### DESPI-C02 (or Waveshare Driver HAT) → ESP32 WROVER E

This table matches my wiring. Wire colors are included as a personal assembly reference.

| DESPI-C02 / E-Ink | ESP32 WROVER E | Wire color (for Waveshare Driver HAT, if used) |
|---|---|---|
| VCC | 3.3V | Red |
| GND | PIN 1 (GND) | Black |
| SDI | GPIO23 | Blue |
| SCK | GPIO18 | Yellow |
| CS | GPIO5 | Orange |
| D/C | GPIO27 | Green |
| RES | GPIO26 | White |
| BUSY | GPIO25 | Purple |
| PWR | GPIO19 | Brown (this pin is available only on the Waveshare Driver HAT) |

Universal Waveshare Driver HAT: when using this board, the display power must also be controlled via its PWR pin (GPIO19). The corresponding epaper_power GPIO switch and its calls are already included in the YAML examples. This block is not required when using other driver boards.

### Buttons

- **Wake up:** GPIO0. The button connects GPIO0 to GND. For pull-up, you can use an external 10 kΩ resistor between GPIO0 and 3.3V or `mode: INPUT_PULLUP` in ESPHome.
- **Orientation:** GPIO13. Pressing it switches the list between `landscape_list.txt` and `portrait_list.txt`.
- **Shared button GND:** PIN 7 (GND) in my build (yellow wire with a black stripe).

### ESP32 WROVER E power

In my setup:

- 5V — PIN 19;
- GND — PIN 14 (GND).

Before connecting anything, verify the physical pinout of your specific ESP32 WROVER E board and connector. Do not apply 5V to a GPIO pin.

### Panel dimensions from my measurements

For the panel I measured:

- Outline dimensions: **170.2 × 111.2 mm**.
- Active area: **163.24 × 97.94 mm**.
- Panel thickness: approximately **1.0–1.25 mm**.

Do not automatically apply these dimensions to other 7.5” panels. Check the datasheet for the exact model you are using.

## 6. ESPHome Docker Commands and Manual Flashing

Run the commands below inside the ESPHome environment/container, where the CLI is available and the YAML file is located at `/config/epaper-frame.yaml`.

Clean previous build artifacts:

```bash
esphome clean /config/epaper-frame.yaml
```

Compile:

```bash
esphome compile /config/epaper-frame.yaml
```

Upload firmware to a device on the network:

```bash
esphome upload /config/epaper-frame.yaml --device 192.168.1.123
```

Or compile and upload in one command:

```bash
esphome run /config/epaper-frame.yaml --device 192.168.1.123
```

For manual USB flashing, you can use [ESPHome Web](https://web.esphome.io/). You need a browser with Web Serial support and a compatible USB cable. The first flash must be performed over USB using the `firmware.factory.bin` file:

```text
<ESPHome config directory>/
└── .esphome/
    └── build/
        └── epaper-frame/
            └── .pioenvs/
                └── epaper-frame/
                    └── firmware.factory.bin
```

### Wi-Fi secrets

In the example YAML, Wi-Fi credentials are stored using `!secret`. Copy `secrets.yaml.example` to `secrets.yaml` in your local ESPHome config directory and fill in your local values. Do not add `secrets.yaml` to GitHub.

## 7. PWA — Install on a Phone

E-Paper Manager supports installation as a Progressive Web App (PWA). Once the site is published over HTTPS, you can add it to your phone's home screen and launch it in a standalone window without the usual browser address bar.

### Android

1. Open the published site in Chrome.
2. Open the Chrome menu (⋮) and select **“Install app”** or **“Add to Home screen”**.
3. Confirm the installation. The **E-Paper** icon will appear among your apps.

### iPhone and iPad

1. Open the site in **Safari**. Installation may not be available in other iOS browsers.
2. Tap **Share**.
3. Select **Add to Home Screen**.
4. Enable **Open as Web App**, if this option is available.
5. Change the name if needed and tap **Add**.

Installation uses the browser's standard features; E-Paper Manager does not have a separate install button in its interface.

### Offline functionality

The Service Worker caches the static application shell: HTML, CSS, JavaScript, the manifest, and icons. `config.js` is loaded using the network strategy from its current local file because it contains the Dropbox App Key. This means the interface can open without an internet connection, but Dropbox configuration requires network access.

The Dropbox API, authorization, photo uploads/deletions, library synchronization, and public Dropbox files require an internet connection. Dropbox responses, OAuth callback URLs, tokens, user configuration, and photos are **not cached** by the Service Worker.

### App updates

When the app starts, the browser checks for a new Service Worker version. If an update is ready, E-Paper Manager displays an **“An update is available”** message. Click **“Update”** to activate it and reload the app. If you postpone the update, the currently open session continues to use the previous version.

When releasing a new version of the static files, increase the cache version in `CACHE_NAME` in `sw.js` (for example, `epaper-manager-shell-v2`). This makes the browser create a new cache, and the old cache is deleted after the update is activated.

### PWA files

- `manifest.webmanifest` — app name, short name, icons, colors, and standalone mode.
- `sw.js` — static shell caching and controlled updates.
- `icons/` — 192×192 and 512×512 icons, maskable icons, Apple Touch Icon, and favicon.

PWA does not require a separate server or changes to Dropbox OAuth PKCE. The site must be available over HTTPS to be installed (GitHub Pages provides this).

### Local development

The Service Worker is intentionally disabled on `localhost`. This allows Dropbox OAuth testing without the PWA cache interfering with redirects to the Redirect URI. If a Service Worker was previously registered for this app on localhost, the app automatically unregisters it, deletes only caches with the `epaper-manager-shell-` prefix, and reloads the page once. On GitHub Pages, the Service Worker is registered normally.

## 8. Security and Limitations

- The App Key is a public application identifier and can be stored in `config.js` in a public GitHub repository.
- The App Secret, OAuth tokens, and user passwords must never be committed to the repository.
- OAuth PKCE is used without an App Secret in the browser. The current session token is stored in `sessionStorage`.
- The site can access only the App Folder of the Dropbox account that authorized it.
- PNG files, `config.json`, and list files use shared links that are readable without OAuth. Anyone with the corresponding link can access the file. ESPHome requires these links to allow anonymous downloads.
- Photos are processed locally in the browser; the originals are not sent to a third-party processing service.
- Before using the app with real frames, test OAuth, the Dropbox API, compatibility with the specific panel, and the ESPHome YAML in your own environment.
