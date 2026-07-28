import { Node, UITransform, Layers } from 'cc';
import { UIBuilder } from '../core/UIBuilder';
import { Theme, PANEL_TITLES } from '../core/UITheme';
import { ActivityTracker } from '../core/ActivityTracker';

/** 面板基类 — 梦幻养成风统一外壳 */
export abstract class BasePanel {
  readonly node: Node;
  protected content: Node;

  constructor(name: string, parent: Node) {
    this.node = new Node(name);
    this.node.layer = parent.layer || Layers.Enum.UI_2D;
    parent.addChild(this.node);
    this.node.addComponent(UITransform).setContentSize(750, 1334);

    UIBuilder.drawDreamyBg(this.node, 750, 1334);
    this.content = UIBuilder.createCanvasRoot('Content', this.node, 750, 1334);
    this.content.setPosition(0, 0);

    this.node.active = false;
  }

  show() {
    this.node.active = true;
    this.node.layer = Layers.Enum.UI_2D;
    this.walkLayers(this.node);
    const bg = this.node.getChildByName('__bg');
    if (bg) UIBuilder.drawDreamyBg(this.node, 750, 1334);
    UIBuilder.fadeIn(this.node);
    UIBuilder.popIn(this.content);
    ActivityTracker.trackPage(this.node.name);
    this.onShow();
  }

  private walkLayers(node: Node) {
    node.layer = Layers.Enum.UI_2D;
    node.children.forEach((c) => this.walkLayers(c));
  }

  hide() {
    this.node.active = false;
  }

  protected abstract onShow(): void;

  protected addPageHeader(panelKey: string, onBack?: () => void) {
    const info = PANEL_TITLES[panelKey] || { icon: '✨', title: '花语心途', sub: '' };
    UIBuilder.createPageHeader(this.content, info.icon, info.title, info.sub, onBack);
  }

  /** 独立左上角返回（无页眉时使用） */
  protected addBackArrow(onBack: () => void) {
    UIBuilder.createBackArrow(this.content, onBack);
  }

  /** @deprecated 使用 addPageHeader */
  protected addBackButton(onBack: () => void) {
    this.addPageHeader('hub', onBack);
  }

  /** @deprecated 使用 addPageHeader */
  protected addTitle(_title: string) { /* merged into addPageHeader */ }

  protected toast(msg: string) {
    UIBuilder.toast(this.node, msg);
  }
}
