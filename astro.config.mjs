import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";

// https://astro.build/config
export default defineConfig({
  // ⚠️ PREVIEW config — review deploy on GitHub Pages (subpath).
  // At launch: set `site` to https://www.elizabetharmstrongtherapy.com, set `base` back to '/', remove the
  // noindex meta in BaseLayout, restore public/robots.txt to Allow, and swap WEB3FORMS_KEY in
  // contact.astro for Elizabeth's own key.
  // `site` + `base` drive canonical links, Open Graph URLs (BaseLayout), and the sitemap.
  site: "https://jmiranda3838.github.io",
  base: "/elizabeth-website",

  // Output static HTML files (default behavior)
  output: "static",

  // Build options
  build: {
    // Generate .html file extensions (e.g., /about.html instead of /about/)
    format: "file",
  },

  // Meta-refresh stubs for retired pages (therapy + offerings hub merged into the homepage),
  // then the old Wix site's addresses, so existing links keep working once the domain moves here
  redirects: {
    "/therapy": "/",
    "/ways": "/index.html#services",
    "/about-elizabeth": "/about.html",
    "/fees-insurance": "/fees.html",
    "/events-page": "/retreat.html",
    "/why-therapy": "/",
    "/how-can-i-help-you": "/",
  },

  integrations: [
    sitemap({
      // build.format is 'file', so real pages are .html — keep sitemap URLs in sync.
      serialize(item) {
        const url = new URL(item.url);
        if (url.pathname !== "/" && !url.pathname.endsWith(".html")) {
          url.pathname = url.pathname.replace(/\/$/, "") + ".html";
          item.url = url.toString();
        }
        return item;
      },
    }),
  ],

  // Vite config for CSS
  vite: {
    css: {
      // Preserve CSS custom properties
      devSourcemap: true,
    },
  },
});
