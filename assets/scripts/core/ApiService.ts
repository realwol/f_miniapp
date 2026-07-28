/**
 * 花语心途 - Rails API 完整对接层
 * 对应 b_api /api/v1 全部玩家端接口
 */

export interface User {
  id: number;
  account?: string;
  nickname: string;
  coins: number;
  gems: number;
  user_level: number;
  total_exp: number;
  exp_to_next_level: number;
  login_streak: number;
}

export interface Character {
  id: number;
  name: string;
  appearance?: import('./CharacterAppearance').CharacterAppearance;
  level: number;
  exp: number;
  stage: string;
  mood: number;
  energy: number;
  hunger: number;
  affection: number;
  charm: number;
  intelligence: number;
}

const STORAGE_KEY = 'hyxt_token';
const ACCOUNT_KEY = 'hyxt_account';
const PHONE_KEY = 'hyxt_phone';
const DEFAULT_BASE = 'http://127.0.0.1:3000/api/v1';

export class ApiService {
  private static _token: string = '';
  private static _baseUrl: string = DEFAULT_BASE;
  private static _authRetried = false;

  static configure(baseUrl?: string) {
    if (baseUrl) this._baseUrl = baseUrl;
    this._token = this.loadToken();
  }

  static get token() { return this._token; }
  static get baseUrl() { return this._baseUrl; }

  static loadToken(): string {
    try {
      if (this.preferLocalStorage()) {
        return localStorage.getItem(STORAGE_KEY) || '';
      }
      const wx = (globalThis as any).wx;
      if (wx?.getStorageSync) return wx.getStorageSync(STORAGE_KEY) || '';
    } catch (_) { /* ignore */ }
    return this._token;
  }

  static saveToken(token: string) {
    this._token = token;
    try {
      if (this.preferLocalStorage()) {
        localStorage.setItem(STORAGE_KEY, token);
        return;
      }
      const wx = (globalThis as any).wx;
      if (wx?.setStorageSync) wx.setStorageSync(STORAGE_KEY, token);
    } catch (_) { /* ignore */ }
  }

  static clearToken() {
    this._token = '';
    this._authRetried = false;
    try {
      if (this.preferLocalStorage()) {
        localStorage.removeItem(STORAGE_KEY);
        return;
      }
      const wx = (globalThis as any).wx;
      if (wx?.removeStorageSync) wx.removeStorageSync(STORAGE_KEY);
    } catch (_) { /* ignore */ }
  }

  static saveAccount(account: string) {
    const v = account.trim();
    if (!v) return;
    try {
      if (this.preferLocalStorage()) {
        localStorage.setItem(ACCOUNT_KEY, v);
        return;
      }
      const wx = (globalThis as any).wx;
      if (wx?.setStorageSync) wx.setStorageSync(ACCOUNT_KEY, v);
    } catch (_) { /* ignore */ }
  }

  static loadSavedAccount(): string {
    try {
      if (this.preferLocalStorage()) {
        return localStorage.getItem(PHONE_KEY) || localStorage.getItem(ACCOUNT_KEY) || '';
      }
      const wx = (globalThis as any).wx;
      if (wx?.getStorageSync) return wx.getStorageSync(PHONE_KEY) || wx.getStorageSync(ACCOUNT_KEY) || '';
    } catch (_) { /* ignore */ }
    return '';
  }

  static savePhone(phone: string) {
    const v = phone.trim();
    if (!v) return;
    try {
      if (this.preferLocalStorage()) {
        localStorage.setItem(PHONE_KEY, v);
        return;
      }
      const wx = (globalThis as any).wx;
      if (wx?.setStorageSync) wx.setStorageSync(PHONE_KEY, v);
    } catch (_) { /* ignore */ }
  }

