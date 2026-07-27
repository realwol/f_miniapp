import { Node, Label, EditBox } from 'cc';
import { ApiService } from '../core/ApiService';
import { UIBuilder } from '../core/UIBuilder';
import { Theme } from '../core/UITheme';
import { AuthCharacterStage } from './AuthCharacterStage';
import { AuthBgm } from '../core/AuthBgm';
import { loginWithWechat } from '../core/WechatAuth';

export type AuthMode = 'sms' | 'wechat';

export interface AuthFormResult {
  phone: string;
  code: string;
}

const ov = Theme.authOverlay;
const af = Theme.authFont;

/** 登录页 — 手机验证码 + 微信授权 */
export class AuthUI {
  readonly node: Node;
  private bgLayer!: Node;
  private fgLayer!: Node;
  private characterStage: AuthCharacterStage | null = null;
  private bgm = new AuthBgm();
  private phoneField!: EditBox;
  private codeField!: EditBox;
  private setSendLabel!: (t: string) => void;
  private setSendEnabled!: (v: boolean) => void;
  private loginLabel!: Label;
  private hintLabel!: Label;
  private errorLabel!: Label;
  private statusLabel!: Label;
  private loading = false;
  private smsCooldown = 0;
  private cooldownTimer: ReturnType<typeof setInterval> | null = null;
  private onSubmit: (mode: AuthMode, data: AuthFormResult) => Promise<void>;

  constructor(parent: Node, onSubmit: (mode: AuthMode, data: AuthFormResult) => Promise<void>) {
    this.onSubmit = onSubmit;
    this.node = new Node('AuthUI');
    UIBuilder.attachUI(this.node, parent);
    UIBuilder.ensureUITransform(this.node, 750, 1334);
    this.node.active = false;
    this.build();
  }

  private build() {
    this.bgLayer = new Node('Background');
    UIBuilder.attachUI(this.bgLayer, this.node);
    UIBuilder.ensureUITransform(this.bgLayer, 750, 1334);

    this.fgLayer = new Node('Foreground');
    UIBuilder.attachUI(this.fgLayer, this.node);
    UIBuilder.ensureUITransform(this.fgLayer, 750, 1334);

    this.characterStage = new AuthCharacterStage(this.bgLayer);
    this.buildForegroundForm();
    this.bgLayer.setSiblingIndex(0);
    this.fgLayer.setSiblingIndex(10);

    this.node.on(Node.EventType.TOUCH_START, () => this.bgm.ensurePlaying(), this);

    const saved = ApiService.loadSavedAccount();
    if (saved) this.phoneField.string = saved;

    this.refreshServerStatus();
  }

  private buildForegroundForm() {
    const titleRoot = UIBuilder.createAuthSpreadTitle(this.fgLayer, '花语心途');
    titleRoot.setPosition(0, 155);

    const formRoot = new Node('FloatForm');
    UIBuilder.attachUI(formRoot, this.fgLayer);
    formRoot.setPosition(0, -300);
    UIBuilder.ensureUITransform(formRoot, 680, 520);

    const phone = UIBuilder.createTextField(
      formRoot, '请填写11位手机号', 580, 68, false, true, af.field, true,
    );
    phone.node.setPosition(0, 120);
    this.phoneField = phone.editBox;
    this.phoneField.inputMode = EditBox.InputMode.PHONE_NUMBER;
    this.phoneField.maxLength = 11;

    const codeRow = UIBuilder.createCodeFieldWithSend(
      formRoot, '', '请输入6位验证码', 580, () => this.sendSmsCode(), true,
    );
    codeRow.node.setPosition(0, 20);
    this.codeField = codeRow.editBox;
    this.setSendLabel = codeRow.setSendLabel;
    this.setSendEnabled = codeRow.setSendEnabled;

    const loginBtn = UIBuilder.createGemButton(formRoot, '验证码登录', 580, 72, 'primary', true);
    loginBtn.setPosition(0, -80);
    this.loginLabel = loginBtn.getComponentInChildren(Label)!;
    UIBuilder.makeClickable(loginBtn, () => {
      this.bgm.ensurePlaying();
      this.handleSmsLogin();
    });

    const wxBtn = UIBuilder.createWechatLoginButton(
      formRoot, '微信授权登录', 580, 72, () => {
        this.bgm.ensurePlaying();
        this.handleWechatLogin();
      },
    );
    wxBtn.setPosition(0, -170);

    this.hintLabel = UIBuilder.createOutlinedLabel(
      formRoot, '未注册手机号验证后将自动创建；测试验证码可用 123', af.hint, ov.hint, ov.titleOutline, 560,
    );
    UIBuilder.applyAuthFont(this.hintLabel, af.hint);
    this.hintLabel.node.setPosition(0, -235);

    this.errorLabel = UIBuilder.createOutlinedLabel(
      formRoot, '', af.label, ov.error, ov.titleOutline, 580,
    );
    UIBuilder.applyAuthFont(this.errorLabel, af.label);
    this.errorLabel.node.setPosition(0, -280);

    this.statusLabel = UIBuilder.createOutlinedLabel(
      this.fgLayer, '正在检测服务器...', af.hint, ov.hint, ov.titleOutline, 620,
    );
    UIBuilder.applyAuthFont(this.statusLabel, af.hint);
    this.statusLabel.node.setPosition(0, -620);
  }

