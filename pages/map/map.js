const app = getApp()
const TYPE_LABELS = {
  battle: '打怪', mini_game: '小游戏', hermit: '隐士', master: '高手',
  heavenly_secret: '天机', serendipity: '奇缘', treasure: '宝箱', story: '剧情'
}

Page({
  data: {
    map: {}, state: {}, zones: [], currentZone: null,
    dotX: 50, dotY: 50, pendingEvents: [], lastEvent: null,
    typeLabels: TYPE_LABELS
  },

  onLoad() { this.enterMap() },

  enterMap() {
    app.api.post('/map/enter').then(res => {
      this.applyMapData(res)
    }).catch(err => wx.showToast({ title: err, icon: 'none' }))
  },

  applyMapData(res) {
    const map = res.map
    const state = res.state
    const dotX = map.width ? (state.pos_x / map.width * 100) : 50
    const dotY = map.height ? (state.pos_y / map.height * 100) : 50
    const zone = (res.zones || []).find(z =>
      state.pos_x >= z.x_min && state.pos_x <= z.x_max &&
      state.pos_y >= z.y_min && state.pos_y <= z.y_max
    )
    const pending = (res.pending_events || []).map(e => ({
      ...e,
      dotX: map.width ? (e.pos_x / map.width * 100) : 50,
      dotY: map.height ? (e.pos_y / map.height * 100) : 50
    }))
    this.setData({ map, state, zones: res.zones || [], currentZone: zone,
      dotX, dotY, pendingEvents: pending })
  },

  move(e) {
    const dx = parseInt(e.currentTarget.dataset.dx)
    const dy = parseInt(e.currentTarget.dataset.dy)
    const newX = this.data.state.pos_x + dx
    const newY = this.data.state.pos_y + dy
    app.api.post('/map/move', { map_id: this.data.map.id, pos_x: newX, pos_y: newY })
      .then(res => {
        const dotX = this.data.map.width ? (res.state.pos_x / this.data.map.width * 100) : 50
        const dotY = this.data.map.height ? (res.state.pos_y / this.data.map.height * 100) : 50
        this.setData({ state: res.state, currentZone: res.zone, dotX, dotY })
      })
  },

  explore() {
    wx.showLoading({ title: '探索中...' })
    app.api.post('/map/explore', { map_id: this.data.map.id }).then(res => {
      wx.hideLoading()
      this.setData({ lastEvent: res.event })
      wx.showModal({
        title: '发现事件!',
        content: `${res.template.name}\n${TYPE_LABELS[res.template.event_type] || res.template.event_type}`,
        confirmText: '前往',
        success: r => { if (r.confirm) this.goEvent({ currentTarget: { dataset: { id: res.event.id } } }) }
      })
      this.enterMap()
    }).catch(err => { wx.hideLoading(); wx.showToast({ title: err, icon: 'none' }) })
  },

  goEvent(e) {
    wx.navigateTo({ url: `/pages/map-event/map-event?id=${e.currentTarget.dataset.id}` })
  },

  goHome() { wx.redirectTo({ url: '/pages/index/index' }) },
  goSkills() { wx.navigateTo({ url: '/pages/learning/learning' }) }
})
