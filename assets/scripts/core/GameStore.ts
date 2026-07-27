import { EventTarget } from 'cc';

import { ApiService, Character, User } from './ApiService';
import { needsCustomization } from './CharacterAppearance';



/** 全局游戏状态，面板间共享 */

export class GameStore {

  private static _emitter = new EventTarget();

  static user: User | null = null;

  static character: Character | null = null;

  static dailyStatus: any = null;

  static needsCharacterSetup = false;

  static mapState: any = null;

  static currentPanel = 'hub';



  static on(event: string, cb: (...args: any[]) => void, target?: any) {

    this._emitter.on(event, cb, target);

  }

  static off(event: string, cb: (...args: any[]) => void, target?: any) {

    this._emitter.off(event, cb, target);

  }

  static emit(event: string, ...args: any[]) {

    this._emitter.emit(event, ...args);

  }



  /** 登录成功后加载游戏数据 */

  static async loadGame(): Promise<void> {

    await this.refreshAll();

    if (!this.requiresCustomization()) {

      await ApiService.mapEnter().catch(() => null);

    }

  }



  static async refreshAll(): Promise<void> {

    const data = await ApiService.me();

    this.user = data.user;

    this.character = data.character;

    this.dailyStatus = data.daily_status;

    this.needsCharacterSetup = data.needs_customization ?? needsCustomization(this.character?.appearance);

    this.emit('refresh');

  }



  static requiresCustomization(): boolean {

    return this.needsCharacterSetup || !this.character || needsCustomization(this.character.appearance);

  }



  static async refreshCharacter(): Promise<void> {

    const res = await ApiService.characters();

    this.character = res.characters?.[0] || null;

    this.emit('refresh');

  }



  static logout() {

    this.user = null;

    this.character = null;

    this.dailyStatus = null;
    this.needsCharacterSetup = false;

    this.mapState = null;

    this.currentPanel = 'hub';

    ApiService.clearToken();

  }



  static stageLabel(stage: string): string {

    const map: Record<string, string> = {

      baby: '婴儿期', child: '儿童期', teen: '少女期', adult: '成熟期',

    };

    return map[stage] || stage;

  }



  static eventTypeLabel(t: string): string {

    const map: Record<string, string> = {

      battle: '⚔️ 打怪', mini_game: '🎮 小游戏', hermit: '🧙 隐士',

      master: '🗡️ 高手', heavenly_secret: '🌟 天机', serendipity: '🌸 奇缘',

      treasure: '📦 宝箱', story: '📖 剧情',

    };

    return map[t] || t;

  }

}

