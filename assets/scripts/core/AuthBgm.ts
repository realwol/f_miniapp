import { AudioClip, AudioSource, Node, assetManager, resources } from 'cc';
import { UIBuilder } from './UIBuilder';
import { ApiService } from './ApiService';

/**
 * 登录 BGM — 优先本地古筝风循环（程序合成五声慢板，无版权风险）
 * 备选：Rails public/assets/login_bgm.wav
 */
const BGM_LOCAL = 'audio/login_bgm_gufeng';

export class AuthBgm {
  private source: AudioSource | null = null;
  private host: Node | null = null;

  play(parent: Node) {
    if (this.source?.playing) return;
    this.host = new Node('AuthBgm');
    UIBuilder.attachUI(this.host, parent);
    this.source = this.host.addComponent(AudioSource);
    this.source.loop = true;
    this.source.volume = 0.38;
    this.source.playOnAwake = false;

    this.loadClip((clip) => {
      if (!clip || !this.source) return;
      this.source.clip = clip;
      try { this.source.play(); } catch (_) { /* 等待用户交互 */ }
    });
  }

  private loadClip(done: (clip: AudioClip | null) => void) {
    resources.load(BGM_LOCAL, AudioClip, (err, local) => {
      if (!err && local) {
        done(local);
        return;
      }
      const base = ApiService.baseUrl.replace(/\/api\/v1\/?$/, '');
      assetManager.loadRemote<AudioClip>(`${base}/assets/login_bgm.wav`, { ext: '.wav' }, (err2, remote) => {
        if (!err2 && remote) {
          done(remote);
          return;
        }
        console.warn('[AuthBgm] load failed', err, err2);
        done(null);
      });
    });
  }

  ensurePlaying() {
    if (!this.source?.playing && this.source?.clip) {
      try { this.source.play(); } catch (_) { /* ignore */ }
    }
  }

  stop() {
    this.source?.stop();
    this.source = null;
    this.host?.destroy();
    this.host = null;
  }
}
