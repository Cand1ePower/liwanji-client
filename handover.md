# Flight Sage 项目交接文档

## 1. 项目概述 (Overview)
**Flight Sage** 是一款结合了**航空 (Aviation)** 与 **奇幻 (Fantasy)** 双重主题的个人记录与分析应用。
它允许用户记录“飞行日志”（或“魔法咏唱”），并提供详细的数据统计、雷达共鸣（社交）和云端同步功能。核心设计理念是**沉浸式体验 (Immersive UI)** 和 **隐私优先 (Local First)**。

## 2. 技术栈 (Tech Stack)

### 客户端 (Client)
- **框架**: uni-app (Vue 3)
- **平台**: Android / iOS App (主要), H5 (仅展示/调试)
- **样式**: CSS3 (Glassmorphism, Animations), Scoped CSS
- **存储**: SQLite (App端) + LocalStorage (Web回退)
- **网络**: `uni.request` 封装 (`request.js`)
- **构建**: HBuilderX / Vite

### 服务端 (Server)
- **语言**: Go (Golang)
- **框架**: Gin Web Framework
- **ORM**: GORM
- **数据库**: MySQL (生产环境) / SQLite (开发环境)
- **缓存**: 暂无 (预留 Redis)
- **部署**: Docker / 直接二进制运行

## 3. 项目结构 (Project Structure)

### 客户端 (`client/flight-sage`)
```text
src/
├── common/
│   ├── db.js          # [核心] 本地数据库封装、同步逻辑、加密逻辑
│   ├── request.js     # 网络请求封装 (统一拦截、Token注入、Auth头覆写)
│   └── updater.js     # 应用自动更新逻辑 (App升级)
├── components/
│   ├── Dashboard.vue  # [核心] 首页日历、数据概览
│   ├── Logger.vue     # [核心] 日志录入弹窗 (地图定位、时长、评分)
│   ├── LogList.vue    # 日志详情列表 (编辑/删除)
│   ├── Profile.vue    # 个人档案卡片 (展示ID、等级)
│   ├── Resonance.vue  # [社交] 信号塔/雷达页面 (查看全网数据)
│   └── Stats.vue      # 统计页面 (图表分析)
├── pages/
│   ├── index/         # 主入口 (单页应用模式，包含 Tab 切换逻辑)
│   ├── auth/          # 登录/注册/验证码页面
│   ├── settings/      # 设置页 (主题切换、数据管理)
│   └── logs/          # (旧) 独立日志列表页
├── static/            # 静态资源 (图片/图标)
├── App.vue            # 全局生命周期、沉浸式导航栏配置
├── main.js            # Vue 初始化
├── manifest.json      # App 打包配置 (权限、SDK、图标)
└── pages.json         # 路由与全局样式配置
```

### 服务端 (`server/go_flight`)
```text
├── controllers/       # 控制器 (Auth, Log, User, Resonance, System)
├── models/            # GORM 数据模型 (User, LogEntry)
├── routers/           # 路由定义 (API Grouping)
├── middlewares/       # 中间件 (JWT Auth, CORS)
├── utils/             # 工具类 (加密、验证码)
├── main.go            # 入口文件
└── config.yaml        # (可选) 配置文件 (目前部分硬编码或用环境变量)
```

## 4. 核心功能与机制 (Key Features)

### 4.1 双主题系统 (Dual Theme)
系统支持 `AVIATION` (航空/工业风) 和 `FANTASY` (奇幻/魔法风) 两种模式。
*   **切换**: Settings 页或 Profile 页切换。
*   **实现**: 全局 `themeMode` 状态，组件内通过 `:class="themeMode"` 动态挂载 CSS 类 (e.g., `.mod-avi` vs `.mod-fan`)。

### 4.2 本地优先与数据同步 (Local First & Sync)
*   **存储**: 数据优先写入本地 `local_logs` SQLite 表 (Schema v3)。
*   **Schema 3.0**: 敏感字段 (Address, Lat, Lng, Notes) 全部加密存储 (`enc_` 前缀)，仅 UUID, Mode, Duration 等字段明文用于索引。
*   **同步**: `DB.syncData()` 自动触发。
    *   **上传**: 扫描 `is_synced = 0` 的记录上传到 `/api/log/upload`。
    *   **下载**: 登录时拉取云端数据合并。
    *   **游客机制**: 注册时会自动将本地游客数据 (user_id=0) `claim` 给新账号。

### 4.3 沉浸式 UI (Immersive UI)
*   **导航栏**: `pages.json` 中 `navigationStyle: custom`，隐藏系统原生导航栏。
*   **全屏**: `App.vue/onShow` 调用 `plus.navigator.hideSystemNavigation()` 隐藏安卓底部虚拟按键。
*   **自定义 Dock**: 首页底部悬浮 Dock 栏替代原生 TabBar。

### 4.4 鉴权与安全
*   **Token**: 登录返回 JWT Token，存入 Storage `auth_token`。
*   **Request**: `request.js` 自动注入 `Authorization: Bearer <token>`。
*   **特殊接口**: 删除接口 (`/log/delete`) 显式要求传递 UserID 作为 Bearer Token (临时逻辑)，已在 `db.js` 中通过 `header` 覆写实现。

## 5. 最近更新 (Recent Changes)
*   **UI 本地化**: Dashboard 操作卡片文案全面汉化 (查看归档/正在解密...)。
*   **交互优化**: 首页日历点击逻辑优化（一击选中，二击查看）。
*   **导航栏隐藏**: Settings 和 Auth/Account 页面去除顶部导航栏，统一全屏风格。
*   **个人信息同步**:
    *   Account 页支持修改昵称、性别、MBTI。
    *   调用 `/user/update` 接口，并已加上 Auth Header。
*   **日志删除**: 实现本地删除 + 云端同步删除 (`/log/delete`)。

## 6. 已知问题与后续计划 (Known Issues & WIP)
*   **修改密码**: 按钮还在 WIP 状态 (Access Denied)。
*   **导入数据**: Settings 页导入功能暂未实现。
*   **关闭动画**: 弹窗关闭动画目前较生硬，待优化。
*   **验证码**: 注册流程目前依赖后端发送模拟验证码 (Log中查看)。

## 7. 运行指南 (How to Run)
1.  **启动后端**: 在 `server/go_flight` 下运行 `go run main.go` (默认端口 8080)。
2.  **启动前端**: 使用 HBuilderX 打开 `client/flight-sage`，运行到 Android 模拟器或真机基座。
3.  **调试**: 前端修改 `request.js` 中的 `BASE_URL` 指向你的后端 IP。
