import { touchMin } from '../theme';
import { PANEL_BUTTONS, PERSISTENT_BUTTONS, type ButtonId } from './buttons';

export type Rect = { x: number; y: number; width: number; height: number };

export type PanelLayout = {
  width: number;
  height: number;
  topBar: Rect;
  persistent: { id: ButtonId; rect: Rect }[];
  menuTab: Rect;
  panel: Rect | null;
  panelButtons: { id: ButtonId; rect: Rect }[];
  stage: Rect;
  panelOpen: boolean;
};

export const MENU_TAB_ID = 'menu' as const;

function packRow(ids: { id: ButtonId }[], box: Rect): { id: ButtonId; rect: Rect }[] {
  const n = ids.length;
  return ids.map((item, index) => {
    const x = box.x + (box.width * index) / n;
    const nextX = box.x + (box.width * (index + 1)) / n;
    return { id: item.id, rect: { x, y: box.y, width: nextX - x, height: box.height } };
  });
}

function packColumn(ids: { id: ButtonId }[], box: Rect): { id: ButtonId; rect: Rect }[] {
  const n = ids.length;
  return ids.map((item, index) => {
    const y = box.y + (box.height * index) / n;
    const nextY = box.y + (box.height * (index + 1)) / n;
    return { id: item.id, rect: { x: box.x, y, width: box.width, height: nextY - y } };
  });
}

export function isInside(rect: Rect, x: number, y: number): boolean {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

/**
 * Full-window layout. Every pixel belongs to a control or the stage.
 * Persistent Home/Back/Help sit in a top bar. The menu tab and optional
 * panel occupy the left side. The rest is the stage.
 */
export function layoutFor(width: number, height: number, panelOpen: boolean): PanelLayout {
  const safeW = Math.max(width, 1);
  const safeH = Math.max(height, 1);
  const topH = Math.max(touchMin * 1.4, safeH * 0.14);
  const tabW = Math.max(touchMin, Math.min(safeW * 0.14, 88));
  const panelW = panelOpen ? Math.max(touchMin * 2.2, Math.min(safeW * 0.42, 280)) : 0;
  const leftW = tabW + panelW;

  const topBar: Rect = { x: 0, y: 0, width: safeW, height: topH };
  const menuTab: Rect = { x: 0, y: topH, width: tabW, height: safeH - topH };
  const panel: Rect | null = panelOpen
    ? { x: tabW, y: topH, width: panelW, height: safeH - topH }
    : null;
  const stage: Rect = { x: leftW, y: topH, width: Math.max(1, safeW - leftW), height: safeH - topH };

  return {
    width: safeW,
    height: safeH,
    topBar,
    persistent: packRow(PERSISTENT_BUTTONS, topBar),
    menuTab,
    panel,
    panelButtons: panel ? packColumn(PANEL_BUTTONS, panel) : [],
    stage,
    panelOpen,
  };
}

export type Hit =
  | { area: 'button'; id: ButtonId }
  | { area: 'menu' }
  | { area: 'stage' };

export function hitTest(layout: PanelLayout, x: number, y: number): Hit {
  const px = Math.min(layout.width - 0.0001, Math.max(0, x));
  const py = Math.min(layout.height - 0.0001, Math.max(0, y));
  for (const button of layout.persistent) {
    if (isInside(button.rect, px, py)) return { area: 'button', id: button.id };
  }
  if (isInside(layout.menuTab, px, py)) return { area: 'menu' };
  if (layout.panel) {
    for (const button of layout.panelButtons) {
      if (isInside(button.rect, px, py)) return { area: 'button', id: button.id };
    }
  }
  return { area: 'stage' };
}

export function minTargetSize(layout: PanelLayout): number {
  const rects = [
    ...layout.persistent.map((item) => item.rect),
    layout.menuTab,
    ...layout.panelButtons.map((item) => item.rect),
  ];
  return Math.min(...rects.map((rect) => Math.min(rect.width, rect.height)));
}
