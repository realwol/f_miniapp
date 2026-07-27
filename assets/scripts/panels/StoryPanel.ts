import { Node, Label } from 'cc';
import { BasePanel } from './BasePanel';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class StoryPanel extends BasePanel {
  private listContent: Node | null = null;
  private detailCard: Node | null = null;
  private detailLabel: any;
  private currentEpisodeId = 0;
  private onBack: () => void;

  constructor(parent: Node, onBack: () => void) {
    super('StoryPanel', parent);
    this.onBack = onBack;
    this.buildUI();
  }

  private buildUI() {
    this.addPageHeader('story', () => {
      if (this.detailCard?.active) { this.showList(); return; }
      this.onBack();
    });

    const { scroll, content } = UIBuilder.createScrollList(this.content, 680, 780);
    scroll.setPosition(0, -40);
    this.listContent = content;

    this.detailCard = UIBuilder.createOrnateCard(this.content, 680, 780, 'Detail');
    this.detailCard.setPosition(0, -40);
    this.detailCard.active = false;
    this.detailLabel = UIBuilder.createLabel(this.detailCard, '', Theme.fontBody, Theme.textDark, 620);
    this.detailLabel.node.setPosition(0, 100);

    const startBtn = UIBuilder.createGemButton(this.detailCard, '开始剧情', 260, 60, 'primary');
    startBtn.setPosition(0, -220);
    startBtn.on('click', () => this.startEpisode());

    const completeBtn = UIBuilder.createGemButton(this.detailCard, '完成章节', 260, 60, 'gold');
    completeBtn.setPosition(0, -300);
    completeBtn.on('click', () => this.completeEpisode());
  }

  private showList() {
    this.detailCard!.active = false;
    this.listContent!.parent!.active = true;
  }

  private showDetail(episode: any) {
    this.currentEpisodeId = episode.id;
    this.listContent!.parent!.active = false;
    this.detailCard!.active = true;
    let text = `${episode.title}\n\n${episode.content}\n`;
    (episode.dialogues || []).forEach((d: any) => { text += `\n${d.speaker}：${d.text}`; });
    text += `\n\n🎁 奖励  🪙${episode.coins_reward}  ✨${episode.exp_reward}`;
    this.detailLabel.string = text;
  }

  private async startEpisode() {
    try {
      await ApiService.startEpisode(this.currentEpisodeId);
      this.toast('剧情已开始~');
    } catch (e: any) { this.toast(String(e)); }
  }

  private async completeEpisode() {
    try {
      const res = await ApiService.completeEpisode(this.currentEpisodeId);
      this.toast(`章节完成！+${res.rewards?.coins || 0} 金币`);
      this.showList();
      this.loadChapters();
    } catch (e: any) { this.toast(String(e)); }
  }

  private async loadChapters() {
    this.listContent!.removeAllChildren();
    try {
      const res = await ApiService.storyChapters();
      (res.chapters || []).forEach((ch: any) => {
        const chCard = UIBuilder.createOrnateCard(this.listContent!, 640, 72, 'Chapter');
        UIBuilder.createLabel(chCard, `📚 ${ch.title}`, Theme.fontBody, Theme.primaryDark, 600, Label.HorizontalAlign.LEFT).node.setPosition(-20, 0);
        (ch.episodes || []).forEach((ep: any) => {
          const status = ep.progress?.status === 'completed' ? '✅' : ep.unlocked ? '▶' : '🔒';
          const row = UIBuilder.createListRow(this.listContent!, `${status} ${ep.title}`, ep.description || '', '', 640, 80);
          if (ep.unlocked) UIBuilder.makeClickable(row, () => this.showDetail(ep));
        });
      });
    } catch (e: any) { this.toast(String(e)); }
  }

  protected onShow() { this.showList(); this.loadChapters(); }
}
