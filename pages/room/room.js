Page({
  data: { room: {}, shopItems: [], owned: [], placedItems: [] },
  onShow() { this.load() },
  load() {
    const api = getApp().api
    Promise.all([api.get('/room'), api.get('/room/shop')]).then(([room, shop]) => {
      const placed = []
      const layout = room.layout || {}
      Object.keys(layout).forEach(slot => {
        (layout[slot] || []).forEach(item => {
          placed.push({ slot, name: item.name })
        })
      })
      this.setData({
        room, shopItems: shop.decorations,
        owned: room.owned_decorations || [], placedItems: placed
      })
    })
  },
  buy(e) {
    getApp().api.post('/room/purchase', { decoration_id: e.currentTarget.dataset.id })
      .then(() => { wx.showToast({ title: '购买成功', icon: 'success' }); this.load() })
      .catch(err => wx.showToast({ title: err, icon: 'none' }))
  },
  place(e) {
    const { id, slot } = e.currentTarget.dataset
    const slotType = ['wallpaper', 'floor'].includes(slot) ? slot : 'furniture'
    getApp().api.post('/room/place', { decoration_id: id, slot_type: slotType, position: { x: 0, y: 0 } })
      .then(res => {
        wx.showToast({ title: '放置成功', icon: 'success' })
        this.load()
      }).catch(err => wx.showToast({ title: err, icon: 'none' }))
  }
})
