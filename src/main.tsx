import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./lib/i18n"; // Initialize i18n before app renders
import { initPostHog } from "./lib/analytics";
import { initAllPerformanceMonitoring } from "./lib/performance";
import { logger } from "./lib/logger";
import { applyTheme, getStoredThemeMode } from "./lib/theme";
import { initializeAccessibility } from "./components/AccessibilitySettings";

// Apply the persisted theme before first paint to avoid a flash of the wrong theme.
applyTheme(getStoredThemeMode());

// Apply saved + system accessibility preferences (high contrast, reduced motion, etc.)
try {
  initializeAccessibility();
} catch (error) {
  logger.error('Failed to initialize accessibility preferences', error);
}

// Initialize analytics and monitoring (with error handling)
try {
  initPostHog();
} catch (error) {
  console.error('Failed to initialize analytics:', error);
}

if (import.meta.env.VITE_SENTRY_DSN) {
  import('./lib/monitoring').then(({ initSentry }) => initSentry()).catch((error) => logger.error('Failed to initialize error monitoring', error));
}

try {
  initAllPerformanceMonitoring();
} catch (error) {
  logger.error('Failed to initialize performance monitoring', error);
}

createRoot(document.getElementById("root")!).render(<App />);

// The desktop and Android apps ship their files themselves.
const packaged = /Electron/.test(navigator.userAgent) || 'Capacitor' in window;
if (import.meta.env.PROD && !packaged && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((error) => logger.error('Service worker registration failed', error));
  });
}
