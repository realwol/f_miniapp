import { Node, Label, EditBox } from 'cc';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';
import {
  APPEARANCE_OPTIONS,
  CustomizeChoices,
  DEFAULT_CHOICES,
  appearanceAvatarText,
  appearanceSummary,
} from '../core/CharacterAppearance';

/** 首次注册 — 形象定制 */
export class CustomizeUI {
  readonly node: Node;
  private choices: CustomizeChoices = { ...DEFAULT_CHOICES };
  private previewAvatar!: Label;
  private previewSummary!: Label;
  private nameField!: EditBox;
  private errorLabel!: Label;
  private onComplete: () => Promise<void>;

  constructor(parent: Node, onComplete: () => Promise<void>) {
    this.onComplete = onComplete;
    this.node = new Node('CustomizeUI');
    UIBuilder.attachUI(this.node, parent);
    UIBuilder.ensureUITransform(this.node, 750, 1334);
    this.node.active = false;
    this.build();
  }

  private build() {
    UIBuilder.drawDreamyBg(this.node, 750, 1334);
    const root = UIBuilder.createCanvasRoot('CustomizeRoot', this.node, 750, 1334);

    UIBuilder.createLabel(root, '✨ 创建你的伙伴', Theme.fontTitle, Theme.primaryDark, 680).node.setPosition(0, 560);
    UIBuilder.createLabel(root, '选择性别、发型、性格、脸型与身高', Theme.fontTiny, Theme.textLight, 680).node.setPosition(0, 515);

    const previewCard = UIBuilder.createOrnateCard(root, 260, 300, 'Preview');
    previewCard.setPosition(-220, 300);
    this.previewAvatar = UIBuilder.createLabel(previewCard, '🌸', 72, Theme.primary, 220);
    this.previewAvatar.node.setPosition(0, 30);
    this.previewSummary = UIBuilder.createLabel(previewCard, '', Theme.fontTiny, Theme.textLight, 230);
    this.previewSummary.node.setPosition(0, -100);

    const form = new Node('Form');
    UIBuilder.attachUI(form, root);
    form.setPosition(120, 280);
    UIBuilder.ensureUITransform(form, 420, 520);

    const nameRow = UIBuilder.createTextField(form, '给伙伴起个名字', 400, 60, false, false, Theme.fontBody);
    nameRow.node.setPosition(0, 220);
    this.nameField = nameRow.editBox;
    this.nameField.string = this.choices.name;

    let y = 150;
    const sections: { key: keyof typeof APPEARANCE_OPTIONS; title: string }[] = [
      { key: 'gender', title: '性别' },
      { key: 'hairstyle', title: '发型' },
      { key: 'personality', title: '性格' },
      { key: 'face', title: '脸型' },
      { key: 'height', title: '身高' },
    ];

    sections.forEach((section) => {
      UIBuilder.createLabel(form, section.title, Theme.fontSmall, Theme.text, 120, Label.HorizontalAlign.LEFT)
        .node.setPosition(-150, y);
      y -= 36;
      const opts = APPEARANCE_OPTIONS[section.key];
      opts.forEach((opt, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const btn = UIBuilder.createGemButton(form, `${opt.emoji} ${opt.label}`, 190, 48, 'soft');
        btn.setPosition(-100 + col * 200, y - row * 56);
        UIBuilder.makeClickable(btn, () => {
          this.choices[section.key] = opt.id;
          this.refreshPreview();
        });
      });
      y -= Math.ceil(opts.length / 2) * 56 + 20;
    });

    const confirm = UIBuilder.createGemButton(root, '开始冒险 ✨', 520, 72, 'primary');
    confirm.setPosition(0, -520);
    UIBuilder.makeClickable(confirm, () => this.submit());

    this.errorLabel = UIBuilder.createLabel(root, '', Theme.fontSmall, Theme.danger, 640);
    this.errorLabel.node.setPosition(0, -590);

    this.refreshPreview();
  }

  private refreshPreview() {
    this.previewAvatar.string = appearanceAvatarText(this.choices as any, 'teen');
    this.previewSummary.string = appearanceSummary(this.choices as any);
  }

  private setError(msg: string) {
    this.errorLabel.string = msg;
  }

  private async submit() {
    this.choices.name = this.nameField.string.trim() || DEFAULT_CHOICES.name;
    this.setError('');
    try {
      await ApiService.customizeCharacter(this.choices);
      await this.onComplete();
    } catch (e: any) {
      this.setError(e?.message || String(e));
    }
  }

  show() {
    this.node.active = true;
    this.refreshPreview();
  }

  hide() {
    this.node.active = false;
  }

  destroy() {
    this.node.destroy();
  }
}
