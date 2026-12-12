# 个人 3D 生活作品集

一个无需构建即可部署的个人网站基础架构，包含：

- 以“四十岁 / 外企 / 异地生活 / 足球 / 吉他 / 阅读 / 天秤座 INFJ”为内容主线的个人气质
- 暖白、森林绿和薄荷绿的国际创意团队风格视觉
- 本地 Three.js 3D 首页，不依赖外部 CDN
- 十个地点的可交互 3D 生活地图：家、公司、球场、商场、电影院、琴房、读书房、独处地、大河、大山
- 3D 小人在地图中行走并前往所选地点
- 全屏第三人称 3D 游览模式，支持跟随镜头、拖动环顾、缩放和退出
- 轻量日系动画半身像导游“阿衡”，支持眨眼、发丝摆动和鼠标视角
- 日常生活、爱好、见闻和感想信息流
- 作品集、个人介绍和联系方式
- 本地演示发布与留言
- Supabase 邮箱登录、图片上传、数据库存储和实时留言
- 手机快捷发布页：多图、自动压缩、本地草稿和系统分享入口
- 可安装 PWA 与离线启动
- GitHub Pages 自动部署
- Cloudflare Pages、Vercel、Netlify 静态部署支持
- 域名配置脚本、SEO、站点地图和 404 页面

## 本地预览

在当前目录运行：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\serve.ps1 -OpenBrowser
```

默认地址：

```text
http://127.0.0.1:4173/
```

不要直接双击 `index.html`，浏览器会阻止部分本地 JSON 请求。

## 手机快捷上传

打开：

```text
http://127.0.0.1:4173/publish.html
```

支持：

- 一次选择或拍摄最多 6 张照片
- 自动压缩图片
- 保存草稿到浏览器 IndexedDB
- 本地模式发布后立即显示在首页
- 云端模式通过 Supabase 发布

正式部署到 HTTPS 后，可在手机浏览器中安装到主屏幕。支持 Web Share Target 的 Android/PWA 可以从相册或微信保存的照片中直接“分享 → 生活现场”。iPhone 可直接在发布页选择照片；不同 iOS 版本对 PWA 系统分享目标的限制不同。

PWA 和系统分享入口需要通过 HTTPS 或 `localhost` 访问，不能直接双击 HTML 文件使用。

## 修改个人资料

编辑 [`content/site.json`](./content/site.json)：

- `name`
- `intro`
- `location`
- `focus`
- `personality`
- `bio`
- `email`

姓名、城市和邮箱当前是可替换占位。将 `.about__portrait-core` 替换为自己的照片时，可以把照片放入 `media/profile/`，再修改 `index.html` 中对应区域。

## 修改生活记录和作品

静态基础内容：

- [`content/life.json`](./content/life.json)
- [`content/works.json`](./content/works.json)

图片放在：

- `media/life/`
- `media/works/`

网页中的“发布一条生活”在未配置后端时会写入浏览器 `localStorage`，适合体验和测试。要让内容对所有访客可见，请按 [`SUPABASE_SETUP.md`](./SUPABASE_SETUP.md) 配置。

## 自定义 3D 导游

导游的姓名、欢迎语、服装颜色和导览文案位于 [`content/guide.json`](./content/guide.json)。详细说明见 [`GUIDE.md`](./GUIDE.md)。

## 部署

### GitHub Pages

1. 将本目录作为一个 GitHub 仓库推送。
2. 打开仓库 `Settings > Pages`。
3. 将 Source 设置为 `GitHub Actions`。
4. 推送 `main` 分支，工作流会自动部署。

仓库已包含：

```text
.github/workflows/pages.yml
```

### Cloudflare Pages

1. 新建 Pages 项目并连接 GitHub 仓库。
2. Framework preset 选择 `None`。
3. Build command 留空。
4. Build output directory 填写 `/`。
5. 部署后在 `Custom domains` 中绑定域名。

### Vercel / Netlify

本项目是纯静态文件。将 Framework Preset 设为 `Other`，Build Command 留空，Output Directory 使用仓库根目录。

## 域名

代码无法自动购买或永久拥有域名。域名需要向注册商购买、实名验证并按时续费。

绑定前先修改域名元数据：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\configure-domain.ps1 -Domain xuxingbai.cn
```

GitHub Pages 同时生成 `CNAME`：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\configure-domain.ps1 -Domain xuxingbai.cn -EnableGitHubPagesCname
```

完整步骤见 [`DOMAIN.md`](./DOMAIN.md)。

## 目录结构

```text
personal-3d-life-site/
├─ index.html
├─ publish.html
├─ sw.js
├─ 404.html
├─ assets/
│  ├─ css/styles.css
│  ├─ images/
│  └─ js/
├─ config/supabase.json
├─ content/
│  ├─ site.json
│  ├─ life.json
│  ├─ works.json
│  └─ messages.json
├─ media/
├─ supabase/schema.sql
├─ scripts/
├─ vendor/
└─ .github/workflows/pages.yml
```

## 上线前检查

- 替换“你的名字”、简介、邮箱和示例作品
- 在手机和桌面浏览器测试
- 启用 Supabase 并设置登录重定向地址
- 重新执行最新版 `supabase/schema.sql`，启用多图 `image_urls` 字段
- 添加隐私说明和社区规则
- 检查许可证、字体和图片版权
- 使用正式域名运行 `configure-domain.ps1`
- 检查域名续费、邮箱和注册商账号安全
