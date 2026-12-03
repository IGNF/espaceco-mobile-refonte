/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

declare global {
  interface Window {
    _paq: Array<Array<string | number>>;
  }
}

export {};

