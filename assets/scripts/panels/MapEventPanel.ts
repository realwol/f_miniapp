import { Node } from 'cc';
import { BasePanel } from './BasePanel';
import { GameStore } from '../core/GameStore';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class MapEventPanel extends BasePanel {
  private eventId = 0;
  private eventData: any = null;
  private contentLabel: any;
  private onDone: () => void;

  constructor(parent: Node, onBack: () => void, onDone: () => void) {
    super('MapEventPanel', parent);
    this.onDone = onDone;
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('event', onBack);
    const card = UIBuilder.createOrnateCard(this.content, 680, 560, 'EventCard');
    card.setPosition(0, 40);
    this.contentLabel = UIBuilder.createLabel(card, '', Theme.fontBody, Theme.textDark, 620);
    this.contentLabel.node.setPosition(0, 60);

    const startBtn = UIBuilder.createGemButton(this.content, '开始事件', 280, 64, 'primary');
    startBtn.setPosition(0, -280);
    startBtn.on('click', () => this.start());

    const winBtn = UIBuilder.createGemButton(this.content, '✅ 胜利', 220, 56, 'gold');
    winBtn.setPosition(-130, -370);
    winBtn.on('click', () => this.complete('success'));

    const failBtn = UIBuilder.createGemButton(this.content, '失败', 180, 56, 'soft');
    failBtn.setPosition(130, -370);
    failBtn.on('click', () => this.complete('fail'));
  }

  open(eventId: number) {
    this.eventId = eventId;
    this.show();
  }

  private async loadEvent() {
    const res = await ApiService.mapEvents();
    this.eventData = (res.events || []).find((e: any) => e.id === this.eventId);
    if (!this.eventData) { this.contentLabel.string = '事件不存在'; return; }
    const snap = this.eventData.event_snapshot || {};
    const content = snap.content || {};
    let text = `${GameStore.eventTypeLabel(snap.event_type)}\n\n${snap.name}\n${snap.description || ''}\n`;
    (content.dialogues || []).forEach((d: any) => { text += `\n${d.speaker}：${d.text}`; });
    if (content.enemy) text += `\n\n⚔️ ${content.enemy}  HP ${content.hp}`;
    this.contentLabel.string = text;
  }

  private async start() {
    try {
      await ApiService.startMapEvent(this.eventId);
      this.toast('事件开始！');
    } catch (e: any) { this.toast(String(e)); }
  }

  private async complete(outcome: 'success' | 'fail') {
    try {
      const res = await ApiService.completeMapEvent(this.eventId, outcome);
      if (outcome === 'success' && res.rewards) {
        this.toast(`获得 🪙${res.rewards.coins || 0}  ✨${res.rewards.exp || 0}`);
      }
      await GameStore.refreshAll();
      this.hide();
      this.onDone();
    } catch (e: any) { this.toast(String(e)); }
  }

  protected onShow() { this.loadEvent(); }
}
