/** 角色外观配置与展示 */

export interface CharacterAppearance {
  gender?: string;
  hairstyle?: string;
  personality?: string;
  face?: string;
  height?: string;
  hair?: string;
  outfit?: string;
  skin_tone?: string;
  accessory?: string;
  customized?: boolean;
}

export const APPEARANCE_OPTIONS = {
  gender: [
    { id: 'female', label: '女生', emoji: '👧' },
    { id: 'male', label: '男生', emoji: '👦' },
  ],
  hairstyle: [
    { id: 'long_black', label: '黑长直', emoji: '💇‍♀️' },
    { id: 'short_brown', label: '短棕发', emoji: '💇' },
    { id: 'twin_tail', label: '双马尾', emoji: '🎀' },
    { id: 'curly_blonde', label: '金卷发', emoji: '✨' },
    { id: 'ponytail', label: '高马尾', emoji: '🌸' },
  ],
  personality: [
    { id: 'gentle', label: '温柔', emoji: '🌷' },
    { id: 'lively', label: '活泼', emoji: '🌈' },
    { id: 'cool', label: '酷飒', emoji: '🌙' },
    { id: 'elegant', label: '优雅', emoji: '👑' },
  ],
  face: [
    { id: 'round', label: '圆脸', emoji: '☺️' },
    { id: 'oval', label: '鹅蛋脸', emoji: '😊' },
    { id: 'heart', label: '心形脸', emoji: '💕' },
    { id: 'square', label: '方脸', emoji: '😌' },
  ],
  height: [
    { id: 'petite', label: '娇小', emoji: '🌱' },
    { id: 'medium', label: '适中', emoji: '🌿' },
    { id: 'tall', label: '高挑', emoji: '🌳' },
  ],
} as const;

export type CustomizeChoices = {
  name: string;
  gender: string;
  hairstyle: string;
  personality: string;
  face: string;
  height: string;
};

export const DEFAULT_CHOICES: CustomizeChoices = {
  name: '小花儿',
  gender: 'female',
  hairstyle: 'long_black',
  personality: 'gentle',
  face: 'round',
  height: 'medium',
};

export function needsCustomization(appearance?: CharacterAppearance | null): boolean {
  return !appearance || appearance.customized !== true;
}

export function appearanceAvatarText(
  appearance?: CharacterAppearance | null,
  stage?: string,
): string {
  if (!appearance || !appearance.customized) {
    return { baby: '🍼', child: '🌱', teen: '🌸', adult: '👑' }[stage || 'teen'] || '🌸';
  }

  const gender = APPEARANCE_OPTIONS.gender.find((o) => o.id === appearance.gender)?.emoji || '👧';
  const hair = APPEARANCE_OPTIONS.hairstyle.find((o) => o.id === appearance.hairstyle)?.emoji || '💇‍♀️';
  const mood = APPEARANCE_OPTIONS.personality.find((o) => o.id === appearance.personality)?.emoji || '🌷';
  const face = APPEARANCE_OPTIONS.face.find((o) => o.id === appearance.face)?.emoji || '☺️';
  const height = APPEARANCE_OPTIONS.height.find((o) => o.id === appearance.height)?.emoji || '🌿';

  return `${gender}\n${hair}${face}\n${mood}${height}`;
}

export function appearanceSummary(appearance?: CharacterAppearance | null): string {
  if (!appearance) return '尚未定制形象';
  const pick = (key: keyof typeof APPEARANCE_OPTIONS, id?: string) =>
    APPEARANCE_OPTIONS[key].find((o) => o.id === id)?.label || '';
  return [
    pick('gender', appearance.gender),
    pick('hairstyle', appearance.hairstyle),
    pick('personality', appearance.personality),
    pick('face', appearance.face),
    pick('height', appearance.height),
  ].filter(Boolean).join(' · ');
}
