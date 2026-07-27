const app = getApp()
const TYPE_LABELS = {
  battle: '⚔️ 打怪', mini_game: '🎮 小游戏', hermit: '🧙 隐士', master: '🗡️ 高手',
  heavenly_secret: '🌟 天机', serendipity: '🌸 奇缘', treasure: '📦 宝箱', story: '📖 剧情'
}

Page({
  data: {
    event: null, snapshot: {}, content: {}, dialogues: [],
    status: 'pending', typeLabel: '', rewards: {}, granted: {}
  },

  onLoad(opt) {
    this.eventId = opt.id
    app.api.get('/map/events').then(res => {
      const event = (res.events || []).find(e => e.id == opt.id)
      if (!event) return wx.showToast({ title: '事件不存在', icon: 'none' })
      const snap = event.event_snapshot || {}
      const content = snap.content || {}
      this.setData({
        event, snapshot: snap, content,
        dialogues: content.dialogues || [],
        status: event.status,
        typeLabel: TYPE_LABELS[snap.event_type] || snap.event_type,
        rewards: snap.rewards_config || {},
        granted: event.rewards_granted || {}
      })
    })
  },

  start() {
    app.api.post(`/map/events/${this.eventId}/start`).then(res => {
      this.setData({ status: 'in_progress' })
      wx.showToast({ title: '事件开始', icon: 'success' })
    })
  },

  complete(e) {
    const outcome = e.currentTarget.dataset.outcome === 'success' ? 'success' : 'fail'
    app.api.post(`/map/events/${this.eventId}/complete`, { outcome }).then(res => {
      this.setData({
        status: outcome === 'success' ? 'completed' : 'failed',
        granted: res.rewards || {}
      })
      if (outcome === 'success' && res.rewards) {
        wx.showToast({ title: `+${res.rewards.coins || 0}金币`, icon: 'success' })
      }
    })
  },

  goBack() { wx.navigateBack() }
})
