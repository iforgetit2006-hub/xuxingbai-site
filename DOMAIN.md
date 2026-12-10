# 域名与长期使用

当前计划使用的正式域名：

```text
xuxingbai.com.cn
```

该域名仍在注册中，尚未完成 DNS 解析、HTTPS 和正式部署。

计划使用 GitHub Pages 时，可在域名解析服务商添加：

| 类型 | 主机记录 | 记录值 |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `iforgetit2006-hub.github.io` |

GitHub Pages 项目的 `CNAME` 文件中已经写入：

```text
xuxingbai.com.cn
```

## 先说明“永久域名”

域名不是一次性买断的数字资产。即使一次注册多年，到期后若未续费仍可能被释放。所谓长期使用，需要：

- 选择稳定注册商
- 完成实名认证或注册商要求的验证
- 开启自动续费
- 保持注册邮箱可访问
- 为注册商账号启用双重验证
- 开启域名转移锁

## 推荐域名形式

```text
yourname.com
yourname.studio
yourname.design
yourname.me
```

个人长期网站优先选 `.com`。接近姓名、好读、好拼写比短期流行后缀更重要。

## 注册步骤

1. 在 Cloudflare Registrar、Porkbun、Namecheap、阿里云或腾讯云等注册商查询可用域名。
2. 比较首年价格和续费价格，避免只看首年促销。
3. 使用自己长期可访问的邮箱注册。
4. 完成实名验证、邮箱验证和付款。
5. 开启自动续费、双重验证和转移锁。

## 配置网站

部署成功并拿到平台临时网址后，再配置正式域名。

更新项目中的 canonical、Open Graph、robots 和 sitemap：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\configure-domain.ps1 -Domain xuxingbai.cn
```

如果使用 GitHub Pages，同时生成 `CNAME`：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\configure-domain.ps1 -Domain xuxingbai.cn -EnableGitHubPagesCname
```

## GitHub Pages 域名

1. 先在 `Settings > Pages` 中部署网站。
2. 在 Pages 设置里填写 Custom domain。
3. 按 GitHub 当前显示的要求，在 DNS 服务商配置 apex `A` 记录和 `www` 的 `CNAME`。
4. DNS 生效后启用 `Enforce HTTPS`。

GitHub Pages 官方文档：

<https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site>

## Cloudflare Pages 域名

1. 先把域名添加到 Cloudflare。
2. 修改注册商处的 Nameserver 指向 Cloudflare。
3. 在 Pages 项目中选择 `Custom domains`。
4. 绑定 apex 域名和可选的 `www`。
5. 等待证书签发，并开启 `Always Use HTTPS`。

Cloudflare Pages 官方文档：

<https://developers.cloudflare.com/pages/configuration/custom-domains/>

## 中国大陆访问

如果托管服务器位于中国大陆，通常需要根据服务商要求办理 ICP 备案。GitHub Pages、Cloudflare Pages 和 Vercel 等境外托管一般不走大陆 ICP 备案，但不同地区的访问速度和稳定性可能不同。

## 社交媒体登录回调

绑定域名后，需要回到 Supabase 的 `Authentication > URL Configuration`，把正式域名加入允许列表：

```text
https://xuxingbai.cn/**
https://www.xuxingbai.cn/**
```

否则邮箱登录链接可能无法返回网站。
