const app = getApp()
const STAGE_MAP = { baby: '婴儿期', child: '儿童期', teen: '少女期', adult: '成熟期' }

Page({
  data: {
    user: {},
    character: null,
    dailyStatus: {},
    checkedIn: true,
    expPercent: 0,
    statList: [],
    achievementStats: null,
    navItems: [
      { icon: '🗺️', label: '进入地图', path: '/pages/map/map' },
      { icon: '💝', label: '养成互动', path: '/pages/care/care' },
      { icon: '📖', label: '主线剧情', path: '/pages/story/story' },
      { icon: '🎓', label: '学习进阶', path: '/pages/learning/learning' },
      { icon: '🏠', label: '装饰小窝', path: '/pages/room/room' },
      { icon: '🛍️', label: '商店', path: '/pages/shop/shop' },
      { icon: '🏆', label: '成就', path: '/pages/achievements/achievements' },
      { icon: '👤', label: '我的', path: '/pages/profile/profile' }
    ]
  },

  onShow() { this.loadData() },

  loadData() {
    app.fetchMe().then(res => {
      const c = res.character
      const statList = c ? [
        { key: 'mood', label: '心情', value: c.mood, percent: c.mood },
        { key: 'energy', label: '体力', value: c.energy, percent: c.energy },
        { key: 'hunger', label: '饱腹', value: 100 - c.hunger, percent: 100 - c.hunger },
        { key: 'affection', label: '好感', value: c.affection, percent: Math.min(c.affection, 100) }
      ] : []
      const expPercent = res.user.exp_to_next_level
        ? Math.round(res.user.total_exp / res.user.exp_to_next_level * 100) : 0
      this.setData({
        user: res.user,
        character: c,
        stageText: c ? STAGE_MAP[c.stage] || c.stage : '',
        statList,
        expPercent,
        dailyStatus: res.daily_status || {},
        checkedIn: res.daily_status?.checked_in_today,
        achievementStats: res.achievement_stats
      })
    })
  },

  checkIn() {
    app.api.post('/daily/check_in').then(res => {
      wx.showToast({ title: `+${res.reward.coins}金币`, icon: 'success' })
      if (res.new_achievements?.length) {
        wx.showModal({ title: '成就解锁!', content: res.new_achievements.map(a => a.title).join('\n') })
      }
      this.loadData()
    }).catch(err => wx.showToast({ title: err, icon: 'none' }))
  },

  goPage(e) {
    const path = e.currentTarget.dataset.path
    if (path === '/pages/map/map') {
      wx.redirectTo({ url: path })
    } else {
      wx.navigateTo({ url: path })
    }
  }
})
