// Public Dropbox App Key (client_id). It is expected to be visible in GitHub Pages.
// NEVER put an App Secret, access token, refresh token, or user password in this file.
window.EPAPER_CONFIG = {
  DROPBOX_APP_KEY: "ptqmc7zkopct752",

  // Leave blank to use the current page URL. Register that exact URL as an OAuth redirect URI.
  DROPBOX_REDIRECT_URI: "",

  APP_FOLDER_LABEL: "E-Paper Manager",
  CONFIG_PATH: "/config.json",
  HISTORY_PATH: "/history.json",

  // Dropbox App Folder subfolders and list filenames are the same for every account.
  TARGETS: {
    horizontal: { folder: "Horizontal", list: "list_horizontal.txt" },
    vertical:   { folder: "Vertical",   list: "list_vertical.txt" }
  },

  // Built-in display presets. More presets can be added here without changing the crop pipeline.
  DISPLAY_PROFILES: {
    "bwr-880x528": { name: "BWR · 880 × 528", width: 880, height: 528, palette: "BWR" },
    "bwry-800x480": { name: "BWRY · 800 × 480", width: 800, height: 480, palette: "BWRY" }
  },

  PALETTES: {
    BWR: [
      { name: "Чорний", hex: "#000000" },
      { name: "Білий",  hex: "#FFFFFF" },
      { name: "Червоний", hex: "#FF0000" }
    ],
    BWRY: [
      { name: "Чорний", hex: "#000000" },
      { name: "Білий",  hex: "#FFFFFF" },
      { name: "Червоний", hex: "#FF0000" },
      { name: "Жовтий", hex: "#FFFF00" }
    ]
  }
};
