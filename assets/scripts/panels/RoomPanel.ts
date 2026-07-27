import { Node } from 'cc';
import { BasePanel } from './BasePanel';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';

export class RoomPanel extends BasePanel {
  private infoLabel: any;
  private listContent: Node | null = null;

  constructor(parent: Node, onBack: () => void) {
    super('RoomPanel', parent);
    this.buildUI(onBack);
  }

  private buildUI(onBack: () => void) {
    this.addPageHeader('room', onBack);

    const roomVisual = UIBuilder.createOrnateCard(this.content, 660, 320, 'RoomView');
    roomVisual.setPosition(0, 240);
    UIBuilder.createLabel(roomVisual, '🛋️   🪴   💡   🛏️   🧸', 48, Theme.primary, 600).node.setPosition(0, 40);
    UIBuilder.createLabel(roomVisual, '~ 温馨浪漫小窝 ~', Theme.fontSmall, Theme.textLight, 400).node.setPosition(0, -60);

    const infoCard = UIBuilder.createOrnateCard(this.content, 660, 100, 'RoomInfo');
    infoCard.setPosition(0, 60);
    this.infoLabel = UIBuilder.createLabel(infoCard, '', Theme.fontSmall, Theme.textDark, 620);
    this.infoLabel.node.setPosition(0, 0);

    const { scroll, content } = UIBuilder.createScrollList(this.content, 680, 380);
    scroll.setPosition(0, -220);
    this.listContent = content;
  }

  protected async onShow() {
    try {
      const [room, shop] = await Promise.all([ApiService.room(), ApiService.roomShop()]);
      this.infoLabel.string =
        `${room.room_name}\n舒适度 ${room.comfort}  ·  美观度 ${room.beauty}  ·  壁纸 ${room.wallpaper}`;

      this.listContent!.removeAllChildren();
      (shop.decorations || []).slice(0, 10).forEach((d: any) => {
        const row = UIBuilder.createListRow(this.listContent!, `${d.icon_url} ${d.name}`, d.slot_type || '', `🪙 ${d.price_coins}`, 640, 88);
        const buyBtn = UIBuilder.createGemButton(row, '买', 56, 40, 'gold');
        buyBtn.setPosition(220, 0);
        buyBtn.on('click', async () => {
          try {
            await ApiService.buyDecoration(d.id);
            this.toast('购买成功 ✨');
            this.onShow();
          } catch (e: any) { this.toast(String(e)); }
        });
        const placeBtn = UIBuilder.createGemButton(row, '放', 56, 40, 'soft');
        placeBtn.setPosition(140, 0);
        placeBtn.on('click', async () => {
          try {
            const slot = ['wallpaper', 'floor'].includes(d.slot_type) ? d.slot_type : 'furniture';
            await ApiService.placeDecoration(d.id, slot);
            this.toast('放置成功~');
            this.onShow();
          } catch (e: any) { this.toast(String(e)); }
        });
      });
    } catch (e: any) { this.toast(String(e)); }
  }
}
