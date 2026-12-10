# 启用真实上传与交流区

当前网站默认使用浏览器本地演示模式。发布的生活记录、图片和留言只保存在当前浏览器，不会出现在其他设备上。

要让所有访客看到同一份内容，请配置 Supabase。

## 1. 创建项目

1. 在 Supabase 创建一个项目。
2. 打开 `Authentication > Providers > Email`，启用邮箱登录。
3. 在 `Authentication > URL Configuration` 中填写正式网站地址和本地预览地址。
4. 打开 SQL Editor，完整执行 [`supabase/schema.sql`](./supabase/schema.sql)。

如果你之前执行过旧版脚本，也要重新执行一次。新脚本会为生活记录增加：

```text
image_urls text[]
```

这样一条生活记录可以保存最多 6 张照片。

SQL 会创建：

- `life_posts`：生活记录
- `community_messages`：交流区留言
- `life-media`：公开图片存储桶
- RLS 行级权限策略
- 交流区实时更新

## 2. 填写公开配置

在 Supabase 项目的 `Project Settings > API` 中找到：

- Project URL
- `anon` public key

填写 [`config/supabase.json`](./config/supabase.json)：

```json
{
  "url": "https://YOUR_PROJECT.supabase.co",
  "anonKey": "YOUR_PUBLIC_ANON_KEY",
  "tables": {
    "posts": "life_posts",
    "messages": "community_messages"
  },
  "storageBucket": "life-media",
  "messageLimit": 50
}
```

`anon` key 是公开前端使用的标识，可以出现在网站中。**不要把 `service_role` key 写入前端或提交到 Git。**

## 3. 设置登录跳转地址

本地预览时可添加：

```text
http://127.0.0.1:4173/*
```

正式域名配置后添加：

```text
https://xuxingbai.cn/*
```

手机快捷发布页也需要包含在允许地址中：

```text
https://xuxingbai.cn/publish.html
```

如果使用 GitHub Pages 仓库地址，也要把对应地址加入允许列表。

## 4. 测试

1. 打开网站，确认状态显示“云端已连接”。
2. 在“账号设置”中输入邮箱。
3. 打开邮件中的登录链接。
4. 发布一条带图片的生活记录。
5. 在快捷发布页同时选择多张照片，确认会生成多图记录。
6. 在交流区留言，并用无痕窗口验证另一浏览器也能看到。

## 安全边界

- 只有登录用户可以写入、更新或删除自己的内容。
- 所有访客可以读取公开记录和公开留言。
- 图片上传限制为 5 MB，并限定常见图片格式。
- 建议在 Supabase 中设置邮件发送频率限制，防止滥用。
- 正式社区上线前应补充举报、删除、封禁和隐私政策。
