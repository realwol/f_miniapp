import {
  Node, Label, Button, Graphics, Color, UITransform, Layers, EditBox,
  Layout, ScrollView, Mask, tween, UIOpacity, BlockInputEvents, Vec3,
  resources, SpriteFrame, ImageAsset, Texture2D, Sprite, Rect, Size, assetManager,
} from 'cc';
import { Theme } from './UITheme';
import { ApiService } from './ApiService';
import { ActivityTracker } from './ActivityTracker';
import { GameStore } from './GameStore';

/** 奇迹暖暖风 UI 构建器 — 纯 Graphics + Label */
export class UIBuilder {
  static attachUI(node: Node, parent: Node) {
    node.layer = Layers.Enum.UI_2D;
    parent.addChild(node);
    return node;
  }

  static ensureUITransform(node: Node, w: number, h: number): UITransform {
    let t = node.getComponent(UITransform);
    if (!t) t = node.addComponent(UITransform);
    t.setContentSize(w, h);
    return t;
  }

  private static finalize(g: Graphics) {
    g.markForUpdateRenderData();
  }

  /** 供外部 Graphics 绘制后刷新 */
  static finalizeGraphics(g: Graphics) {
    g.markForUpdateRenderData();
  }

  /** 登录立绘 HTTP 地址（Rails public 静态资源） */
  static getPortraitHttpUrl(): string {
    const base = ApiService.baseUrl.replace(/\/api\/v1\/?$/, '');
    return `${base}/assets/login_bg_beauty.png`;
  }

  /** 加载登录立绘 — 优先 HTTP，再 resources 包 */
  static loadSpriteFrame(resourcePath: string): Promise<SpriteFrame> {
    return this.loadRemoteImage(this.getPortraitHttpUrl())
      .catch(() => this.loadResourcesSpriteFrame(resourcePath))
      .catch(() => this.loadSpriteFrameFromBrowser('login_bg_beauty.png'));
  }

  private static loadRemoteImage(url: string): Promise<SpriteFrame> {
    return new Promise((resolve, reject) => {
      assetManager.loadRemote<ImageAsset>(url, { ext: '.png' }, (err, asset) => {
        if (err || !asset) {
          reject(err || new Error(`loadRemote failed: ${url}`));
          return;
        }
        resolve(this.imageAssetToSpriteFrame(asset));
      });
    });
  }

  private static loadResourcesSpriteFrame(resourcePath: string): Promise<SpriteFrame> {
    return new Promise((resolve, reject) => {
      resources.load(`${resourcePath}/spriteFrame`, SpriteFrame, (err, sf) => {
        if (!err && sf) {
          resolve(sf);
          return;
        }
        resources.load(resourcePath, ImageAsset, (err2, img) => {
          if (!err2 && img) {
            resolve(this.imageAssetToSpriteFrame(img));
            return;
          }
          reject(err2 || err || new Error(`resources missing: ${resourcePath}`));
        });
      });
    });
  }

  private static imageAssetToSpriteFrame(img: ImageAsset): SpriteFrame {
    const tex = new Texture2D();
    tex.image = img;
    const sf = new SpriteFrame();
    sf.texture = tex;
    sf.reset({
      originalSize: new Size(img.width, img.height),
      rect: new Rect(0, 0, img.width, img.height),
    });
    return sf;
  }

