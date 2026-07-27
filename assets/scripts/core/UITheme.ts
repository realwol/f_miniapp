import { Color } from 'cc';

/** 奇迹暖暖 / 浪漫餐厅风 — 梦幻少女养成 UI 主题 */
export const Theme = {
  // 背景层次
  bgDeep: new Color(245, 235, 255, 255),
  bgMid: new Color(255, 250, 252, 255),
  bgLight: new Color(255, 245, 248, 255),
  bgGradientTop: new Color(248, 238, 255, 255),
  bgGradientMid: new Color(255, 252, 250, 255),
  bgGradientBottom: new Color(255, 240, 245, 255),

  // 卡片与面板
  card: new Color(255, 255, 255, 252),
  cardSoft: new Color(255, 252, 254, 245),
  panelGlass: new Color(255, 255, 255, 210),
  shadow: new Color(220, 180, 210, 60),

  // 主色 — 玫瑰金 + 薰衣草
  primary: new Color(232, 126, 168, 255),
  primaryLight: new Color(255, 200, 220, 255),
  primaryDark: new Color(195, 80, 130, 255),
  accent: new Color(180, 140, 220, 255),
  accentLight: new Color(230, 210, 255, 255),
  roseGold: new Color(220, 170, 140, 255),
  roseGoldLight: new Color(255, 220, 190, 255),

  // 资源色
  gold: new Color(255, 190, 90, 255),
  goldDark: new Color(220, 150, 50, 255),
  gem: new Color(160, 120, 230, 255),
  gemLight: new Color(210, 190, 255, 255),
  energy: new Color(120, 210, 180, 255),

  // 文字
  text: new Color(90, 70, 85, 255),
  textDark: new Color(60, 45, 55, 255),
  textLight: new Color(160, 140, 155, 255),
  textOnPrimary: new Color(255, 255, 255, 255),
  textGold: new Color(180, 120, 40, 255),

  // 状态
  success: new Color(130, 210, 160, 255),
  warning: new Color(255, 180, 100, 255),
  danger: new Color(240, 120, 130, 255),
  panelBg: new Color(255, 245, 250, 240),

  // 尺寸
  radius: 28,
  radiusSm: 18,
  radiusLg: 36,
  radiusPill: 999,

  fontHero: 56,
  fontTitle: 38,
  fontSubtitle: 26,
  fontBody: 24,
  fontSmall: 20,
  fontTiny: 16,

  // 布局
  shellTop: 110,
  shellBottom: 128,
  contentTop: 500,
  contentBottom: -440,

  /** 叠在立绘上的悬浮 UI（无黑底面板，浅雾玻璃 + 古风标题色） */
  authOverlay: {
    panelFill: new Color(255, 248, 252, 0),
    panelStroke: new Color(255, 230, 210, 0),
    fieldFill: new Color(255, 250, 252, 88),
    fieldStroke: new Color(255, 220, 190, 200),
    tabInactive: new Color(255, 255, 255, 70),
    tabActive: new Color(210, 120, 140, 200),
    text: new Color(255, 252, 248, 255),
    textMuted: new Color(255, 245, 235, 230),
    textOutline: new Color(90, 45, 55, 200),
    title: new Color(255, 252, 245, 255),
    titleOutline: new Color(45, 20, 30, 210),
    subtitle: new Color(255, 245, 235, 245),
    ribbonFill: new Color(210, 120, 140, 200),
    hint: new Color(255, 248, 240, 240),
    error: new Color(255, 150, 150, 255),
  },

  /** 登录页字号（整体偏大） */
  authFont: {
    title: 64,
    subtitle: 28,
    label: 22,
    field: 28,
    hint: 20,
    button: 28,
    send: 22,
  },

  /** 登录页古风字体栈（楷/宋/仿宋，微信与浏览器尽量回退到系统内置） */
  authFontFamily: 'STKaiti, KaiTi, FZShuTi, STSong, SimSun, FangSong, serif',
};

export const STAGE_EMOJI: Record<string, string> = {
  baby: '🍼', child: '🌱', teen: '🌸', adult: '👑',
};

export const STAGE_LABEL: Record<string, string> = {
  baby: '婴儿期', child: '儿童期', teen: '少女期', adult: '成熟期',
};

/** 面板标题装饰 */
export const PANEL_TITLES: Record<string, { icon: string; title: string; sub: string }> = {
  hub: { icon: '🌸', title: '花语心途', sub: '在幻境里，养一朵属于自己的光' },
  map: { icon: '🗺️', title: '幻境仙踪', sub: '探索未知，邂逅奇缘' },
  care: { icon: '💝', title: '心动日常', sub: '用心陪伴，见证成长' },
  story: { icon: '📖', title: '星愿剧情', sub: '每一章都是独家记忆' },
  learning: { icon: '🎓', title: '优雅学堂', sub: '提升气质与才华' },
  room: { icon: '🏠', title: '梦幻小窝', sub: '打造专属浪漫空间' },
  shop: { icon: '🛍️', title: '精品衣橱', sub: '精选好物，点亮日常' },
  profile: { icon: '👑', title: '我的名片', sub: '记录你的闪耀时刻' },
  achievements: { icon: '🏆', title: '荣耀殿堂', sub: '每一份努力都值得被看见' },
  event: { icon: '✨', title: '奇遇事件', sub: '命运安排的惊喜' },
  skill: { icon: '🌟', title: '技能绽放', sub: '专长进阶之路' },
};
