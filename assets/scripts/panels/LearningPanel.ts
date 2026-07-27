import { Node, Label } from 'cc';
import { BasePanel } from './BasePanel';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class LearningPanel extends BasePanel {
  private listContent: Node | null = null;
  private onSkillDetail: (id: number) => void;

  constructor(parent: Node, onBack: () => void, onSkillDetail: (id: number) => void) {
    super('LearningPanel', parent);
    this.onSkillDetail = onSkillDetail;
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('learning', onBack);
    const { scroll, content } = UIBuilder.createScrollList(this.content, 680, 820);
    scroll.setPosition(0, -60);
    this.listContent = content;
  }

  protected async onShow() {
    this.listContent!.removeAllChildren();
    try {
      const res = await ApiService.learningCategories();
      (res.categories || []).forEach((cat: any) => {
        const header = UIBuilder.createOrnateCard(this.listContent!, 640, 88, 'CatHeader');
        UIBuilder.createLabel(header, `${cat.icon_url} ${cat.name}  Lv.${cat.skill_level}`, Theme.fontBody, Theme.primaryDark, 400, Label.HorizontalAlign.LEFT).node.setPosition(-80, 0);
        const detailBtn = UIBuilder.createGemButton(header, '详情', 120, 44, 'soft');
        detailBtn.setPosition(240, 0);
        detailBtn.on('click', () => this.onSkillDetail(cat.id));

        (cat.courses || []).forEach((course: any) => {
          const st = course.progress?.status === 'completed' ? '✅' : course.unlocked ? '▶' : '🔒';
          const row = UIBuilder.createListRow(
            this.listContent!,
            `${st} ${course.title}`,
            `奖励 +${course.reward_exp} 经验`,
            '',
            640, 84,
          );
          if (course.unlocked && course.progress?.status !== 'completed') {
            const sBtn = UIBuilder.createGemButton(row, '学', 52, 40, 'soft');
            sBtn.setPosition(240, 0);
            sBtn.on('click', () => this.doCourse(course.id, 'start'));
            const cBtn = UIBuilder.createGemButton(row, '完', 52, 40, 'primary');
            cBtn.setPosition(170, 0);
            cBtn.on('click', () => this.doCourse(course.id, 'complete'));
          }
        });
      });
    } catch (e: any) { this.toast(String(e)); }
  }

  private async doCourse(id: number, action: 'start' | 'complete') {
    try {
      if (action === 'start') {
        await ApiService.startCourse(id);
        this.toast('开始学习~');
      } else {
        const res = await ApiService.completeCourse(id);
        this.toast(`完成！+${res.rewards?.exp || 0} 经验`);
        this.onShow();
      }
    } catch (e: any) { this.toast(String(e)); }
  }
}
