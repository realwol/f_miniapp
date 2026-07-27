import { Node, Label } from 'cc';
import { BasePanel } from './BasePanel';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class AchievementPanel extends BasePanel {
  private listContent: Node | null = null;

  constructor(parent: Node, onBack: () => void) {
    super('AchievementPanel', parent);
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('achievements', onBack);
    const { scroll, content } = UIBuilder.createScrollList(this.content, 680, 820);
    scroll.setPosition(0, -60);
    this.listContent = content;
  }

  protected async onShow() {
    this.listContent!.removeAllChildren();
    try {
      const res = await ApiService.achievements();
      const stats = res.stats || {};
      const header = UIBuilder.createOrnateCard(this.listContent!, 640, 80, 'Stats');
      UIBuilder.createLabel(header,
        `已解锁 ${stats.unlocked}/${stats.total}  ·  ${stats.progress_percent}%`,
        Theme.fontBody, Theme.primaryDark, 600).node.setPosition(0, 0);

      (res.achievements || []).forEach((a: any) => {
        const icon = a.unlocked ? '✅' : '🔒';
        const row = UIBuilder.createListRow(
          this.listContent!,
          `${icon} ${a.title}`,
          a.description,
          a.unlocked ? '已达成' : `${a.progress}/${a.condition_value}`,
          640, 96,
        );
        if (!a.unlocked) {
          const lbl = row.getComponentsInChildren(Label).pop();
          if (lbl) lbl.color = Theme.textLight;
        }
      });
    } catch (e: any) { this.toast(String(e)); }
  }
}
