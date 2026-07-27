import { Node } from 'cc';
import { BasePanel } from './BasePanel';
import { GameStore } from '../core/GameStore';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class ShopPanel extends BasePanel {
  private listContent: Node | null = null;

  constructor(parent: Node, onBack: () => void) {
    super('ShopPanel', parent);
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('shop', onBack);
    const { scroll, content } = UIBuilder.createScrollList(this.content, 680, 820);
    scroll.setPosition(0, -60);
    this.listContent = content;
  }

  protected async onShow() {
    this.listContent!.removeAllChildren();
    try {
      const res = await ApiService.shopItems();
      (res.items || []).forEach((item: any) => {
        const row = UIBuilder.createListRow(
          this.listContent!,
          item.name,
          item.description || '精选好物',
          `🪙 ${item.price_coins}`,
          640, 100,
        );
        const btn = UIBuilder.createGemButton(row, '购买', 100, 44, 'gold');
        btn.setPosition(250, 0);
        btn.on('click', async () => {
          try {
            await ApiService.purchase(item.id);
            await GameStore.refreshAll();
            this.toast(`已购入 ${item.name} ✨`);
          } catch (e: any) {
            this.toast(String(e));
          }
        });
      });
    } catch (e: any) {
      this.toast(String(e));
    }
  }
}
