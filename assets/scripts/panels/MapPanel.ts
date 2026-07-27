import { Node, Label, Graphics } from 'cc';
import { BasePanel } from './BasePanel';
import { GameStore } from '../core/GameStore';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class MapPanel extends BasePanel {
  private mapData: any = null;
  private state: any = null;
  private infoLabel: Label | null = null;
  private onEvent: (eventId: number) => void;
  private playerDot: Node | null = null;
  private mapCanvas: Node | null = null;

  constructor(parent: Node, onBack: () => void, onEvent: (eventId: number) => void) {
    super('MapPanel', parent);
    this.onEvent = onEvent;
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('map', onBack);

    this.mapCanvas = UIBuilder.createOrnateCard(this.content, 660, 480, 'MapCanvas');
    this.mapCanvas.setPosition(0, 140);
    const inner = this.mapCanvas.getChildByName('Body');
    const g = inner?.getComponent(Graphics);
    if (g) UIBuilder.fillRect(g, 640, 440, Theme.panelBg, Theme.radius);

    this.playerDot = new Node('Player');
    UIBuilder.attachUI(this.playerDot, this.mapCanvas!);
    UIBuilder.ensureUITransform(this.playerDot, 56, 56);
    UIBuilder.createLabel(this.playerDot, '🌸', 48, Theme.primary, 60);

    this.infoLabel = UIBuilder.createLabel(this.content, '', Theme.fontSmall, Theme.text, 640);
    this.infoLabel.node.setPosition(0, -140);

    const pad = [
      { t: '↑', dx: 0, dy: -80, x: 0, y: -230 },
      { t: '←', dx: -80, dy: 0, x: -110, y: -290 },
      { t: '→', dx: 80, dy: 0, x: 110, y: -290 },
      { t: '↓', dx: 0, dy: 80, x: 0, y: -350 },
    ];
    pad.forEach((m, i) => {
      const btn = UIBuilder.createGemButton(this.content, m.t, 72, 60, i === 0 ? 'soft' : 'soft');
      btn.setPosition(m.x, m.y);
      btn.on('click', () => this.move(m.dx, m.dy));
    });

    const exploreBtn = UIBuilder.createGemButton(this.content, '✨ 探索奇遇', 300, 68, 'primary');
    exploreBtn.setPosition(0, -430);
    exploreBtn.on('click', () => this.explore());
  }

  private updatePlayerPos() {
    if (!this.state || !this.mapData || !this.playerDot) return;
    const x = (this.state.pos_x / this.mapData.width - 0.5) * 580;
    const y = (0.5 - this.state.pos_y / this.mapData.height) * 400;
    this.playerDot.setPosition(x, y);
    const zone = (this.mapData.zones || []).find((z: any) =>
      this.state.pos_x >= z.x_min && this.state.pos_x <= z.x_max &&
      this.state.pos_y >= z.y_min && this.state.pos_y <= z.y_max
    );
    this.infoLabel!.string =
      `📍 坐标 (${this.state.pos_x}, ${this.state.pos_y})  ·  探索 ${this.state.explore_count} 次\n` +
      (zone ? `🌿 当前区域：${zone.name}` : '🌿 漫步幻境中...');
  }

  private async move(dx: number, dy: number) {
    if (!this.state || !this.mapData) return;
    try {
      const res = await ApiService.mapMove(this.mapData.id, this.state.pos_x + dx, this.state.pos_y + dy);
      this.state = res.state;
      this.updatePlayerPos();
    } catch (e: any) {
      this.toast(String(e));
    }
  }

  private async explore() {
    try {
      const res = await ApiService.mapExplore(this.mapData?.id);
      this.state = res.state;
      this.updatePlayerPos();
      this.toast(`发现奇遇：${res.template?.name || '未知'}`);
      if (res.event?.id) setTimeout(() => this.onEvent(res.event.id), 800);
    } catch (e: any) {
      this.toast(String(e));
    }
  }

  protected async onShow() {
    try {
      const res = await ApiService.mapEnter();
      this.mapData = res.map;
      this.state = res.state;
      GameStore.mapState = res;
      this.updatePlayerPos();
    } catch (e: any) {
      this.toast(String(e));
    }
  }
}
