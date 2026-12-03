/**
 * Copyright (c) Institut national de l'information géographique et forestière
 *
 * This program and the accompanying materials are made available under the terms of the GPL License, Version 3.0.
 */

let enabled = false;

export function initAnalytics(url: string, siteId: string) {
  enabled = Boolean(url && siteId);
  if (!enabled) {
    return;
  }
  const baseUrl = url.endsWith("/") ? url : url + "/";

  window._paq = window._paq || [];
  window._paq.push(["trackPageView"]);
  window._paq.push(["enableLinkTracking"]);
  window._paq.push(["setTrackerUrl", baseUrl + "matomo.php"]);
  window._paq.push(["setSiteId", siteId]);

  const script = document.createElement("script");
  script.async = true;
  script.src = baseUrl + "matomo.js";
  document.head.appendChild(script);
}
