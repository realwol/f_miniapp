import { Node, Label } from 'cc';
import { GameStore } from './GameStore';
import { UIBuilder } from './UIBuilder';
import { appearanceAvatarText } from './CharacterAppearance';

/** 持久游戏外壳 — 顶栏资源 + 底部导航 */
export class GameShell {
  readonly node: Node;
  private resourceBar!: Node;
  private bottomNav!: Node;
  private refs: Record<string, Label> = {};
  private setNavActive!: (key: string) => void;
  private onNavigate: (key: string) => void;

  static readonly MAIN_TABS = ['hub', 'map', 'care', 'shop', 'profile'] as const;

  constructor(parent: Node, onNavigate: (key: string) => void) {
    this.onNavigate = onNavigate;
    this.node = new Node('GameShell');
    UIBuilder.attachUI(this.node, parent);
    UIBuilder.ensureUITransform(this.node, 750, 1334);
    this.buildResourceBar();
    this.buildBottomNav();
  }

  private buildResourceBar() {
    const { node, refs } = UIBuilder.createResourceBar(this.node);
    node.setPosition(0, 580);
    this.resourceBar = node;
    this.refs = refs;
  }

  private buildBottomNav() {
    const tabs = [
      { key: 'hub', icon: '🏠', label: '首页' },
      { key: 'map', icon: '🗺️', label: '冒险' },
      { key: 'care', icon: '💝', label: '养成' },
      { key: 'shop', icon: '🛍️', label: '商店' },
      { key: 'profile', icon: '👑', label: '我的' },
    ];
    const { node, setActive } = UIBuilder.createBottomNav(this.node, tabs, (key) => {
      if (GameShell.MAIN_TABS.includes(key as any)) this.onNavigate(key);
    });
    node.setPosition(0, -580);
    this.bottomNav = node;
    this.setNavActive = setActive;
  }

  updateResources = () => {
    const u = GameStore.user;
    const c = GameStore.character;
    if (!u || !this.refs) return;
    if (this.refs.nickname) this.refs.nickname.string = u.nickname || '小仙女';
    if (this.refs.level) this.refs.level.string = `Lv.${u.user_level}`;
    if (this.refs.coins) this.refs.coins.string = `🪙 ${u.coins}`;
    if (this.refs.gems) this.refs.gems.string = `💎 ${u.gems}`;
    if (this.refs.avatar && c) {
      this.refs.avatar.string = appearanceAvatarText(c.appearance, c.stage).split('\n')[0] || '🌸';
    }
  };

  setActiveTab(key: string) {
    const tab = GameShell.MAIN_TABS.includes(key as any) ? key : 'hub';
    this.setNavActive?.(tab);
  }

  setChromeVisible(visible: boolean) {
    if (this.resourceBar) this.resourceBar.active = visible;
    if (this.bottomNav) this.bottomNav.active = visible;
  }

  destroy() {
    this.node.destroy();
  }
}
