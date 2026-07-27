import { ApiService } from './ApiService';

/** 微信小游戏授权登录 */
export async function loginWithWechat(): Promise<{ user: any; token: string }> {
  const wx = (globalThis as any).wx;
  if (wx?.login) {
    return new Promise((resolve, reject) => {
      wx.login({
        success: (res: { code?: string }) => {
          if (!res.code) {
            reject(new Error('微信授权失败，未获取 code'));
            return;
          }
          ApiService.login({ code: res.code }).then(resolve).catch(reject);
        },
        fail: (err: { errMsg?: string }) => reject(new Error(err?.errMsg || '微信授权失败')),
      });
    });
  }

  // Cocos 浏览器预览：模拟微信 code
  return ApiService.login({ code: `dev_wx_${Date.now()}` });
}

export function isWechatRuntime(): boolean {
  const wx = (globalThis as any).wx;
  return !!(wx?.login && typeof window === 'undefined');
}