  private static loadSpriteFrameFromBrowser(fileName: string): Promise<SpriteFrame> {
    return new Promise((resolve, reject) => {
      if (typeof Image === 'undefined') {
        reject(new Error('browser Image unavailable'));
        return;
      }
      const urls = [
        this.getPortraitHttpUrl(),
        `http://127.0.0.1:3000/assets/${fileName}`,
        `${typeof window !== 'undefined' ? window.location.origin : ''}/assets/resources/textures/auth/${fileName}`,
      ].filter(Boolean);
      let i = 0;
      const tryNext = () => {
        if (i >= urls.length) {
          reject(new Error('image not found'));
          return;
        }
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          resolve(this.imageAssetToSpriteFrame(new ImageAsset(img)));
        };
        img.onerror = () => { i += 1; tryNext(); };
        img.src = urls[i];
      };
      tryNext();
    });
  }

  /** 完整显示立绘（contain，可见全身） */
  static createContainSprite(parent: Node, sf: SpriteFrame, w = 750, h = 1334, name = 'ContainSprite'): Node {
    const node = new Node(name);
    this.attachUI(node, parent);
    this.ensureUITransform(node, w, h);
    const sp = node.addComponent(Sprite);
    sp.sizeMode = Sprite.SizeMode.CUSTOM;
    sp.spriteFrame = sf;
    const iw = sf.width || sf.originalSize?.width || w;
    const ih = sf.height || sf.originalSize?.height || h;
    const scale = Math.min(w / iw, h / ih);
    node.setScale(scale, scale, 1);
    return node;
  }

  /** 从 SpriteFrame 裁切局部（Live2D 切层用） */
  static cloneSpriteFrameRect(source: SpriteFrame, x: number, y: number, w: number, h: number): SpriteFrame {
    const sf = new SpriteFrame();
    sf.texture = source.texture;
    sf.reset({
      originalSize: new Size(w, h),
      rect: new Rect(x, y, w, h),
    });
    return sf;
  }

  /** 铺满屏幕的立绘 Sprite（cover 模式，scaleMul 可略大于 1 防止露边） */
  static createCoverSprite(
    parent: Node, sf: SpriteFrame, w = 750, h = 1334, name = 'CoverSprite', scaleMul = 1,
  ): Node {
    const node = new Node(name);
    this.attachUI(node, parent);
    const iw = Math.max(1, sf.rect?.width || sf.originalSize?.width || sf.width || w);
    const ih = Math.max(1, sf.rect?.height || sf.originalSize?.height || sf.height || h);
    const scale = Math.max(w / iw, h / ih) * scaleMul;
    this.ensureUITransform(node, iw, ih);
    const sp = node.addComponent(Sprite);
    sp.sizeMode = Sprite.SizeMode.CUSTOM;
    sp.spriteFrame = sf;
    node.setScale(scale, scale, 1);
    return node;
  }

  /** 雪花 / 亮晶晶漂浮装饰 */
  static spawnFloatingDecor(parent: Node, count = 28, spreadW = 750, spreadH = 1200): Node {
    const layer = new Node('FloatingDecor');
    this.attachUI(layer, parent);
    this.ensureUITransform(layer, spreadW, spreadH);
    const icons = ['❄', '❅', '✨', '✦', '💫', '✧', '🌸'];
    for (let i = 0; i < count; i++) {
      const icon = icons[i % icons.length];
      const size = 14 + (i % 5) * 4;
      const lbl = this.createLabel(
        layer, icon, size,
        i % 3 === 0 ? Theme.textOnPrimary : Theme.primaryLight,
        40,
      );
      const n = lbl.node;
      const x = (Math.random() - 0.5) * spreadW * 0.92;
      const y = (Math.random() - 0.5) * spreadH * 0.85 + 80;
      n.setPosition(x, y);
      const op = n.addComponent(UIOpacity);
      op.opacity = 80 + Math.random() * 120;
      const driftX = (Math.random() - 0.5) * 40;
      const driftY = 30 + Math.random() * 50;
      const dur = 2.5 + Math.random() * 3;
      tween(n)
        .delay(Math.random() * 2)
        .by(dur, { position: new Vec3(driftX, -driftY, 0) }, { easing: 'sineInOut' })
        .by(dur, { position: new Vec3(-driftX, driftY, 0) }, { easing: 'sineInOut' })
        .union()
        .repeatForever()
        .start();
      tween(op)
        .to(1.2 + Math.random(), { opacity: 40 })
        .to(1.2 + Math.random(), { opacity: 200 })
        .union()
        .repeatForever()
        .start();
      tween(n)
        .by(4 + Math.random() * 3, { eulerAngles: new Vec3(0, 0, 360) })
        .repeatForever()
        .start();
    }
    return layer;
  }

  /** 仅顶部轻渐暗（标题区可读，不挡立绘） */
  static createTopScrim(parent: Node, w: number, h: number, topAlpha = 70, fadeH = 280): Node {
    const mask = new Node('TopScrim');
    this.attachUI(mask, parent);
    this.ensureUITransform(mask, w, h);
    const g = mask.addComponent(Graphics);
    g.fillColor = new Color(30, 15, 25, topAlpha);
    g.rect(-w / 2, h / 2 - fadeH, w, fadeH);
    g.fill();
    g.fillColor = new Color(30, 15, 25, 0);
    g.rect(-w / 2, h / 2 - fadeH * 2, w, fadeH);
    g.fill();
    this.finalizeGraphics(g);
    return mask;
  }

  /** 登录页统一背景轻遮罩（不分割画面，仅提升文字可读性） */
  static createAuthScrim(parent: Node, w: number, h: number): Node {
    const mask = new Node('AuthScrim');
    this.attachUI(mask, parent);
    this.ensureUITransform(mask, w, h);
    const g = mask.addComponent(Graphics);
    g.fillColor = new Color(20, 10, 18, 45);
    g.rect(-w / 2, h / 2 - 220, w, 220);
    g.fill();
    g.fillColor = new Color(10, 8, 14, 0);
    g.rect(-w / 2, h / 2 - 440, w, 220);
    g.fill();
    g.fillColor = new Color(10, 8, 14, 55);
    g.rect(-w / 2, -h / 2, w, 180);
    g.fill();
    g.fillColor = new Color(10, 8, 14, 0);
    g.rect(-w / 2, -h / 2 + 180, w, 120);
    g.fill();
    this.finalizeGraphics(g);
    return mask;
  }

  /** 登录页顶部装饰带（标题区背景，与立绘分离） */
  static createAuthHeaderBand(parent: Node, w: number, h: number): Node {
    const band = new Node('AuthHeaderBand');
    this.attachUI(band, parent);
    this.ensureUITransform(band, w, h);
    band.setPosition(0, 667 - h / 2);
    const g = band.addComponent(Graphics);
    g.fillColor = new Color(255, 230, 240, 210);
    g.rect(-w / 2, -h / 2, w, h);
    g.fill();
    g.fillColor = new Color(255, 200, 220, 120);
    g.roundRect(-w / 2 + 24, -h / 2 + 18, w - 48, h - 36, 28);
    g.fill();
    this.strokeRect(g, w - 48, h - 36, new Color(255, 240, 245, 180), 2, 28);
    return band;
  }

  /** 登录页统一古风字体 */
  static applyAuthFont(lbl: Label, size?: number) {
    lbl.fontFamily = Theme.authFontFamily;
    lbl.useSystemFont = true;
    if (size != null) {
      lbl.fontSize = size;
      lbl.lineHeight = size + 10;
    }
  }

  /** 验证码输入 + 发送按钮（label 为空则提示仅写在输入框 placeholder 内） */
  static createCodeFieldWithSend(
    parent: Node, label: string, placeholder: string, w: number, onSend: () => void,
    authStyle = false,
  ): { node: Node; editBox: EditBox; setSendLabel: (t: string) => void; setSendEnabled: (v: boolean) => void } {
    const wrap = new Node('CodeFieldRow');
    this.attachUI(wrap, parent);
    const hasLabel = !!label;
    this.ensureUITransform(wrap, w, hasLabel ? 108 : 72);
    const af = Theme.authFont;

    if (hasLabel) {
      const outlined = this.createOutlinedLabel(
        wrap, label, af.label, Theme.authOverlay.title, Theme.authOverlay.titleOutline, w,
        Label.HorizontalAlign.LEFT,
      );
      outlined.node.setPosition(-w / 2 + 8, 40);
      if (authStyle) this.applyAuthFont(outlined, af.label);
    }

    const fieldW = w - 188;
    const field = this.createTextField(wrap, placeholder, fieldW, 68, false, true, af.field, authStyle);
    field.node.setPosition(-94, hasLabel ? -10 : 0);
    field.editBox.inputMode = EditBox.InputMode.NUMERIC;
    field.editBox.maxLength = 6;

    const sendBtn = this.createGemButton(wrap, '获取验证码', 168, 64, 'soft', authStyle);
    sendBtn.setPosition(w / 2 - 94, hasLabel ? -10 : 0);
    const sendLbl = sendBtn.getComponentInChildren(Label)!;
    sendLbl.fontSize = af.send;
    if (authStyle) this.applyAuthFont(sendLbl, af.send);
    this.makeClickable(sendBtn, onSend);

    return {
      node: wrap,
      editBox: field.editBox,
      setSendLabel: (t: string) => { sendLbl.string = t; },
      setSendEnabled: (v: boolean) => { sendBtn.getComponent(Button)!.interactable = v; },
    };
  }

  /** 微信授权登录按钮 */
  static createWechatLoginButton(parent: Node, text: string, w: number, h: number, onClick: () => void): Node {
    const btn = new Node('WechatLoginBtn');
    this.attachUI(btn, parent);
    this.ensureUITransform(btn, w, h);
    const g = btn.addComponent(Graphics);
    this.fillRect(g, w, h, new Color(45, 190, 90, 255), Theme.radiusLg);
    this.strokeRect(g, w - 4, h - 4, new Color(255, 255, 255, 120), 2, Theme.radiusLg);
    const lbl = this.createLabel(btn, text, Theme.authFont.button, Theme.textOnPrimary, w - 20);
    this.applyAuthFont(lbl, Theme.authFont.button);
    this.makeClickable(btn, onClick);
    return btn;
  }

  /** 登录页主标题 — 古风逐字散开，无副标题（叠在立绘腰部） */
  static createAuthSpreadTitle(parent: Node, title: string, gap = 62): Node {
    const ov = Theme.authOverlay;
    return this.createSpreadAuthTitle(
      parent, title, Theme.authFont.title, ov.title, ov.titleOutline, gap, Theme.authFontFamily,
    );
  }

  /** @deprecated 使用 createAuthSpreadTitle */
  static createGameLoginTitle(parent: Node, title: string, _subtitle = ''): Node {
    return this.createAuthSpreadTitle(parent, title);
  }

  /** 古风标题 — 逐字散开排列 */
  static createSpreadAuthTitle(
    parent: Node,
    text: string,
    fontSize: number,
    color: Color,
    outline: Color,
    gap = 58,
    fontFamily = 'STSong, SimSun, KaiTi, STKaiti, serif',
  ): Node {
    const root = new Node('SpreadTitle');
    this.attachUI(root, parent);
    const chars = [...text];
    const span = (chars.length - 1) * gap;
    chars.forEach((ch, i) => {
      const lbl = this.createOutlinedLabel(root, ch, fontSize, color, outline, gap + 24);
      lbl.node.setPosition(-span / 2 + i * gap, 0);
      lbl.fontSize = fontSize;
      lbl.lineHeight = fontSize + 14;
      lbl.fontFamily = fontFamily;
      lbl.enableOutline = true;
      lbl.outlineColor = outline;
      lbl.outlineWidth = 3;
    });
    return root;
  }

  /** 带描边的可读标题（叠在立绘上） */
  static createOutlinedLabel(
    parent: Node, text: string, fontSize: number, color: Color, outline: Color, w = 640,
    align = Label.HorizontalAlign.CENTER,
  ): Label {
    return this.createLabel(parent, text, fontSize, color, w, align, outline, 3);
  }
  /** 仅底部渐暗（不铺全屏灰底） */
  static createBottomScrim(parent: Node, w: number, h: number, topAlpha = 0, bottomAlpha = 120): Node {
    const mask = new Node('BottomScrim');
    this.attachUI(mask, parent);
    this.ensureUITransform(mask, w, h);
    const g = mask.addComponent(Graphics);
    g.fillColor = new Color(0, 0, 0, topAlpha);
    g.rect(-w / 2, 0, w, h / 2);
    g.fill();
    g.fillColor = new Color(0, 0, 0, bottomAlpha);
    g.rect(-w / 2, -h / 2, w, h / 2);
    g.fill();
    this.finalizeGraphics(g);
    return mask;
  }

  static createVerticalGradientMask(parent: Node, w: number, h: number, topAlpha = 80, bottomAlpha = 160): Node {
    const mask = new Node('GradientMask');
    this.attachUI(mask, parent);
    this.ensureUITransform(mask, w, h);
    const g = mask.addComponent(Graphics);
    g.fillColor = new Color(255, 245, 250, topAlpha);
    g.rect(-w / 2, 0, w, h / 2);
    g.fill();
    g.fillColor = new Color(255, 240, 248, bottomAlpha);
    g.rect(-w / 2, -h / 2, w, h / 2);
    g.fill();
    this.finalizeGraphics(g);
    return mask;
  }

  static fillRect(g: Graphics, w: number, h: number, color: Color, radius = 0) {
    g.clear();
    g.fillColor = color;
    if (radius > 0) g.roundRect(-w / 2, -h / 2, w, h, radius);
    else g.rect(-w / 2, -h / 2, w, h);
    g.fill();
    this.finalize(g);
  }

  static strokeRect(g: Graphics, w: number, h: number, color: Color, lineWidth: number, radius = 0) {
    g.strokeColor = color;
    g.lineWidth = lineWidth;
    if (radius > 0) g.roundRect(-w / 2, -h / 2, w, h, radius);
    else g.rect(-w / 2, -h / 2, w, h);
    g.stroke();
    this.finalize(g);
  }

  static createCanvasRoot(name: string, parent: Node, w = 750, h = 1334): Node {
    const node = new Node(name);
    this.attachUI(node, parent);
    this.ensureUITransform(node, w, h);
    return node;
  }

  /** 三层叠色模拟梦幻渐变背景 + 星点装饰 */
  static drawDreamyBg(node: Node, w: number, h: number) {
    this.ensureUITransform(node, w, h);
    node.layer = Layers.Enum.UI_2D;
    let bg = node.getChildByName('__bg');
    if (!bg) {
      bg = new Node('__bg');
      this.attachUI(bg, node);
      bg.setSiblingIndex(0);
    }
    this.ensureUITransform(bg, w, h);

    const bands = [
      { y: h * 0.28, hh: h * 0.55, c: Theme.bgGradientTop },
      { y: 0, hh: h * 0.65, c: Theme.bgGradientMid },
      { y: -h * 0.28, hh: h * 0.55, c: Theme.bgGradientBottom },
    ];
    bands.forEach((b, i) => {
      let band = bg!.getChildByName(`band${i}`);
      if (!band) {
        band = new Node(`band${i}`);
        this.attachUI(band, bg!);
        band.setPosition(0, b.y);
        this.ensureUITransform(band, w, b.hh);
        band.addComponent(Graphics);
      }
      this.fillRect(band.getComponent(Graphics)!, w, b.hh, b.c);
    });

    let spark = bg.getChildByName('sparkles');
    if (!spark) {
      spark = new Node('sparkles');
      this.attachUI(spark, bg);
      this.ensureUITransform(spark, w, h);
      const sg = spark.addComponent(Graphics);
      const pts = [
        [-280, 480, 4], [220, 520, 3], [-120, 350, 5], [300, 380, 3],
        [-320, 180, 3], [180, 420, 4], [0, 550, 3], [-200, -100, 4], [250, 50, 3],
      ];
      sg.fillColor = new Color(255, 255, 255, 160);
      pts.forEach(([x, y, r]) => {
        sg.circle(x, y, r);
        sg.fill();
      });
      this.finalize(sg);
    }
    return bg;
  }

  /** @deprecated 使用 drawDreamyBg */
  static drawGradientBg(node: Node, w: number, h: number) {
    return this.drawDreamyBg(node, w, h);
  }

  static createLabel(
    parent: Node, text: string,
    fontSize = Theme.fontBody, color = Theme.text,
    width = 640, align = Label.HorizontalAlign.CENTER,
    outlineColor?: Color, outlineWidth = 2,
  ): Label {
    const n = new Node('Label');
    this.attachUI(n, parent);
    const lbl = n.addComponent(Label);
    lbl.string = text;
    lbl.fontSize = fontSize;
    lbl.color = color;
    lbl.lineHeight = fontSize + 10;
    lbl.useSystemFont = true;
    lbl.cacheMode = Label.CacheMode.NONE;
    lbl.horizontalAlign = align;
    lbl.verticalAlign = Label.VerticalAlign.CENTER;
    if (outlineColor && outlineWidth > 0) {
      lbl.enableOutline = true;
      lbl.outlineColor = outlineColor;
      lbl.outlineWidth = outlineWidth;
    }
    lbl.overflow = Label.Overflow.RESIZE_HEIGHT;
    n.addComponent(UITransform).setContentSize(width, fontSize + 12);
    return lbl;
  }

  /** 华丽卡片 — 阴影 + 白底 + 玫瑰金双边框 */
  static createOrnateCard(parent: Node, w: number, h: number, name = 'Card'): Node {
    const card = new Node(name);
    this.attachUI(card, parent);
    this.ensureUITransform(card, w, h);

    const shadow = new Node('Shadow');
    this.attachUI(shadow, card);
    shadow.setPosition(0, -4);
    this.ensureUITransform(shadow, w + 8, h + 8);
    this.fillRect(shadow.addComponent(Graphics), w + 8, h + 8, Theme.shadow, Theme.radius);

    const body = new Node('Body');
    this.attachUI(body, card);
    this.ensureUITransform(body, w, h);
    const g = body.addComponent(Graphics);
    this.fillRect(g, w, h, Theme.card, Theme.radius);
    this.strokeRect(g, w - 6, h - 6, Theme.roseGoldLight, 2, Theme.radiusSm);
    this.strokeRect(g, w, h, Theme.primaryLight, 1.5, Theme.radius);

    return card;
  }

  static createCard(parent: Node, w: number, h: number, name = 'Card') {
    return this.createOrnateCard(parent, w, h, name);
  }

  /** 宝石质感主按钮 */
  static createGemButton(
    parent: Node, text: string, w: number, h: number,
    variant: 'primary' | 'gold' | 'soft' = 'primary', authStyle = false,
  ): Node {
    const btn = new Node('GemBtn');
    this.attachUI(btn, parent);
    this.ensureUITransform(btn, w, h);

    const colors = {
      primary: [Theme.primaryDark, Theme.primary, Theme.primaryLight],
      gold: [Theme.goldDark, Theme.gold, Theme.roseGoldLight],
      soft: [Theme.card, Theme.cardSoft, Theme.primaryLight],
    }[variant];

    const base = new Node('Base');
    this.attachUI(base, btn);
    this.ensureUITransform(base, w, h);
    const g = base.addComponent(Graphics);
    this.fillRect(g, w, h, colors[1], h / 2);
    this.strokeRect(g, w - 4, h - 8, colors[2], 2, h / 2 - 2);

    const shine = new Node('Shine');
    this.attachUI(shine, btn);
    shine.setPosition(0, h * 0.15);
    this.ensureUITransform(shine, w * 0.7, h * 0.25);
    const sg = shine.addComponent(Graphics);
    sg.fillColor = new Color(255, 255, 255, 50);
    sg.roundRect(-w * 0.35, -h * 0.1, w * 0.7, h * 0.2, h * 0.1);
    sg.fill();
    this.finalize(sg);

    btn.addComponent(Button).transition = Button.Transition.SCALE;
    const textColor = variant === 'soft' ? Theme.primary : Theme.textOnPrimary;
    const lbl = this.createLabel(btn, text, authStyle ? Theme.authFont.button : Theme.fontBody, textColor, w - 20);
    if (authStyle) this.applyAuthFont(lbl, Theme.authFont.button);
    lbl.node.setPosition(0, 0);
    return btn;
  }

  static createButton(parent: Node, text: string, w: number, h: number, primary = true): Node {
    return this.createGemButton(parent, text, w, h, primary ? 'primary' : 'soft');
  }

  /** 圆形图标 + 标签的功能入口 */
  static createIconTile(
    parent: Node, icon: string, label: string, accent: Color, w = 150, h = 140,
  ): Node {
    const tile = this.createOrnateCard(parent, w, h, 'IconTile');
    const circle = new Node('IconBg');
    this.attachUI(circle, tile);
    circle.setPosition(0, 18);
    this.ensureUITransform(circle, 72, 72);
    this.fillRect(circle.addComponent(Graphics), 72, 72, accent, 36);
    this.createLabel(circle, icon, 36, Theme.textOnPrimary, 80).node.setPosition(0, 0);
    this.createLabel(tile, label, Theme.fontTiny, Theme.textDark, w - 10).node.setPosition(0, -42);
    return tile;
  }

  /** 顶部资源栏 */
  static createResourceBar(parent: Node, w = 710): { node: Node; refs: Record<string, Label> } {
    const bar = this.createOrnateCard(parent, w, 88, 'ResourceBar');
    const refs: Record<string, Label> = {};

    const avatar = new Node('Avatar');
    this.attachUI(avatar, bar);
    avatar.setPosition(-w / 2 + 52, 0);
    this.ensureUITransform(avatar, 64, 64);
    this.fillRect(avatar.addComponent(Graphics), 64, 64, Theme.accentLight, 32);
    refs.avatar = this.createLabel(avatar, '🌸', 32, Theme.primary, 64);
    refs.avatar.node.setPosition(0, 0);

    refs.nickname = this.createLabel(bar, '小仙女', Theme.fontSmall, Theme.textDark, 160, Label.HorizontalAlign.LEFT);
    refs.nickname.node.setPosition(-w / 2 + 150, 14);

    refs.level = this.createLabel(bar, 'Lv.1', Theme.fontTiny, Theme.textLight, 100, Label.HorizontalAlign.LEFT);
    refs.level.node.setPosition(-w / 2 + 150, -16);

    const pill = (x: number, icon: string, color: Color, bg: Color) => {
      const p = new Node('Pill');
      this.attachUI(p, bar);
      p.setPosition(x, 0);
      this.ensureUITransform(p, 130, 44);
      this.fillRect(p.addComponent(Graphics), 130, 44, bg, 22);
      const lbl = this.createLabel(p, `${icon} 0`, Theme.fontSmall, color, 120);
      lbl.node.setPosition(0, 0);
      return lbl;
    };
    refs.coins = pill(w / 2 - 160, '🪙', Theme.textGold, new Color(255, 248, 230, 255));
    refs.gems = pill(w / 2 - 20, '💎', Theme.gem, new Color(245, 240, 255, 255));

    return { node: bar, refs };
  }

  /** 底部主导航 */
  static createBottomNav(
    parent: Node,
    tabs: { key: string; icon: string; label: string }[],
    onSelect: (key: string) => void,
  ): { node: Node; setActive: (key: string) => void } {
    const nav = new Node('BottomNav');
    this.attachUI(nav, parent);
    this.ensureUITransform(nav, 750, Theme.shellBottom);

    const bg = new Node('NavBg');
    this.attachUI(bg, nav);
    bg.setPosition(0, 0);
    this.ensureUITransform(bg, 750, Theme.shellBottom);
    const g = bg.addComponent(Graphics);
    this.fillRect(g, 750, Theme.shellBottom, Theme.card, 0);
    const gg = bg.getComponent(Graphics)!;
    gg.fillColor = Theme.card;
    gg.rect(-375, -Theme.shellBottom / 2 + 20, 750, Theme.shellBottom - 20);
    gg.fill();
    this.strokeRect(gg, 748, 2, Theme.primaryLight, 2, 0);

    const tabNodes: Record<string, { root: Node; icon: Label; bg: Node }> = {};
    const gap = 750 / tabs.length;

    tabs.forEach((t, i) => {
      const x = -375 + gap * i + gap / 2;
      const item = new Node(`Tab_${t.key}`);
      this.attachUI(item, nav);
      item.setPosition(x, -8);
      this.ensureUITransform(item, gap - 8, 100);

      const indicator = new Node('Indicator');
      this.attachUI(indicator, item);
      indicator.setPosition(0, 28);
      this.ensureUITransform(indicator, 56, 56);
      this.fillRect(indicator.addComponent(Graphics), 56, 56, Theme.cardSoft, 28);

      const iconLbl = this.createLabel(item, t.icon, 28, Theme.textLight, 60);
      iconLbl.node.setPosition(0, 28);
      this.createLabel(item, t.label, Theme.fontTiny, Theme.textLight, gap - 10).node.setPosition(0, -18);

      item.addComponent(Button).transition = Button.Transition.SCALE;
      item.on('click', () => onSelect(t.key));
      tabNodes[t.key] = { root: item, icon: iconLbl, bg: indicator };
    });

    const setActive = (key: string) => {
      Object.entries(tabNodes).forEach(([k, v]) => {
        const active = k === key;
        const ig = v.bg.getComponent(Graphics)!;
        this.fillRect(ig, 56, 56, active ? Theme.primaryLight : Theme.cardSoft, 28);
        v.icon.color = active ? Theme.primaryDark : Theme.textLight;
        v.root.setScale(active ? 1.06 : 1, active ? 1.06 : 1, 1);
      });
    };
    setActive(tabs[0]?.key || 'hub');
    return { node: nav, setActive };
  }

  /** 左上角返回箭头 */
  static createBackArrow(parent: Node, onBack: () => void, x = -310, y = 560): Node {
    const btn = new Node('BackArrow');
    this.attachUI(btn, parent);
    btn.setPosition(x, y);
    this.ensureUITransform(btn, 56, 56);

    const bg = new Node('Bg');
    this.attachUI(bg, btn);
    this.ensureUITransform(bg, 56, 56);
    const g = bg.addComponent(Graphics);
    this.fillRect(g, 56, 56, Theme.cardSoft, 28);
    this.strokeRect(g, 56, 56, Theme.primaryLight, 2, 28);
    this.finalize(g);

    btn.addComponent(Button).transition = Button.Transition.SCALE;
    this.createLabel(btn, '←', 32, Theme.primaryDark, 56).node.setPosition(0, 0);
    this.makeClickable(btn, onBack);
    return btn;
  }

  /** 面板页眉 — 返回 + 丝带标题 */
  static createPageHeader(
    parent: Node, icon: string, title: string, subtitle: string,
    onBack?: () => void,
  ): Node {
    const header = new Node('PageHeader');
    this.attachUI(header, parent);
    header.setPosition(0, Theme.contentTop);
    this.ensureUITransform(header, 710, 100);

    if (onBack) {
      this.createBackArrow(header, onBack, -320, 0);
    }

    const ribbon = new Node('Ribbon');
    this.attachUI(ribbon, header);
    this.ensureUITransform(ribbon, 420, 56);
    const rg = ribbon.addComponent(Graphics);
    rg.fillColor = Theme.primaryLight;
    rg.roundRect(-210, -28, 420, 56, 28);
    rg.fill();
    rg.fillColor = Theme.primary;
    rg.roundRect(-190, -22, 380, 44, 22);
    rg.fill();
    this.finalize(rg);
    this.createLabel(ribbon, `${icon} ${title}`, Theme.fontSubtitle, Theme.textOnPrimary, 380).node.setPosition(0, 0);

    this.createLabel(header, subtitle, Theme.fontTiny, Theme.textLight, 500).node.setPosition(0, -42);
    return header;
  }

  /** 角色展示框 — 奇迹暖暖风立绘区 */
  static createCharacterSpotlight(parent: Node): {
    node: Node; avatar: Label; name: Label; stage: Label; mood: Graphics; energy: Graphics; affection: Graphics;
  } {
    const wrap = this.createOrnateCard(parent, 680, 420, 'Spotlight');
    wrap.setPosition(0, 120);

    const inner = new Node('InnerGlow');
    this.attachUI(inner, wrap);
    this.ensureUITransform(inner, 640, 360);
    this.fillRect(inner.addComponent(Graphics), 640, 360, Theme.bgLight, Theme.radiusLg);

    const frame = new Node('Frame');
    this.attachUI(frame, wrap);
    this.ensureUITransform(frame, 280, 280);
    frame.setPosition(0, 40);
    const fg = frame.addComponent(Graphics);
    this.fillRect(fg, 280, 280, Theme.cardSoft, Theme.radiusLg);
    this.strokeRect(fg, 280, 280, Theme.roseGold, 3, Theme.radiusLg);
    this.strokeRect(fg, 260, 260, Theme.primaryLight, 1.5, Theme.radius);

    const avatar = this.createLabel(frame, '🌸', 96, Theme.primary, 200);
    avatar.node.setPosition(0, 20);

    const name = this.createLabel(wrap, '小花儿', Theme.fontTitle, Theme.primaryDark, 400);
    name.node.setPosition(0, -110);

    const stageBg = new Node('StageBg');
    this.attachUI(stageBg, wrap);
    stageBg.setPosition(0, -155);
    this.ensureUITransform(stageBg, 130, 36);
    this.fillRect(stageBg.addComponent(Graphics), 130, 36, Theme.accent, 18);
    const stage = this.createLabel(stageBg, '少女期', Theme.fontSmall, Theme.textOnPrimary, 120);
    stage.node.setPosition(0, 0);

    const makeStat = (y: number, label: string) => {
      const row = new Node(label);
      this.attachUI(row, wrap);
      row.setPosition(0, y);
      this.ensureUITransform(row, 580, 36);
      this.createLabel(row, label, Theme.fontTiny, Theme.textLight, 80, Label.HorizontalAlign.LEFT).node.setPosition(-250, 0);
      const barBg = new Node('BarBg');
      this.attachUI(barBg, row);
      barBg.setPosition(30, 0);
      this.ensureUITransform(barBg, 400, 14);
      this.fillRect(barBg.addComponent(Graphics), 400, 14, new Color(255, 230, 240, 255), 7);
      const fillNode = new Node('Fill');
      this.attachUI(fillNode, barBg);
      const fill = fillNode.addComponent(Graphics);
      return fill;
    };

    return {
      node: wrap,
      avatar,
      name,
      stage,
      mood: makeStat(-200, '💗 心情'),
      energy: makeStat(-238, '⚡ 体力'),
      affection: makeStat(-276, '💕 好感'),
    };
  }

  static setStatBar(fill: Graphics, percent: number, color: Color, w = 400) {
    const fw = Math.max(12, w * Math.min(100, percent) / 100);
    this.fillRect(fill, fw, 14, color, 7);
  }

  static createScrollList(parent: Node, w: number, h: number) {
    const scroll = new Node('ScrollView');
    this.attachUI(scroll, parent);
    scroll.addComponent(UITransform).setContentSize(w, h);
    scroll.addComponent(Mask);
    const sv = scroll.addComponent(ScrollView);
    sv.horizontal = false;
    sv.vertical = true;
    sv.bounceDuration = 0.35;
    const content = new Node('Content');
    this.attachUI(content, scroll);
    content.addComponent(UITransform).setContentSize(w, h);
    const layout = content.addComponent(Layout);
    layout.type = Layout.Type.VERTICAL;
    layout.resizeMode = Layout.ResizeMode.CONTAINER;
    layout.spacingY = 14;
    layout.paddingTop = 12;
    layout.paddingBottom = 20;
    sv.content = content;
    return { scroll, content };
  }

  static createListRow(
    parent: Node, title: string, subtitle: string, badge: string, w = 640, h = 96,
  ): Node {
    const row = this.createOrnateCard(parent, w, h, 'ListRow');
    this.createLabel(row, title, Theme.fontBody, Theme.textDark, w - 180, Label.HorizontalAlign.LEFT).node.setPosition(-140, 14);
    this.createLabel(row, subtitle, Theme.fontTiny, Theme.textLight, w - 180, Label.HorizontalAlign.LEFT).node.setPosition(-140, -16);
    if (badge) {
      this.createLabel(row, badge, Theme.fontSmall, Theme.gold, 120, Label.HorizontalAlign.RIGHT).node.setPosition(w / 2 - 80, 0);
    }
    return row;
  }

  static createProgressBar(parent: Node, w: number, label: string) {
    const wrap = new Node('Progress');
    this.attachUI(wrap, parent);
    wrap.addComponent(UITransform).setContentSize(w, 50);
    this.createLabel(wrap, label, Theme.fontTiny, Theme.textLight, w, Label.HorizontalAlign.LEFT).node.setPosition(-w / 2 + 20, 14);
    const barBg = new Node('BarBg');
    this.attachUI(barBg, wrap);
    barBg.setPosition(0, -10);
    barBg.addComponent(UITransform).setContentSize(w - 20, 16);
    this.fillRect(barBg.addComponent(Graphics), w - 20, 16, Theme.primaryLight, 8);
    const fillNode = new Node('Fill');
    this.attachUI(fillNode, barBg);
    const fill = fillNode.addComponent(Graphics);
    return { node: wrap, fill, lbl: wrap.getChildByName('Label')!.getComponent(Label)! };
  }

  static setProgressFill(fill: Graphics, percent: number, w: number) {
    const fw = Math.max(10, (w - 20) * Math.min(100, percent) / 100);
    this.fillRect(fill, fw, 16, Theme.primary, 8);
  }

  static fadeIn(node: Node) {
    let op = node.getComponent(UIOpacity) || node.addComponent(UIOpacity);
    op.opacity = 255;
    node.setScale(1, 1, 1);
  }

  static popIn(node: Node) {
    node.setScale(0.92, 0.92, 1);
    tween(node).to(0.35, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
  }

  static makeClickable(node: Node, callback: () => void) {
    if (!node.getComponent(Button)) node.addComponent(Button).transition = Button.Transition.SCALE;
    node.off('click');
    node.on('click', () => {
      const panel = GameStore.currentPanel || 'unknown';
      const target = node.name || 'unnamed';
      ActivityTracker.trackClick(`${panel}.${target}.click`, { node: target });
      callback();
    });
  }

  /** 梦幻风输入框 — transparent 为 true 时使用深玻璃底（叠在立绘上可读） */
  static createTextField(
    parent: Node, placeholder: string, w: number, h = 64, password = false, transparent = false,
    fontSize = Theme.fontBody, authStyle = false,
  ): { node: Node; editBox: EditBox; getValue: () => string } {
    const wrap = new Node('TextField');
    this.attachUI(wrap, parent);
    this.ensureUITransform(wrap, w, h);

    const bg = new Node('Bg');
    this.attachUI(bg, wrap);
    this.ensureUITransform(bg, w, h);
    const g = bg.addComponent(Graphics);
    const ov = Theme.authOverlay;
    const fill = transparent ? ov.fieldFill : Theme.card;
    const stroke = transparent ? ov.fieldStroke : Theme.primaryLight;
    // 悬浮在立绘上：浅雾底 + 深色字，保证可读且无黑框
    const textColor = transparent ? new Color(90, 45, 55, 255) : Theme.textDark;
    const phColor = transparent ? new Color(150, 110, 120, 220) : Theme.textLight;
    this.fillRect(g, w, h, fill, Theme.radiusSm);
    this.strokeRect(g, w - 2, h - 2, stroke, 1.5, Theme.radiusSm);

    const textNode = new Node('TEXT_LABEL');
    this.attachUI(textNode, wrap);
    this.ensureUITransform(textNode, w - 48, h - 16);
    textNode.setPosition(0, 0);
    const textLabel = this.createLabel(
      textNode, '', fontSize, textColor, w - 48, Label.HorizontalAlign.LEFT,
      transparent ? undefined : ov.textOutline, transparent ? 0 : 2,
    );
    if (authStyle) this.applyAuthFont(textLabel, fontSize);

    const phNode = new Node('PLACEHOLDER_LABEL');
    this.attachUI(phNode, wrap);
    this.ensureUITransform(phNode, w - 48, h - 16);
    phNode.setPosition(0, 0);
    const placeholderLabel = this.createLabel(
      phNode, placeholder, fontSize, phColor, w - 48, Label.HorizontalAlign.LEFT,
      transparent ? undefined : ov.textOutline, transparent ? 0 : 1,
    );
    if (authStyle) this.applyAuthFont(placeholderLabel, fontSize);

    const editBox = wrap.addComponent(EditBox);
    editBox.textLabel = textLabel;
    editBox.placeholderLabel = placeholderLabel;
    editBox.inputMode = EditBox.InputMode.SINGLE_LINE;
    editBox.returnType = EditBox.KeyboardReturnType.DONE;
    editBox.maxLength = 64;
    editBox.tabIndex = 0;
    if (password) editBox.inputFlag = EditBox.InputFlag.PASSWORD;

    return {
      node: wrap,
      editBox,
      getValue: () => editBox.string.trim(),
    };
  }

  /** 带标题的输入框（登录表单用） */
  static createLabeledField(
    parent: Node, label: string, placeholder: string, w: number, password = false, transparent = false,
    subHint = '',
  ): { node: Node; editBox: EditBox; getValue: () => string } {
    const wrap = new Node('LabeledField');
    this.attachUI(wrap, parent);
    this.ensureUITransform(wrap, w, subHint ? 128 : 108);
    const af = Theme.authFont;

    if (transparent) {
      const outlined = this.createOutlinedLabel(
        wrap, label, af.label, Theme.authOverlay.title, Theme.authOverlay.titleOutline, w,
        Label.HorizontalAlign.LEFT,
      );
      outlined.node.setPosition(-w / 2 + 8, subHint ? 46 : 40);
    } else {
      const lbl = this.createLabel(wrap, label, af.label, Theme.textLight, w, Label.HorizontalAlign.LEFT);
      lbl.node.setPosition(-w / 2 + 8, subHint ? 46 : 40);
    }

    if (subHint) {
      const hint = this.createLabel(
        wrap, subHint, af.hint, Theme.authOverlay.textMuted, w, Label.HorizontalAlign.LEFT,
      );
      hint.node.setPosition(-w / 2 + 8, 18);
    }

    const field = this.createTextField(wrap, placeholder, w, 68, password, transparent, af.field);
    field.node.setPosition(0, subHint ? -18 : -10);
    return field;
  }

  /** 悬浮玻璃面板 — onImage 时使用深玻璃底，叠在立绘上仍可读 */
  static createGlassPanel(
    parent: Node, w: number, h: number, name = 'GlassPanel', alpha = 210, onImage = false,
  ): Node {
    const panel = new Node(name);
    this.attachUI(panel, parent);
    this.ensureUITransform(panel, w, h);
    const ov = Theme.authOverlay;

    if (alpha > 30) {
      const shadow = new Node('Shadow');
      this.attachUI(shadow, panel);
      shadow.setPosition(0, -8);
      this.ensureUITransform(shadow, w + 12, h + 12);
      this.fillRect(
        shadow.addComponent(Graphics), w + 12, h + 12,
        new Color(0, 0, 0, onImage ? 70 : Math.min(50, alpha / 3)), Theme.radiusLg,
      );
    }

    const body = new Node('Body');
    this.attachUI(body, panel);
    this.ensureUITransform(body, w, h);
    const g = body.addComponent(Graphics);
    const fill = onImage
      ? new Color(ov.panelFill.r, ov.panelFill.g, ov.panelFill.b, alpha)
      : new Color(255, 255, 255, alpha);
    const stroke = onImage ? ov.panelStroke : new Color(255, 255, 255, Math.min(180, alpha + 60));
    this.fillRect(g, w, h, fill, Theme.radiusLg);
    this.strokeRect(g, w - 4, h - 4, stroke, 1.5, Theme.radiusLg);
    if (!onImage && alpha > 80) {
      this.strokeRect(g, w, h, new Color(255, 220, 235, 80), 1, Theme.radiusLg);
    }

    return panel;
  }

  /** 登录卡片顶部丝带 */
  static createAuthRibbon(parent: Node, text: string, alpha = 210, onImage = false): Node {
    const ribbon = new Node('AuthRibbon');
    this.attachUI(ribbon, parent);
    this.ensureUITransform(ribbon, 480, 52);
    const g = ribbon.addComponent(Graphics);
    const ov = Theme.authOverlay;
    const outer = onImage ? new Color(255, 220, 235, Math.min(255, alpha + 25)) : new Color(255, 220, 235, Math.min(255, alpha + 30));
    const inner = onImage
      ? new Color(ov.ribbonFill.r, ov.ribbonFill.g, ov.ribbonFill.b, alpha)
      : new Color(Theme.primary.r, Theme.primary.g, Theme.primary.b, alpha);
    g.fillColor = outer;
    g.roundRect(-240, -26, 480, 52, 26);
    g.fill();
    g.fillColor = inner;
    g.roundRect(-220, -20, 440, 40, 20);
    g.fill();
    this.strokeRect(g, 440, 40, new Color(255, 255, 255, Math.min(200, alpha + 35)), 1.5, 20);
    this.finalize(g);
    this.createLabel(ribbon, text, Theme.fontSubtitle, Theme.textOnPrimary, 440, Label.HorizontalAlign.CENTER, new Color(0, 0, 0, 200), 2);
    return ribbon;
  }

  /** 登录/注册 Tab 切换 — transparent 时使用半透明底 */
  static createTabBar(
    parent: Node, tabs: { key: string; label: string }[], onChange: (key: string) => void,
    transparent = false,
  ): { node: Node; setActive: (key: string) => void } {
    const bar = new Node('TabBar');
    this.attachUI(bar, parent);
    this.ensureUITransform(bar, 520, 56);
    const tabNodes: Record<string, { btn: Node; bg: Graphics }> = {};
    const gap = 520 / tabs.length;
    const ov = Theme.authOverlay;
    const inactiveFill = transparent ? ov.tabInactive : Theme.cardSoft;
    const activeFill = transparent ? ov.tabActive : Theme.primary;
    const inactiveText = transparent ? ov.textMuted : Theme.textLight;

    tabs.forEach((tab, i) => {
      const btn = new Node(`Tab_${tab.key}`);
      this.attachUI(btn, bar);
      btn.setPosition(-260 + gap * i + gap / 2, 0);
      this.ensureUITransform(btn, gap - 12, 48);
      const bg = btn.addComponent(Graphics);
      this.fillRect(bg, gap - 12, 48, inactiveFill, 24);
      if (transparent) {
        this.strokeRect(bg, gap - 16, 44, ov.fieldStroke, 1, 22);
      }
      this.createLabel(
        btn, tab.label, Theme.fontBody,
        transparent ? ov.text : inactiveText,
        gap - 20, Label.HorizontalAlign.CENTER,
        transparent ? ov.titleOutline : undefined, transparent ? 2 : 0,
      );
      this.makeClickable(btn, () => onChange(tab.key));
      tabNodes[tab.key] = { btn, bg };
    });

    const setActive = (key: string) => {
      Object.entries(tabNodes).forEach(([k, v]) => {
        const active = k === key;
        this.fillRect(v.bg, gap - 12, 48, active ? activeFill : inactiveFill, 24);
        if (transparent) {
          this.strokeRect(v.bg, gap - 16, 44, active ? ov.panelStroke : ov.fieldStroke, 1, 22);
        }
        const lbl = v.btn.getComponentInChildren(Label);
        if (lbl) {
          lbl.color = active
            ? (transparent ? ov.text : Theme.textOnPrimary)
            : (transparent ? ov.textMuted : inactiveText);
        }
      });
    };
    setActive(tabs[0]?.key || '');
    return { node: bar, setActive };
  }

  static toast(parent: Node, msg: string, duration = 2.5) {
    const t = new Node('Toast');
    this.attachUI(t, parent);
    t.setPosition(0, 220);
    const tw = Math.min(620, msg.length * 26 + 80);
    this.ensureUITransform(t, tw, 64);
    const g = t.addComponent(Graphics);
    this.fillRect(g, tw, 64, new Color(80, 50, 70, 220), 32);
    this.strokeRect(g, tw - 4, 60, Theme.primaryLight, 2, 30);
    this.createLabel(t, msg, Theme.fontSmall, Theme.textOnPrimary, tw - 20);
    t.addComponent(BlockInputEvents);
    const op = t.addComponent(UIOpacity);
    op.opacity = 0;
    tween(op).to(0.25, { opacity: 255 }).delay(duration).to(0.35, { opacity: 0 }).call(() => t.destroy()).start();
  }
}
