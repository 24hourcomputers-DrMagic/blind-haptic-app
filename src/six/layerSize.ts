/**
 * The interactive layer is always the full window.
 * If onLayout reports a smaller box (safe-area, 100vh address-bar bugs,
 * a root div without height, a footer), we still hit-test against the
 * window so no pixel is left dead.
 */
export type Size = { width: number; height: number };

export function layerSize(win: Size, layout?: Size | null): Size {
  const width = Math.max(win.width, layout?.width ?? 0);
  const height = Math.max(win.height, layout?.height ?? 0);
  return {
    width: width > 0 ? width : win.width,
    height: height > 0 ? height : win.height,
  };
}

/** CSS applied on web so html, body, and #root cannot shrink the app. */
export const WEB_FULLSCREEN_CSS = `
html, body, #root {
  margin: 0 !important;
  padding: 0 !important;
  width: 100% !important;
  height: 100% !important;
  height: 100dvh !important;
  min-height: 100% !important;
  min-height: 100dvh !important;
  overflow: hidden !important;
  background: #0a0a0b !important;
  touch-action: none !important;
  -webkit-touch-callout: none !important;
  -webkit-user-select: none !important;
  user-select: none !important;
  overscroll-behavior: none !important;
}
#root {
  position: fixed !important;
  inset: 0 !important;
}
#root, #root * {
  touch-action: none !important;
  -webkit-touch-callout: none !important;
  -webkit-user-select: none !important;
  user-select: none !important;
}
`;
