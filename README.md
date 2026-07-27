# 花语心途 · Cocos Creator 前端

女性向 Q 萌养成小游戏，对接 Rails 后端 `b_api`。

## 技术栈

- **Cocos Creator 3.8+**（TypeScript）
- **微信小游戏** / 浏览器预览
- **Rails API** `http://127.0.0.1:3000/api/v1`

## 项目结构

```
f_miniapp/
├── assets/scripts/
│   ├── core/           # ApiService · GameStore · UITheme · UIBuilder
│   ├── panels/         # 各功能面板（Hub/Map/Care/Story/Learning...）
│   └── scenes/         # BootController · MainController
├── assets/scenes/      # Boot.scene · Main.scene
├── game.json           # 微信小游戏配置
├── project.config.json
└── pages/              # (旧原生小程序，可忽略)
```

## 游戏流程

```
Boot 启动 → 登录 Rails API → 进入 Main 场景
    ↓
Hub 大厅（签到/导航）
    ├── 幻境地图 → 移动/探索 → 随机事件（打怪/小游戏/奇缘...）
    ├── 养成互动 → 喂食/玩耍/换装/聊天/休息
    ├── 主线剧情 → 章节/开始/完成
    ├── 学习进阶 → 课程/技能详情/里程碑
    ├── 装饰小窝 → 购买/放置
    ├── 精品商店 → 购买物品
    ├── 成就殿堂
    └── 我的资料 → 钱包流水
```

## 快速开始

### 1. 启动 Rails 后端

```powershell
cd E:\newwork\miniapp_game_test\b_api
bundle exec rails server -b 0.0.0.0 -p 3000
```

### 2. 用 Cocos Creator 打开项目

1. 安装 [Cocos Creator 3.8.x](https://www.cocos.com/creator-download)
2. **打开项目** → 选择 `f_miniapp` 目录
3. 首次打开若提示缺少场景，按下面步骤关联脚本

### 3. 场景配置（首次）

**Boot 场景** (`assets/scenes/Boot.scene`)：
- 创建 Canvas 节点
- 挂载 `BootController` 脚本
- 设为启动场景（Project Settings → Launch Scene）

**Main 场景** (`assets/scenes/Main.scene`)：
- 创建 Canvas 节点
- 挂载 `MainController` 脚本

### 4. 预览

- **浏览器**：Cocos Creator → 预览按钮（▶）
- **微信小游戏**：菜单 → 项目 → 构建发布 → 微信小游戏 → 构建
  - 用微信开发者工具打开 `build/wechatgame` 目录
  - 勾选「不校验合法域名」

### 5. 修改 API 地址

编辑 `assets/scripts/core/ApiService.ts`：

```typescript
const DEFAULT_BASE = 'http://127.0.0.1:3000/api/v1';
// 真机调试改为局域网 IP，如：
// const DEFAULT_BASE = 'http://192.168.1.100:3000/api/v1';
```

## API 对照表

| 面板 | ApiService 方法 | Rails 路径 |
|------|----------------|------------|
| 登录 | `login()` | POST /auth/login |
| 大厅 | `me()` / `checkIn()` | GET /auth/me · POST /daily/check_in |
| 地图 | `mapEnter/Move/Explore` | POST /map/* |
| 事件 | `startMapEvent/completeMapEvent` | POST /map/events/:id/* |
| 养成 | `care()` | POST /characters/:id/care |
| 剧情 | `storyChapters/startEpisode/completeEpisode` | /story/* |
| 学习 | `learningCategories/startCourse/completeCourse` | /learning/* |
| 技能 | `skillDetail()` | GET /learning/skills/:id |
| 小窝 | `room/roomShop/buyDecoration/placeDecoration` | /room/* |
| 商店 | `shopItems/purchase` | /shop/* |
| 成就 | `achievements()` | GET /achievements |
| 资料 | `wallet()` | GET /economy/wallet |

## UI 风格

- 粉紫 Q 萌主题（`UITheme.ts`）
- 圆角卡片 + 渐变背景
- 程序化 UI（无需美术资源即可运行）
- 后续可在 Cocos 编辑器中替换为 Spine/序列帧角色

## Swagger 文档

http://127.0.0.1:3000/api-docs/index.html
