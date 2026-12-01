import { quadrantAt, type SixId } from './hitMap';

/**
 * Viewport that keeps a full-screen touch board from being treated as a
 * zoomable document. Android Chrome, given the Expo default
 * `width=device-width, initial-scale=1, shrink-to-fit=no`, will take over
 * single-finger taps for pinch / double-tap zoom.
 *
 * user-scalable=no is an intentional exception to the usual "allow zoom"
 * guideline: zooming this board breaks the hit map, and the six cells are
 * already the full display.
 */
export const WEB_VIEWPORT_CONTENT =
  'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover, shrink-to-fit=no';

/**
 * Direct touch (our own hit map + spoken response) should run on the web
 * always, and on native when a screen reader is not in control.
 *
 * react-native-web's AccessibilityInfo.isScreenReaderEnabled() always
 * resolves to `true`, so that API must not be used to disable this path.
 */
export function usesDirectTouch(os: string, screenReader: boolean): boolean {
  if (os === 'web') return true;
  return !screenReader;
}

export type Point = { x: number; y: number };
export type Rect = { left: number; top: number; width: number; height: number };

export function quadrantFromClientPoint(x: number, y: number, rect: Rect): SixId {
  return quadrantAt(x - rect.left, y - rect.top, rect.width, rect.height);
}

/**
 * Read a client point from a mouse, pointer, or touch event-like object.
 * Returns null when no usable coordinate is present.
 */
type TouchLike = { clientX?: number; clientY?: number };

export type InputEventLike = {
  clientX?: number;
  clientY?: number;
  changedTouches?: ArrayLike<TouchLike> | null;
  touches?: ArrayLike<TouchLike> | null;
  nativeEvent?: {
    clientX?: number;
    clientY?: number;
    pageX?: number;
    pageY?: number;
    locationX?: number;
    locationY?: number;
    changedTouches?: ArrayLike<TouchLike> | null;
    touches?: ArrayLike<TouchLike> | null;
  } | null;
};

export function clientPointFromEvent(event: InputEventLike): Point | null {
  const touch =
    event.changedTouches?.[0] ??
    event.touches?.[0] ??
    event.nativeEvent?.changedTouches?.[0] ??
    event.nativeEvent?.touches?.[0];
  if (touch && Number.isFinite(touch.clientX) && Number.isFinite(touch.clientY)) {
    return { x: touch.clientX as number, y: touch.clientY as number };
  }
  const src = event.nativeEvent ?? event;
  if (Number.isFinite(src.clientX) && Number.isFinite(src.clientY)) {
    return { x: src.clientX as number, y: src.clientY as number };
  }
  return null;
}

/** Prefer a DOM client point; fall back to RN locationX/locationY against the layer size. */
export function quadrantFromInput(
  event: InputEventLike,
  rect: Rect | null,
  layer: { width: number; height: number },
): SixId | null {
  if (!(layer.width > 0) || !(layer.height > 0)) return null;
  const point = clientPointFromEvent(event);
  if (point && rect && rect.width > 0 && rect.height > 0) {
    return quadrantFromClientPoint(point.x, point.y, rect);
  }
  const native = event.nativeEvent;
  if (native && Number.isFinite(native.locationX) && Number.isFinite(native.locationY)) {
    return quadrantAt(native.locationX as number, native.locationY as number, layer.width, layer.height);
  }
  return null;
}

/**
 * When Pointer Events exist, ignore the companion touchstart so a single
 * finger press is not handled twice (Chrome fires both).
 */
export function shouldIgnoreDuplicateTouchStart(
  eventType: string,
  pointerEventSupported: boolean,
): boolean {
  return eventType === 'touchstart' && pointerEventSupported;
}

type ViewportMeta = {
  getAttribute(name: string): string | null;
  setAttribute(name: string, value: string): void;
};

type ViewportDoc = {
  querySelector: (s: string) => ViewportMeta | null;
  createElement: (tag: string) => ViewportMeta;
  head?: { appendChild: (n: ViewportMeta) => void } | null;
};

export function applyWebViewport(doc?: ViewportDoc): void {
  const target: ViewportDoc | undefined =
    doc ?? (typeof document !== 'undefined' ? (document as unknown as ViewportDoc) : undefined);
  if (!target) return;
  let meta = target.querySelector('meta[name="viewport"]');
  if (!meta) {
    const created = target.createElement('meta');
    created.setAttribute('name', 'viewport');
    target.head?.appendChild(created);
    meta = created;
  }
  if (meta.getAttribute('content') !== WEB_VIEWPORT_CONTENT) {
    meta.setAttribute('content', WEB_VIEWPORT_CONTENT);
  }
}
