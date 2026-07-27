Page({
  data: {
    tab: 'all', items: [], allItems: [],
    types: ['food', 'outfit', 'gift', 'consumable'],
    typeLabels: { food: '食物', outfit: '服装', gift: '礼物', consumable: '道具' }
  },
  onShow() {
    getApp().api.get('/shop/items').then(res => {
      this.setData({ allItems: res.items, items: res.items })
    })
  },
  setTab(e) {
    const tab = e.currentTarget.dataset.tab
    const items = tab === 'all' ? this.data.allItems : this.data.allItems.filter(i => i.item_type === tab)
    this.setData({ tab, items })
  },
  buy(e) {
    getApp().api.post('/shop/purchase', { item_id: e.currentTarget.dataset.id })
      .then(() => wx.showToast({ title: '购买成功', icon: 'success' }))
      .catch(err => wx.showToast({ title: err, icon: 'none' }))
  }
})
