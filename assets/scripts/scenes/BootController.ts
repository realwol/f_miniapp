import { _decorator, Component, director, Node, Label, Graphics } from 'cc';

import { ApiService } from '../core/ApiService';

import { GameStore } from '../core/GameStore';

import { UIBuilder } from '../core/UIBuilder';

import { Theme } from '../core/UITheme';

import { AuthUI, AuthFormResult } from './AuthUI';

import { CustomizeUI } from './CustomizeUI';

import { loginWithWechat } from '../core/WechatAuth';
import { ActivityTracker } from '../core/ActivityTracker';



const { ccclass } = _decorator;



@ccclass('BootController')

export class BootController extends Component {

  private uiRoot!: Node;

  private authUI: AuthUI | null = null;

  private customizeUI: CustomizeUI | null = null;

  private loadingNode: Node | null = null;

  private loadingLabel: Label | null = null;

  private progressFill: Graphics | null = null;



  onLoad() {

    this.uiRoot = this.node.getChildByName('UIRoot') || this.node;

    ApiService.configure();



    this.authUI = new AuthUI(this.uiRoot, (mode, data) => this.handleAuth(mode, data));

    this.customizeUI = new CustomizeUI(this.uiRoot, () => this.afterCustomization());

    this.authUI.node.setSiblingIndex(100);

    this.customizeUI.node.setSiblingIndex(150);

    this.buildLoadingOverlay();

    this.loadingNode?.setSiblingIndex(2000);

  }



  async start() {
    ActivityTracker.trackScene('Boot');
    if (await this.tryAutoLogin()) return;

    this.authUI?.show();

  }



  private buildLoadingOverlay() {

    this.loadingNode = new Node('LoadingOverlay');

    UIBuilder.attachUI(this.loadingNode, this.uiRoot);

    this.loadingNode.active = false;



    const barWrap = UIBuilder.createOrnateCard(this.loadingNode, 480, 40, 'LoadBar');

    barWrap.setPosition(0, -40);

    const fillNode = new Node('Fill');

    UIBuilder.attachUI(fillNode, barWrap);

    fillNode.setPosition(-210, 0);

    UIBuilder.ensureUITransform(fillNode, 20, 16);

    this.progressFill = fillNode.addComponent(Graphics);

    UIBuilder.fillRect(this.progressFill, 40, 16, Theme.primary, 8);



    this.loadingLabel = UIBuilder.createLabel(this.loadingNode, '正在进入幻境...', Theme.fontBody, Theme.text);

    this.loadingLabel.node.setPosition(0, -90);

  }



  private async tryAutoLogin(): Promise<boolean> {

    if (!ApiService.token) return false;

    try {

      this.showLoading('验证登录状态...');

      await GameStore.loadGame();

      this.authUI?.hide();

      if (GameStore.requiresCustomization()) {

        this.hideLoading();

        this.showCustomize();

        return true;

      }

      await this.enterMain('欢迎回来 ✨');

      return true;

    } catch (_) {

      ApiService.clearToken();

      this.hideLoading();

      return false;

    }

  }



  private async handleAuth(mode: 'sms' | 'wechat', data: AuthFormResult) {

    this.showLoading(mode === 'wechat' ? '微信授权中...' : '登录中...');

    try {

      this.animateProgress(0.4);



      if (mode === 'wechat') {

        await loginWithWechat();

      } else {

        await ApiService.loginWithSms(data.phone, data.code);

      }



      this.animateProgress(0.7);

      await GameStore.loadGame();

      this.authUI?.hide();

      if (GameStore.requiresCustomization()) {

        this.hideLoading();

        this.showCustomize();

        return;

      }

      await this.enterMain(mode === 'wechat' ? '微信登录成功 ✨' : '登录成功 ✨');

    } catch (e) {

      this.hideLoading();

      throw e;

    }

  }



  private showCustomize() {

    this.customizeUI?.show();

  }



  private async afterCustomization() {

    this.showLoading('形象创建完成...');

    await GameStore.refreshAll();

    await ApiService.mapEnter().catch(() => null);

    this.customizeUI?.hide();

    await this.enterMain('欢迎来到花语心途 ✨');

  }



  private async enterMain(message: string) {

    ActivityTracker.trackScene('Main');
    ActivityTracker.flush();

    this.animateProgress(1);

    if (this.loadingLabel) this.loadingLabel.string = message;

    await this.delay(500);

    director.loadScene('Main');

  }



  private showLoading(text: string) {

    if (this.loadingNode) this.loadingNode.active = true;

    if (this.loadingLabel) this.loadingLabel.string = text;

    this.animateProgress(0.15);

  }



  private hideLoading() {

    if (this.loadingNode) this.loadingNode.active = false;

  }



  private animateProgress(ratio: number) {

    if (!this.progressFill) return;

    UIBuilder.fillRect(this.progressFill, 20 + 420 * ratio, 16, Theme.primary, 8);

  }



  private delay(ms: number) {

    return new Promise((r) => setTimeout(r, ms));

  }

}


