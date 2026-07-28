import { Node, Label, Graphics } from 'cc';
import { BasePanel } from './BasePanel';
import { GameStore } from '../core/GameStore';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class MapPanel extends BasePanel {
  private mapData: any = null;
  private state: any = null;
  private scenicMode = false;
  private triggerPoints: any[] = [];
  private scenicMaps: any[] = [];
  private infoLabel: Label | null = null;
  private onEvent: (eventId: number) => void;
  private playerDot: Node | null = null;
  private mapCanvas: Node | null = null;
  private triggerLayer: Node | null = null;
  private mapListNode: Node | null = null;

  constructor(parent: Node, onBack: () => void, onEvent: (eventId: number) => void) {
    super('MapPanel', parent);
    this.onEvent = onEvent;
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('map', onBack);

    this.mapListNode = new Node('ScenicList');
    UIBuilder.attachUI(this.mapListNode, this.content);
    this.mapListNode.setPosition(0, 360);

    this.mapCanvas = UIBuilder.createOrnateCard(this.content, 660, 480, 'MapCanvas');
    this.mapCanvas.setPosition(0, 80);
    const inner = this.mapCanvas.getChildByName('Body');
    const g = inner?.getComponent(Graphics);
    if (g) UIBuilder.fillRect(g, 640, 440, Theme.panelBg, Theme.radius);

    this.triggerLayer = new Node('Triggers');
    UIBuilder.attachUI(this.triggerLayer, this.mapCanvas!);

    this.playerDot = new Node('Player');
    UIBuilder.attachUI(this.playerDot, this.mapCanvas!);
    UIBuilder.ensureUITransform(this.playerDot, 56, 56);
    UIBuilder.createLabel(this.playerDot, '📍', 40, Theme.primary, 60);

    this.infoLabel = UIBuilder.createLabel(this.content, '', Theme.fontSmall, Theme.text, 640);
    this.infoLabel.node.setPosition(0, -180);

    const pad = [
      { t: '↑', dx: 0, dy: -80, x: 0, y: -270 },
      { t: '←', dx: -80, dy: 0, x: -110, y: -330 },
      { t: '→', dx: 80, dy: 0, x: 110, y: -330 },
      { t: '↓', dx: 0, dy: 80, x: 0, y: -390 },
    ];
    pad.forEach((m, i) => {
      const btn = UIBuilder.createGemButton(this.content, m.t, 72, 60, 'soft');
      btn.setPosition(m.x, m.y);
      btn.on('click', () => this.move(m.dx, m.dy));
    });

    const exploreBtn = UIBuilder.createGemButton(this.content, '✨ 探索奇遇', 220, 60, 'primary');
    exploreBtn.setPosition(-120, -470);
    exploreBtn.on('click', () => this.explore());

    const gpsBtn = UIBuilder.createGemButton(this.content, '📡 GPS触发', 220, 60, 'gold');
    gpsBtn.setPosition(120, -470);
    gpsBtn.on('click', () => this.checkGps());

    const bleBtn = UIBuilder.createGemButton(this.content, '🔵 蓝牙触发', 220, 60, 'soft');
    bleBtn.setPosition(0, -540);
    bleBtn.on('click', () => this.checkBle());
  }

  private renderScenicList() {
    if (!this.mapListNode) return;
    this.mapListNode.removeAllChildren();
    if (!this.scenicMaps.length) return;

    UIBuilder.createLabel(this.mapListNode, '🗺️ 选择景区', Theme.fontSmall, Theme.primaryDark, 640)
      .node.setPosition(0, 40);

    this.scenicMaps.forEach((m, i) => {
      const btn = UIBuilder.createGemButton(this.mapListNode!, `${m.name}`, 300, 52, m.unlocked ? 'soft' : 'gold');
      btn.setPosition((i % 2 === 0 ? -160 : 160), -20 - Math.floor(i / 2) * 62);
      if (m.unlocked) {
        UIBuilder.makeClickable(btn, () => this.enterScenic(m.id));
      }
    });
  }

  private renderTriggerPoints() {
    if (!this.triggerLayer || !this.mapData) return;
    this.triggerLayer.removeAllChildren();
    const w = this.mapData.width || 1000;
    const h = this.mapData.height || 1000;

    this.triggerPoints.forEach((p) => {
      const dot = new Node(`TP_${p.key}`);
      UIBuilder.attachUI(dot, this.triggerLayer!);
      dot.setPosition((p.map_x / w - 0.5) * 580, (0.5 - p.map_y / h) * 400);
      const icon = p.trigger_type === 'bluetooth' ? '🔵' : p.trigger_type === 'gps' ? '📍' : '⭐';
      UIBuilder.createLabel(dot, icon, 28, Theme.primary, 40);
      UIBuilder.createLabel(dot, p.name, Theme.fontTiny, Theme.textLight, 120).node.setPosition(0, -24);
    });
  }

  private updatePlayerPos() {
    if (!this.state || !this.mapData || !this.playerDot) return;
    const w = this.mapData.width || 1000;
    const h = this.mapData.height || 1000;
    const x = (this.state.pos_x / w - 0.5) * 580;
    const y = (0.5 - this.state.pos_y / h) * 400;
    this.playerDot.setPosition(x, y);

    const lines = [
      this.scenicMode ? `🏞️ ${this.mapData.name}` : `📍 坐标 (${this.state.pos_x}, ${this.state.pos_y})`,
      `探索 ${this.state.explore_count} 次 · 触发点 ${this.triggerPoints.length} 个`,
    ];
    if (this.scenicMode && this.mapData.address) lines.push(`📌 ${this.mapData.address}`);
    this.infoLabel!.string = lines.join('\n');
  }

  private async enterScenic(mapId: number) {
    try {
      const res = await ApiService.scenicEnter(mapId);
      this.applyMapResponse(res, true);
      this.toast(`已进入 ${res.map?.name || '景区'}`);
    } catch (e: any) {
      this.toast(String(e));
    }
  }

  private applyMapResponse(res: any, scenic: boolean) {
    this.scenicMode = scenic;
    this.mapData = res.map;
    this.state = res.state;
    this.triggerPoints = res.trigger_points || [];
    GameStore.mapState = res;
    this.renderTriggerPoints();
    this.updatePlayerPos();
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

  private async checkGps() {
    if (!this.scenicMode || !this.mapData) {
      this.toast('请先选择景区地图');
      return;
    }
    const loc = await this.getLocation();
    if (!loc) {
      this.toast('无法获取定位，使用景区中心坐标模拟');
    }
    const lat = loc?.latitude ?? this.mapData.center_lat ?? 31.2304;
    const lng = loc?.longitude ?? this.mapData.center_lng ?? 121.4737;
    try {
      const res = await ApiService.scenicCheckLocation(this.mapData.id, lat, lng);
      const count = res.matched?.length || 0;
      this.toast(count ? `GPS 命中 ${count} 个触发点` : '附近暂无触发点');
      const eventId = res.triggers?.find((t: any) => t?.event?.event?.id)?.event?.event?.id;
      if (eventId) setTimeout(() => this.onEvent(eventId), 800);
    } catch (e: any) {
      this.toast(String(e));
    }
  }

  private async checkBle() {
    if (!this.scenicMode || !this.mapData) {
      this.toast('请先选择景区地图');
      return;
    }
    const beacon = this.triggerPoints.find((p) => p.trigger_type === 'bluetooth');
    const uuid = beacon?.beacon_uuid || '00000000-0000-0000-0000-000000000001';
    try {
      const res = await ApiService.scenicCheckBeacon(this.mapData.id, uuid, beacon?.beacon_major, beacon?.beacon_minor, -55);
      const count = res.matched?.length || 0;
      this.toast(count ? `蓝牙命中 ${count} 个触发点` : '未检测到蓝牙信标');
      const eventId = res.triggers?.find((t: any) => t?.event?.event?.id)?.event?.event?.id;
      if (eventId) setTimeout(() this.onEvent(eventId), 800);
    } catch (e: any) {
      this.toast(String(e));
    }
  }

  private getLocation(): Promise<{ latitude: number; longitude: number } | null> {
    return new Promise((resolve) => {
      const wx = (globalThis as any).wx;
      if (wx?.getLocation) {
        wx.getLocation({ type: 'gcj02', success: (r: any) => resolve({ latitude: r.latitude, longitude: r.longitude }), fail: () => resolve(null) });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
          () => resolve(null),
        );
        return;
      }
      resolve(null);
    });
  }

  protected async onShow() {
    try {
      const scenicRes = await ApiService.scenicList();
      this.scenicMaps = scenicRes.maps || [];
      this.renderScenicList();

      const res = await ApiService.mapEnter();
      this.applyMapResponse(res, res.map?.map_type === 'scenic');
    } catch (e: any) {
      this.toast(String(e));
    }
  }
}
