import { Node, Tween } from 'cc';
import { UIBuilder } from '../core/UIBuilder';

const PORTRAIT_PATH = 'textures/auth/login_bg_beauty';

/** 登录背景 — 单张立绘满屏，无上下分割 */
export class AuthCharacterStage {
  readonly node: Node;
  private portrait: Node | null = null;

  constructor(parent: Node) {
    this.node = new Node('AuthCharacterStage');
    UIBuilder.attachUI(this.node, parent);
    UIBuilder.ensureUITransform(this.node, 750, 1334);
    this.loadPortrait();
  }

  private async loadPortrait() {
    try {
      const sf = await UIBuilder.loadSpriteFrame(PORTRAIT_PATH);
      if (this.portrait) {
        this.portrait.destroy();
        this.portrait = null;
      }

      this.portrait = UIBuilder.createCoverSprite(this.node, sf, 750, 1334, 'BeautyPortrait', 1.1);
      UIBuilder.createAuthScrim(this.node, 750, 1334);
    } catch (e) {
      console.warn('[AuthCharacterStage] portrait load failed:', e);
    }
  }

  destroy() {
    if (this.portrait) Tween.stopAllByTarget(this.portrait);
    Tween.stopAllByTarget(this.node);
    this.node.destroy();
  }
}
