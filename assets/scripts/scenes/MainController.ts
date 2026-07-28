import { _decorator, Component, Node, director } from 'cc';
import { ApiService } from '../core/ApiService';
import { GameStore } from '../core/GameStore';
import { UIBuilder } from '../core/UIBuilder';
import { GameShell } from '../core/GameShell';
import { HubPanel } from '../panels/HubPanel';
import { MapPanel } from '../panels/MapPanel';
import { MapEventPanel } from '../panels/MapEventPanel';
import { CarePanel } from '../panels/CarePanel';
import { StoryPanel } from '../panels/StoryPanel';
import { LearningPanel } from '../panels/LearningPanel';
import { SkillDetailPanel } from '../panels/SkillDetailPanel';
import { RoomPanel } from '../panels/RoomPanel';
import { ShopPanel } from '../panels/ShopPanel';
import { ProfilePanel } from '../panels/ProfilePanel';
import { AchievementPanel } from '../panels/AchievementPanel';
import { ActivityTracker } from '../core/ActivityTracker';

const { ccclass } = _decorator;

/** 子页面隐藏顶栏/底栏 */
const OVERLAY_PANELS = new Set(['event', 'skill', 'story', 'learning', 'room', 'achievements']);

@ccclass('MainController')
export class MainController extends Component {
  private uiRoot!: Node;
  private shell: GameShell | null = null;
  private panels: Record<string, { show: () => void; hide: () => void }> = {};
  private onRefresh = () => this.shell?.updateResources();
  private activePanel = 'hub';
  private navHistory: string[] = [];

  onLoad() {
    const root = this.node.getChildByName('UIRoot');
    this.uiRoot = root || this.node;
    UIBuilder.drawDreamyBg(this.uiRoot, 750, 1334);

    // 先创建外壳，避免面板初始化时 refresh 找不到 shell
    try {
      this.shell = new GameShell(this.uiRoot, (tab) => this.navigate(tab));
      this.shell.node.setSiblingIndex(9999);
    } catch (e) {
      console.error('[MainController] GameShell init failed:', e);
      this.shell = null;
    }

    GameStore.on('refresh', this.onRefresh);

    const goBack = () => this.goBack();

    this.panels.hub = new HubPanel(this.uiRoot, (p) => this.navigate(p));
    this.panels.map = new MapPanel(this.uiRoot, goBack, (eventId) => {
      (this.panels.event as MapEventPanel).open(eventId);
      this.navigate('event');
    });
    this.panels.event = new MapEventPanel(this.uiRoot, goBack, goBack);
    this.panels.care = new CarePanel(this.uiRoot, goBack);
    this.panels.story = new StoryPanel(this.uiRoot, goBack);
    this.panels.learning = new LearningPanel(this.uiRoot, goBack, (id) => {
      (this.panels.skill as SkillDetailPanel).open(id);
      this.navigate('skill');
    });
    this.panels.skill = new SkillDetailPanel(this.uiRoot, goBack);
    this.panels.room = new RoomPanel(this.uiRoot, goBack);
    this.panels.shop = new ShopPanel(this.uiRoot, goBack);
    this.panels.profile = new ProfilePanel(this.uiRoot, goBack);
    this.panels.achievements = new AchievementPanel(this.uiRoot, goBack);

    this.navigate('hub', { resetHistory: true });
  }

  onDestroy() {
    GameStore.off('refresh', this.onRefresh);
    this.shell?.destroy();
    this.shell = null;
  }

  async start() {
    if (!GameStore.user) {
      if (!ApiService.token) {
        director.loadScene('Boot');
        return;
      }
      try {
        await GameStore.loadGame();
      } catch (e) {
        console.error('[MainController] load game failed:', e);
        GameStore.logout();
        director.loadScene('Boot');
        return;
      }
    }
    if (GameStore.requiresCustomization()) {
      director.loadScene('Boot');
      return;
    }
    this.shell?.updateResources();
  }

  navigate(panel: string, opts?: { fromBack?: boolean; resetHistory?: boolean }) {
    if (opts?.resetHistory) {
      this.navHistory = [];
    } else if (!opts?.fromBack && this.activePanel && this.activePanel !== panel) {
      this.navHistory.push(this.activePanel);
    }

    this.activePanel = panel;
    Object.values(this.panels).forEach((p) => p.hide());
    GameStore.currentPanel = panel;
    ActivityTracker.trackNavigation(opts?.fromBack ? 'back' : (this.navHistory[this.navHistory.length - 1] || 'none'), panel);
    const p = this.panels[panel];
    if (p) p.show();

    if (!this.shell) return;

    const showChrome = !OVERLAY_PANELS.has(panel);
    this.shell.setChromeVisible(showChrome);
    this.shell.setActiveTab(panel);
    this.shell?.updateResources();
  }

  goBack() {
    const prev = this.navHistory.pop();
    if (prev) {
      this.navigate(prev, { fromBack: true });
    } else if (this.activePanel !== 'hub') {
      this.navigate('hub', { fromBack: true });
    }
  }
}
