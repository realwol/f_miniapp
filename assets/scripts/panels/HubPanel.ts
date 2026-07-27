import { Node, Label, Color, tween, Vec3 } from 'cc';
import { BasePanel } from './BasePanel';
import { GameStore } from '../core/GameStore';
import { UIBuilder } from '../core/UIBuilder';
import { Theme, STAGE_LABEL } from '../core/UITheme';
import { appearanceAvatarText, appearanceSummary } from '../core/CharacterAppearance';
import { ApiService } from '../core/ApiService';

/** 首页 — 奇迹暖暖风主界面 */
export class HubPanel extends BasePanel {
  private onNavigate: (panel: string) => void;
  private spotlight!: ReturnType<typeof UIBuilder.createCharacterSpotlight>;
  private expLabel!: Label;

  constructor(parent: Node, onNavigate: (panel: string) => void) {
    super('HubPanel', parent);
    this.onNavigate = onNavigate;
    this.buildUI();
    GameStore.on('refresh', this.updateStatus, this);
  }

  private buildUI() {
    this.spotlight = UIBuilder.createCharacterSpotlight(this.content);

    const expCard = UIBuilder.createOrnateCard(this.content, 640, 56, 'ExpBar');
    expCard.setPosition(0, -310);
    this.expLabel = UIBuilder.createLabel(expCard, '经验加载中...', Theme.fontTiny, Theme.textLight, 600);
    this.expLabel.node.setPosition(0, 0);

    const features = [
      { icon: '📖', label: '星愿剧情', panel: 'story', color: Theme.accentLight },
      { icon: '🎓', label: '优雅学堂', panel: 'learning', color: new Color(200, 230, 255, 255) },
      { icon: '🏠', label: '梦幻小窝', panel: 'room', color: new Color(255, 235, 220, 255) },
      { icon: '🏆', label: '荣耀殿堂', panel: 'achievements', color: new Color(255, 240, 200, 255) },
      { icon: '🗺️', label: '幻境地图', panel: 'map', color: new Color(220, 255, 230, 255) },
      { icon: '💝', label: '心动日常', panel: 'care', color: Theme.primaryLight },
      { icon: '🛍️', label: '精品衣橱', panel: 'shop', color: new Color(255, 228, 240, 255) },
      { icon: '👑', label: '我的名片', panel: 'profile', color: Theme.gemLight },
    ];

    features.forEach((f, i) => {
      const col = i % 4;
      const row = Math.floor(i / 4);
      const tile = UIBuilder.createIconTile(this.content, f.icon, f.label, f.color, 158, 130);
      tile.setPosition(-243 + col * 162, -400 - row * 142);
      UIBuilder.makeClickable(tile, () => this.onNavigate(f.panel));
    });

    const checkIn = UIBuilder.createGemButton(this.content, '📅 签到', 120, 44, 'gold');
    checkIn.setPosition(280, 480);
    checkIn.on('click', () => this.doCheckIn());

    const banner = UIBuilder.createOrnateCard(this.content, 640, 72, 'Banner');
    banner.setPosition(0, 480);
    UIBuilder.createLabel(banner, '✨ 每日登录有礼 · 连续签到奖励翻倍', Theme.fontTiny, Theme.primaryDark, 600);
  }

  private updateStatus() {
    const u = GameStore.user;
    const c = GameStore.character;
    if (!u || !c) {
      this.spotlight.name.string = '加载中...';
      return;
    }

    this.spotlight.avatar.string = appearanceAvatarText(c.appearance, c.stage);
    this.spotlight.name.string = c.name;
    this.spotlight.stage.string = appearanceSummary(c.appearance) || STAGE_LABEL[c.stage] || GameStore.stageLabel(c.stage);

    const pct = (v: number) => Math.min(100, Math.max(0, v));
    UIBuilder.setStatBar(this.spotlight.mood, pct(c.mood), Theme.primary);
    UIBuilder.setStatBar(this.spotlight.energy, pct(c.energy), Theme.energy);
    UIBuilder.setStatBar(this.spotlight.affection, pct(c.affection), Theme.gem);

    const expPct = u.exp_to_next_level
      ? Math.round((u.total_exp / u.exp_to_next_level) * 100) : 0;
    this.expLabel.string = `⭐ Lv.${u.user_level}  经验 ${u.total_exp}/${u.exp_to_next_level} (${expPct}%)`;
  }

  private async doCheckIn() {
    try {
      const res = await ApiService.checkIn();
      this.toast(`签到成功 · +${res.reward?.coins || 0} 金币 ✨`);
      await GameStore.refreshAll();
    } catch (e: any) {
      this.toast(String(e));
    }
  }

  protected onShow() {
    this.updateStatus();
    tween(this.spotlight.node).to(0.5, { scale: new Vec3(1.02, 1.02, 1) }).to(0.3, { scale: new Vec3(1, 1, 1) }).start();
  }
}
