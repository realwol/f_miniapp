Page({
  data: {
    episode: null, started: false,
    speakerMap: { narrator: '📖旁白', girl: '🌸小雪', player: '💫你' }
  },
  onLoad(opt) {
    this.episodeId = opt.id
    getApp().api.get('/story/chapters').then(res => {
      let ep = null
      res.chapters.forEach(ch => ch.episodes.forEach(e => { if (e.id == opt.id) ep = e }))
      this.setData({ episode: ep, started: ep?.progress?.status === 'in_progress' })
    })
  },
  start() {
    getApp().api.post(`/story/episodes/${this.episodeId}/start`).then(() => {
      this.setData({ started: true })
      wx.showToast({ title: '剧情开始', icon: 'success' })
    })
  },
  complete() {
    getApp().api.post(`/story/episodes/${this.episodeId}/complete`).then(res => {
      wx.showModal({ title: '剧情完成!', content: `获得 ${res.rewards.coins} 金币`, showCancel: false,
        success: () => wx.navigateBack() })
    })
  }
})
