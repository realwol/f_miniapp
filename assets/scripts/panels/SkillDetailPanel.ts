import { Node, Label } from 'cc';
import { BasePanel } from './BasePanel';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class SkillDetailPanel extends BasePanel {
  private skillId = 0;
  private detailLabel: any;

  constructor(parent: Node, onBack: () => void) {
    super('SkillDetailPanel', parent);
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('skill', onBack);
    const card = UIBuilder.createOrnateCard(this.content, 680, 820, 'Detail');
    card.setPosition(0, -40);
    this.detailLabel = UIBuilder.createLabel(card, '', Theme.fontBody, Theme.textDark, 620, Label.HorizontalAlign.LEFT);
    this.detailLabel.node.setPosition(0, 40);
  }

  open(skillId: number) {
    this.skillId = skillId;
    this.show();
  }

  protected async onShow() {
    try {
      const res = await ApiService.skillDetail(this.skillId);
      const cat = res.category;
      const skill = res.skill;
      const prog = res.progress;
      let text = `${cat.icon_url} ${cat.name}\n\n`;
      text += `⭐ 技能等级 Lv.${skill.level}\n`;
      text += `技能点 ${skill.skill_points} / ${skill.exp_to_next_level}\n`;
      text += `课程进度 ${prog.completed_courses}/${prog.total_courses} (${prog.percent}%)\n\n`;
      text += '── 里程碑 ──\n';
      (res.milestones || []).forEach((m: any) => {
        text += `${m.unlocked ? '✅' : '🔒'} Lv.${m.level} ${m.title}\n  ${m.description}\n`;
      });
      text += '\n── 课程 ──\n';
      (res.courses || []).forEach((c: any) => {
        const st = c.progress?.status === 'completed' ? '✅' : c.unlocked ? '▶' : '🔒';
        text += `${st} ${c.title}\n`;
      });
      this.detailLabel.string = text;
    } catch (e: any) { this.toast(String(e)); }
  }
}