  private validatePhone(phone: string): string | null {
    if (!phone) return '请先填写手机号码';
    if (!/^1[3-9]\d{9}$/.test(phone)) return '请填写正确的11位中国大陆手机号';
    return null;
  }

  private async sendSmsCode() {
    if (this.smsCooldown > 0) return;
    const phone = this.phoneField.string.trim();
    const err = this.validatePhone(phone);
    if (err) { this.setError(err); return; }

    this.setError('');
    this.setSendEnabled(false);
    this.setSendLabel('发送中...');
    try {
      const res = await ApiService.sendSmsCode(phone);
      this.hintLabel.string = res.message || '验证码已发送，请注意查收短信';
      if (res.dev_code) {
        this.codeField.string = res.dev_code;
        this.hintLabel.string = `开发环境验证码：${res.dev_code}（正式环境将发送至手机）`;
      }
      this.startSmsCooldown(60);
    } catch (e: any) {
      this.setError(e?.message || String(e));
      this.setSendLabel('获取验证码');
      this.setSendEnabled(true);
    }
  }

  private startSmsCooldown(sec: number) {
    this.smsCooldown = sec;
    this.setSendLabel(`${sec}s`);
    this.setSendEnabled(false);
    if (this.cooldownTimer) clearInterval(this.cooldownTimer);
    this.cooldownTimer = setInterval(() => {
      this.smsCooldown -= 1;
      if (this.smsCooldown <= 0) {
        if (this.cooldownTimer) clearInterval(this.cooldownTimer);
        this.cooldownTimer = null;
        this.setSendLabel('获取验证码');
        this.setSendEnabled(true);
        return;
      }
      this.setSendLabel(`${this.smsCooldown}s`);
    }, 1000);
  }

  async refreshServerStatus() {
    const ok = await ApiService.checkHealth();
    this.statusLabel.string = ok ? '服务器已连接' : '无法连接服务器，请先启动 Rails';
    this.statusLabel.color = ok ? Theme.success : ov.error;
  }

  private setError(msg: string) {
    this.errorLabel.string = msg;
  }

  private setLoading(busy: boolean) {
    this.loading = busy;
    this.loginLabel.string = busy ? '请稍候...' : '验证码登录';
  }

  private async handleSmsLogin() {
    if (this.loading) return;
    const phone = this.phoneField.string.trim();
    const code = this.codeField.string.trim();
    const phoneErr = this.validatePhone(phone);
    if (phoneErr) { this.setError(phoneErr); return; }
    if (!code) { this.setError('请填写短信验证码'); return; }
    if (!/^\d{3,6}$/.test(code)) { this.setError('验证码应为3-6位数字'); return; }

    this.setError('');
    this.setLoading(true);
    try {
      await this.onSubmit('sms', { phone, code });
    } catch (e: any) {
      this.setError(e?.message || String(e));
    } finally {
      this.setLoading(false);
    }
  }

  private async handleWechatLogin() {
    if (this.loading) return;
    this.setError('');
    this.setLoading(true);
    try {
      await this.onSubmit('wechat', { phone: '', code: '' });
    } catch (e: any) {
      this.setError(e?.message || String(e));
    } finally {
      this.setLoading(false);
    }
  }

  show() {
    this.node.active = true;
    this.bgm.play(this.node);
    this.refreshServerStatus();
  }

  hide() {
    this.bgm.stop();
    this.node.active = false;
  }

  destroy() {
    if (this.cooldownTimer) clearInterval(this.cooldownTimer);
    this.bgm.stop();
    this.characterStage?.destroy();
    this.node.destroy();
  }
}
