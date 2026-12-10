param(
  [Parameter(Mandatory = $true)]
  [string]$Domain,
  [switch]$EnableGitHubPagesCname
)

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$normalized = $Domain.Trim().ToLowerInvariant()
$normalized = $normalized -replace "^https?://", ""
$normalized = $normalized.TrimEnd("/")

if ($normalized -notmatch "^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$") {
  throw "域名格式不正确。示例：example.com 或 www.example.com"
}

$siteUrl = "https://$normalized"
$utf8 = [System.Text.UTF8Encoding]::new($false)

function Write-Utf8File {
  param(
    [string]$Path,
    [string]$Content
  )
  [System.IO.File]::WriteAllText($Path, $Content, $utf8)
}

$sitePath = Join-Path $root "content\site.json"
$site = Get-Content -LiteralPath $sitePath -Raw -Encoding UTF8 | ConvertFrom-Json
$site.domain = $siteUrl
$siteJson = $site | ConvertTo-Json -Depth 10
Write-Utf8File -Path $sitePath -Content $siteJson

$indexPath = Join-Path $root "index.html"
$index = Get-Content -LiteralPath $indexPath -Raw -Encoding UTF8
$index = [regex]::Replace(
  $index,
  'rel="canonical" href="https://[^"]+"',
  "rel=`"canonical`" href=`"$siteUrl/`""
)
$index = [regex]::Replace(
  $index,
  'property="og:url" content="https://[^"]+"',
  "property=`"og:url`" content=`"$siteUrl/`""
)
$index = [regex]::Replace(
  $index,
  'property="og:image" content="[^"]+"',
  "property=`"og:image`" content=`"$siteUrl/assets/images/og-cover.png`""
)
Write-Utf8File -Path $indexPath -Content $index

$robots = @"
User-agent: *
Allow: /

Sitemap: $siteUrl/sitemap.xml
"@
Write-Utf8File -Path (Join-Path $root "robots.txt") -Content ($robots + [Environment]::NewLine)

$lastmod = Get-Date -Format "yyyy-MM-dd"
$sitemap = @"
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>$siteUrl/</loc>
    <lastmod>$lastmod</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
"@
Write-Utf8File -Path (Join-Path $root "sitemap.xml") -Content ($sitemap + [Environment]::NewLine)

if ($EnableGitHubPagesCname) {
  Write-Utf8File -Path (Join-Path $root "CNAME") -Content ($normalized + [Environment]::NewLine)
}

Write-Host "Domain configured: $siteUrl"
Write-Host "Updated: content/site.json, index.html, robots.txt, sitemap.xml"
if ($EnableGitHubPagesCname) {
  Write-Host "Created: CNAME"
}
