const app = getApp()
Page({
  data: {
    character: null,
    stats: [],
    actions: [
      { type: 'feed', icon: '🍰', label: '喂食' },
      { type: 'play', icon: '🎮', label: '玩耍' },
      { type: 'dress', icon: '👗', label: '换装' },
      { type: 'talk', icon: '💬', label: '聊天' },
      { type: 'rest', icon: '😴', label: '休息' }
    ],
    lastResult: ''
  },
  onShow() { this.load() },
  load() {
    app.api.get('/characters').then(res => {
      const c = res.characters[0]
      if (!c) return
      this.setData({
        character: c,
        stats: [
          { k: 'mood', label: '心情', val: c.mood, pct: c.mood },
          { k: 'energy', label: '体力', val: c.energy, pct: c.energy },
          { k: 'hunger', label: '饱腹', val: 100 - c.hunger, pct: 100 - c.hunger }
        ]
      })
    })
  },
  doCare(e) {
    const type = e.currentTarget.dataset.type
    app.api.post(`/characters/${this.data.character.id}/care`, { action_type: type })
      .then(res => {
        const ch = res.changes || {}
        const parts = Object.keys(ch).map(k => `${k}+${ch[k]}`)
        this.setData({ lastResult: parts.join(' '), character: res.character })
        this.load()
        wx.showToast({ title: '互动成功', icon: 'success' })
        if (res.new_achievements?.length) {
          wx.showModal({ title: '🏆成就解锁', content: res.new_achievements[0].title })
        }
      }).catch(err => wx.showToast({ title: err, icon: 'none' }))
  }
})
