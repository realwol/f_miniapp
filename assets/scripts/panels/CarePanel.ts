import { Node, Color } from 'cc';
import { BasePanel } from './BasePanel';
import { GameStore } from '../core/GameStore';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

const ACTIONS = [
  { type: 'feed', icon: '🍰', label: '喂食', color: new Color(255, 220, 235, 255) },
  { type: 'play', icon: '🎮', label: '玩耍', color: Theme.accentLight },
  { type: 'dress', icon: '👗', label: '换装', color: Theme.primaryLight },
  { type: 'talk', icon: '💬', label: '聊天', color: Theme.gemLight },
  { type: 'rest', icon: '😴', label: '休息', color: new Color(220, 245, 235, 255) },
];

export class CarePanel extends BasePanel {
  private statLabel: any;
  private resultLabel: any;

  constructor(parent: Node, onBack: () => void) {
    super('CarePanel', parent);
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('care', onBack);

    const card = UIBuilder.createOrnateCard(this.content, 660, 180, 'StatCard');
    card.setPosition(0, 280);
    this.statLabel = UIBuilder.createLabel(card, '', Theme.fontBody, Theme.textDark, 620);
    this.statLabel.node.setPosition(0, 0);

    ACTIONS.forEach((a, i) => {
      const tile = UIBuilder.createIconTile(this.content, a.icon, a.label, a.color, 140, 130);
      const col = i % 3;
      const row = Math.floor(i / 3);
      tile.setPosition(-160 + col * 160, 40 - row * 150);
      UIBuilder.makeClickable(tile, () => this.doCare(a.type));
    });

    const resultCard = UIBuilder.createOrnateCard(this.content, 660, 100, 'Result');
    resultCard.setPosition(0, -320);
    this.resultLabel = UIBuilder.createLabel(resultCard, '选择互动方式，陪伴她成长~', Theme.fontSmall, Theme.textLight, 620);
    this.resultLabel.node.setPosition(0, 0);
  }

  private updateStats() {
    const c = GameStore.character;
    if (!c) return;
    this.statLabel.string =
      `${c.name}  ·  Lv.${c.level}\n` +
      `💗 心情 ${c.mood}   ⚡ 体力 ${c.energy}   💕 好感 ${c.affection}\n` +
      `✨ 魅力 ${c.charm}   📚 智力 ${c.intelligence}`;
  }

  private async doCare(action_type: string) {
    const c = GameStore.character;
    if (!c) return;
    try {
      const res = await ApiService.care(c.id, action_type);
      const ch = res.changes || {};
      this.resultLabel.string = '✨ ' + Object.keys(ch).map((k) => `${k} +${ch[k]}`).join('   ');
      if (res.new_achievements?.length) this.toast(`🏆 解锁成就：${res.new_achievements[0].title}`);
      await GameStore.refreshAll();
      this.updateStats();
    } catch (e: any) {
      this.toast(String(e));
    }
  }

  protected onShow() {
    this.updateStats();
  }
}
