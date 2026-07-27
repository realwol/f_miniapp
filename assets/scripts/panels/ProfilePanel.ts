import { Node, Label, director } from 'cc';
import { BasePanel } from './BasePanel';
import { GameStore } from '../core/GameStore';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class ProfilePanel extends BasePanel {
  private infoLabel: any;
  private walletLabel: any;

  constructor(parent: Node, onBack: () => void) {
    super('ProfilePanel', parent);
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('profile', onBack);

    const avatarCard = UIBuilder.createOrnateCard(this.content, 200, 200, 'Avatar');
    avatarCard.setPosition(0, 300);
    UIBuilder.createLabel(avatarCard, '👑', 80, Theme.gold, 160).node.setPosition(0, 20);

    const card = UIBuilder.createOrnateCard(this.content, 660, 280, 'Info');
    card.setPosition(0, 80);
    this.infoLabel = UIBuilder.createLabel(card, '', Theme.fontBody, Theme.textDark, 620);
    this.infoLabel.node.setPosition(0, 20);

    const walletCard = UIBuilder.createOrnateCard(this.content, 660, 320, 'Wallet');
    walletCard.setPosition(0, -180);
    this.walletLabel = UIBuilder.createLabel(walletCard, '', Theme.fontSmall, Theme.textLight, 620, Label.HorizontalAlign.LEFT);
    this.walletLabel.node.setPosition(0, 0);

    const logoutBtn = UIBuilder.createGemButton(this.content, '🚪 退出登录', 280, 52, 'soft');
    logoutBtn.setPosition(0, -480);
    UIBuilder.makeClickable(logoutBtn, () => this.doLogout());
  }

  private async doLogout() {
    try {
      await ApiService.logout();
    } catch (_) { /* ignore */ }
    GameStore.logout();
    director.loadScene('Boot');
  }

  protected async onShow() {
    await GameStore.refreshAll();
    const u = GameStore.user;
    if (u) {
      const accountLine = u.account ? `📧 账号 ${u.account}\n\n` : '';
      this.infoLabel.string =
        `${accountLine}🌸 ${u.nickname}\n\n` +
        `⭐ 等级 Lv.${u.user_level}\n` +
        `✨ 经验 ${u.total_exp} / ${u.exp_to_next_level}\n\n` +
        `🪙 金币 ${u.coins}    💎 钻石 ${u.gems}\n` +
        `📅 连续签到 ${u.login_streak} 天`;
    }
    try {
      const w = await ApiService.wallet();
      let log = '── 最近金币记录 ──\n\n';
      (w.recent_coins || []).slice(0, 6).forEach((t: any) => {
        log += `${t.description || t.source}  ${t.amount > 0 ? '+' : ''}${t.amount}\n`;
      });
      this.walletLabel.string = log;
    } catch (_) { /* ignore */ }
  }
}