  static async checkHealth(): Promise<boolean> {
    const base = this._baseUrl.replace(/\/api\/v1\/?$/, '');
    const url = `${base}/health`;
    try {
      if (typeof fetch === 'function') {
        const res = await fetch(url);
        return res.ok;
      }
      return await new Promise<boolean>((resolve) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.onload = () => resolve(xhr.status >= 200 && xhr.status < 300);
        xhr.onerror = () => resolve(false);
        xhr.send();
      });
    } catch (_) {
      return false;
    }
  }

  /** 浏览器 / Cocos 预览（有 window）一律走 XHR/fetch，绝不用 wx.request */
  private static isBrowserRuntime(): boolean {
    return typeof window !== 'undefined' && typeof document !== 'undefined';
  }

  private static shouldUseWxRequest(): boolean {
    if (this.isBrowserRuntime()) return false;
    const wx = (globalThis as any).wx;
    return !!(wx?.request);
  }

  /** 浏览器存储 token；Cocos 预览也会注入 wx 存取 API，优先 localStorage */
  private static preferLocalStorage(): boolean {
    return this.isBrowserRuntime() || typeof localStorage !== 'undefined';
  }

  private static isAuthPath(path: string) {
    return ['/auth/login', '/auth/register', '/auth/logout', '/auth/sms/send', '/tracking/events'].includes(path);
  }

  private static formatError(err: any): string {
    if (!err) return '网络错误';
    if (typeof err === 'string') return err;
    if (err.message) return err.message;
    if (err.errMsg) return err.errMsg;
    if (err.readyState === 0) return '无法连接服务器，请确认 Rails 已启动 (127.0.0.1:3000)';
    return String(err);
  }

  /** 浏览器 HTTP：fetch 优先，XHR 兜底（Cocos 预览有时无 fetch） */
  private static browserHttp(
    method: string,
    url: string,
    header: Record<string, string>,
    body?: string,
  ): Promise<{ status: number; text: string }> {
    if (typeof fetch === 'function') {
      return fetch(url, { method, headers: header, body })
        .then(async (res) => ({ status: res.status, text: await res.text() }))
        .catch((err) => Promise.reject(this.formatError(err)));
    }

    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open(method, url, true);
      Object.entries(header).forEach(([k, v]) => xhr.setRequestHeader(k, v));
      xhr.onload = () => resolve({ status: xhr.status, text: xhr.responseText || '' });
      xhr.onerror = () => reject(new Error('无法连接服务器，请确认 Rails 已启动 (127.0.0.1:3000)'));
      xhr.send(body ?? null);
    });
  }

  private static parseJson(text: string): any {
    if (!text) return {};
    try { return JSON.parse(text); } catch (_) { return {}; }
  }

  private static request<T>(method: string, path: string, data?: object): Promise<T> {
    const url = `${this._baseUrl}${path}`;
    const header: Record<string, string> = { 'Content-Type': 'application/json' };
    if (this._token && !this.isAuthPath(path)) {
      header['Authorization'] = `Bearer ${this._token}`;
    }
    const body = data && method !== 'GET' ? JSON.stringify(data) : undefined;

    console.log(`[ApiService] ${method} ${url}`);

    if (this.shouldUseWxRequest()) {
      const wx = (globalThis as any).wx;
      return new Promise((resolve, reject) => {
        wx.request({
          url, method, data, header,
          success: (res: any) => this.handleResponse(res, method, path, data, resolve, reject),
          fail: (err: any) => reject(this.formatError(err)),
        });
      });
    }

    return this.browserHttp(method, url, header, body)
      .then(async (res) => {
        const parsed = this.parseJson(res.text);
        if (res.status === 401 && !this.isAuthPath(path)) {
          this.clearToken();
          throw parsed.error || '登录已失效，请重新登录';
        }
        if (res.status >= 200 && res.status < 300) {
          this._authRetried = false;
          return parsed as T;
        }
        throw new Error(parsed.error || `HTTP ${res.status}`);
      });
  }

  private static handleResponse(res: any, method: string, path: string, data: any, resolve: Function, reject: Function) {
    if (res.statusCode === 401 && !this.isAuthPath(path)) {
      this.clearToken();
      reject(res.data?.error || '登录已失效，请重新登录');
      return;
    }
    if (res.statusCode >= 200 && res.statusCode < 300) {
      this._authRetried = false;
      resolve(res.data);
    } else {
      reject(res.data?.error || '请求失败');
    }
  }

  static get<T>(path: string, data?: object) { return this.request<T>('GET', path, data); }
  static post<T>(path: string, data?: object) { return this.request<T>('POST', path, data); }
  static patch<T>(path: string, data?: object) { return this.request<T>('PATCH', path, data); }

  // ── 认证 ──
  static register(body: {
    account: string;
    password: string;
    password_confirmation: string;
    nickname?: string;
  }) {
    return this.post<{ user: User; token: string }>('/auth/register', body).then((r) => {
      this.saveToken(r.token);
      this.saveAccount(body.account);
      return r;
    });
  }

  static loginWithAccount(account: string, password: string) {
    return this.post<{ user: User; token: string }>('/auth/login', { account, password }).then((r) => {
      this.saveToken(r.token);
      this.saveAccount(account);
      return r;
    });
  }

  /** 微信小游戏登录 */
  static login(body: { code: string; nickname?: string; avatar_url?: string }) {
    return this.post<{ user: User; token: string }>('/auth/login', body).then((r) => {
      this.saveToken(r.token);
      return r;
    });
  }

  /** 发送短信验证码 */
  static sendSmsCode(phone: string) {
    return this.post<{ ok: boolean; message: string; dev_code?: string }>('/auth/sms/send', { phone });
  }

  /** 手机号 + 验证码登录（未注册自动创建账号） */
  static loginWithSms(phone: string, code: string) {
    return this.post<{ user: User; token: string; needs_customization?: boolean }>('/auth/login', { phone, code }).then((r) => {
      this.saveToken(r.token);
      this.savePhone(phone);
      return r;
    });
  }

  static logout() {
    return this.post<{ ok: boolean }>('/auth/logout', {}).finally(() => this.clearToken());
  }

  static me() { return this.get<any>('/auth/me'); }

  // ── 用户 ──
  static profile() { return this.get<any>('/users/profile'); }
  static updateProfile(data: object) { return this.patch<any>('/users/profile', data); }

  // ── 角色 ──
  static characters() { return this.get<{ characters: Character[] }>('/characters'); }
  static customizeCharacter(data: {
    name?: string;
    gender?: string;
    hairstyle?: string;
    personality?: string;
    face?: string;
    height?: string;
  }) {
    return this.post<{ character: Character; needs_customization: boolean }>('/characters/customize', data);
  }
  static care(characterId: number, action_type: string, item_id?: number) {
    return this.post<any>(`/characters/${characterId}/care`, { action_type, item_id });
  }

  // ── 剧情 ──
  static storyChapters() { return this.get<any>('/story/chapters'); }
  static startEpisode(id: number) { return this.post<any>(`/story/episodes/${id}/start`); }
  static completeEpisode(id: number, choice?: string) {
    return this.post<any>(`/story/episodes/${id}/complete`, { choice });
  }

  // ── 商店 / 背包 ──
  static shopItems(item_type?: string) {
    return this.get<any>('/shop/items', item_type ? { item_type } : undefined);
  }
  static purchase(item_id: number, quantity = 1) {
    return this.post<any>('/shop/purchase', { item_id, quantity });
  }
  static inventory() { return this.get<any>('/inventory'); }
  static useItem(character_id: number, item_id: number) {
    return this.post<any>('/inventory/use', { character_id, item_id });
  }

  // ── 签到 ──
  static dailyStatus() { return this.get<any>('/daily/status'); }
  static checkIn() { return this.post<any>('/daily/check_in'); }

  // ── 成就 / 经济 ──
  static achievements() { return this.get<any>('/achievements'); }
  static wallet() { return this.get<any>('/economy/wallet'); }

  // ── 学习 / 技能 ──
  static learningCategories() { return this.get<any>('/learning/categories'); }
  static skills() { return this.get<any>('/learning/skills'); }
  static skillDetail(id: number) { return this.get<any>(`/learning/skills/${id}`); }
  static startCourse(id: number) { return this.post<any>(`/learning/courses/${id}/start`); }
  static completeCourse(id: number) { return this.post<any>(`/learning/courses/${id}/complete`); }

  // ── 房间 ──
  static room() { return this.get<any>('/room'); }
  static roomShop(slot_type?: string) { return this.get<any>('/room/shop', slot_type ? { slot_type } : undefined); }
  static buyDecoration(decoration_id: number) { return this.post<any>('/room/purchase', { decoration_id }); }
  static placeDecoration(decoration_id: number, slot_type: string) {
    return this.post<any>('/room/place', { decoration_id, slot_type, position: { x: 0, y: 0 } });
  }

  // ── 地图 ──
  static mapEnter(map_id?: number) { return this.post<any>('/map/enter', map_id ? { map_id } : {}); }
  static scenicList() { return this.get<{ maps: any[] }>('/map/scenic'); }
  static scenicEnter(map_id: number) { return this.post<any>('/map/scenic/enter', { map_id }); }
  static scenicCheckLocation(map_id: number, latitude: number, longitude: number) {
    return this.post<any>('/map/scenic/check_location', { map_id, latitude, longitude });
  }
  static scenicCheckBeacon(map_id: number, uuid: string, major?: string, minor?: string, rssi?: number) {
    return this.post<any>('/map/scenic/check_beacon', { map_id, uuid, major, minor, rssi });
  }
  static scenicCompleteTask(map_id: number, task_id: number, score: number, result_data?: object) {
    return this.post<any>('/map/scenic/complete_task', { map_id, task_id, score, result_data });
  }
  static mapCurrent() { return this.get<any>('/map/current'); }
  static mapMove(map_id: number, pos_x: number, pos_y: number) {
    return this.post<any>('/map/move', { map_id, pos_x, pos_y });
  }
  static mapExplore(map_id?: number) { return this.post<any>('/map/explore', map_id ? { map_id } : {}); }
  static mapEvents(status?: string) { return this.get<any>('/map/events', status ? { status } : undefined); }
  static startMapEvent(id: number) { return this.post<any>(`/map/events/${id}/start`); }
  static completeMapEvent(id: number, outcome: 'success' | 'fail' = 'success') {
    return this.post<any>(`/map/events/${id}/complete`, { outcome });
  }

  // ── 传感器 ──
  static sensorTrigger(sensor_type: string, sensor_value: number, sensor_key?: string) {
    return this.post<any>('/sensors/trigger', { sensor_type, sensor_value, sensor_key });
  }

  // ── 客户端埋点 ──
  static trackEvents(events: object[]) {
    if (!events.length) return Promise.resolve({ ok: true, count: 0 });
    return this.post<{ ok: boolean; count: number }>('/tracking/events', { events });
  }
}
