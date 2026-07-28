/**
 * 客户端埋点 — 页面上报 + 点击上报
 */
import { ApiService } from './ApiService';
import { GameStore } from './GameStore';

const SESSION_KEY = 'hyxt_session_id';

export class ActivityTracker {
  private static queue: object[] = [];
  private static flushTimer: ReturnType<typeof setTimeout> | null = null;

  static sessionId(): string {
    try {
      if (typeof localStorage !== 'undefined') {
        let id = localStorage.getItem(SESSION_KEY);
        if (!id) {
          id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
          localStorage.setItem(SESSION_KEY, id);
        }
        return id;
      }
    } catch (_) { /* ignore */ }
    return `sess_${Date.now()}`;
  }

  static trackPage(page: string, extra?: object) {
    this.enqueue({
      activity_type: 'page_view',
      action: `page.${page}.view`,
      page,
      session_id: this.sessionId(),
      payload: { panel: page, ...(extra || {}) },
    });
  }

  static trackClick(action: string, extra?: object) {
    this.enqueue({
      activity_type: 'ui_click',
      action,
      page: GameStore.currentPanel || 'unknown',
      session_id: this.sessionId(),
      payload: extra || {},
    });
  }

  static trackNavigation(from: string, to: string) {
    this.enqueue({
      activity_type: 'navigation',
      action: `nav.${from}_to_${to}`,
      page: to,
      session_id: this.sessionId(),
      payload: { from, to },
    });
  }

  static trackScene(scene: string) {
    this.enqueue({
      activity_type: 'scene_load',
      action: `scene.${scene}`,
      page: scene,
      session_id: this.sessionId(),
    });
  }

  private static enqueue(event: object) {
    if (!ApiService.token) return;
    this.queue.push({ ...event, occurred_at: new Date().toISOString() });
    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.flushTimer = setTimeout(() => this.flush(), 400);
  }

  static flush() {
    if (!this.queue.length || !ApiService.token) return;
    const batch = this.queue.splice(0, 20);
    ApiService.trackEvents(batch).catch(() => {
      this.queue.unshift(...batch);
    });
  }
}
