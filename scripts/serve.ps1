param(
  [ValidateRange(1024, 65535)]
  [int]$Port = 4173,
  [switch]$OpenBrowser
)

$ErrorActionPreference = "Stop"
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$listener = [System.Net.Sockets.TcpListener]::new(
  [System.Net.IPAddress]::Loopback,
  $Port
)
$listener.Start()

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "text/javascript; charset=utf-8"
  ".mjs"  = "text/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".svg"  = "image/svg+xml"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".webp" = "image/webp"
  ".gif"  = "image/gif"
  ".ico"  = "image/x-icon"
  ".txt"  = "text/plain; charset=utf-8"
  ".xml"  = "application/xml; charset=utf-8"
  ".webmanifest" = "application/manifest+json; charset=utf-8"
}

$url = "http://127.0.0.1:$Port/"
$utf8 = [System.Text.UTF8Encoding]::new($false)
Write-Host "Personal 3D site: $url"
Write-Host "Press Ctrl+C to stop the preview server."

if ($OpenBrowser) {
  Start-Process $url
}

function Send-Response {
  param(
    [System.IO.Stream]$Stream,
    [int]$StatusCode,
    [string]$Reason,
    [string]$ContentType,
    [byte[]]$Body,
    [bool]$IncludeBody = $true
  )

  $header = @(
    "HTTP/1.1 $StatusCode $Reason"
    "Content-Type: $ContentType"
    "Content-Length: $($Body.Length)"
    "Cache-Control: no-cache"
    "X-Content-Type-Options: nosniff"
    "Connection: close"
    ""
    ""
  ) -join "`r`n"
  $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($header)
  $Stream.Write($headerBytes, 0, $headerBytes.Length)
  if ($IncludeBody -and $Body.Length -gt 0) {
    $Stream.Write($Body, 0, $Body.Length)
  }
  $Stream.Flush()
}

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $client.ReceiveTimeout = 5000
      $stream = $client.GetStream()
      $reader = [System.IO.StreamReader]::new(
        $stream,
        [System.Text.Encoding]::ASCII,
        $false,
        1024,
        $true
      )

      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) {
        continue
      }

      while ($true) {
        $line = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($line)) {
          break
        }
      }

      $parts = $requestLine.Split(" ")
      $method = $parts[0].ToUpperInvariant()
      $rawTarget = $parts[1]
      $rawPath = $rawTarget.Split("?")[0]
      $relativePath = [System.Uri]::UnescapeDataString($rawPath.TrimStart("/"))
      if ([string]::IsNullOrWhiteSpace($relativePath)) {
        $relativePath = "index.html"
      }

      $candidate = [System.IO.Path]::GetFullPath((Join-Path $root $relativePath))
      $withinRoot =
        $candidate.Equals($root, [System.StringComparison]::OrdinalIgnoreCase) -or
        $candidate.StartsWith(
          $root + [System.IO.Path]::DirectorySeparatorChar,
          [System.StringComparison]::OrdinalIgnoreCase
        )

      if (-not $withinRoot) {
        $body = $utf8.GetBytes("Forbidden")
        Send-Response $stream 403 "Forbidden" "text/plain; charset=utf-8" $body ($method -ne "HEAD")
        continue
      }

      if (Test-Path -LiteralPath $candidate -PathType Container) {
        $candidate = Join-Path $candidate "index.html"
      }

      $statusCode = 200
      $reason = "OK"
      if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
        $candidate = Join-Path $root "404.html"
        $statusCode = 404
        $reason = "Not Found"
      }

      if (-not (Test-Path -LiteralPath $candidate -PathType Leaf)) {
        $body = $utf8.GetBytes("Not found")
        Send-Response $stream $statusCode $reason "text/plain; charset=utf-8" $body ($method -ne "HEAD")
        continue
      }

      $body = [System.IO.File]::ReadAllBytes($candidate)
      $extension = [System.IO.Path]::GetExtension($candidate).ToLowerInvariant()
      $contentType = $mimeTypes[$extension]
      if (-not $contentType) {
        $contentType = "application/octet-stream"
      }
      Send-Response $stream $statusCode $reason $contentType $body ($method -ne "HEAD")
    } catch {
      if ($stream) {
        try {
          $body = $utf8.GetBytes("Internal server error")
          Send-Response $stream 500 "Internal Server Error" "text/plain; charset=utf-8" $body $true
        } catch {
          # The client may have disconnected before the response was completed.
        }
      }
    } finally {
      if ($reader) {
        $reader.Dispose()
      }
      if ($stream) {
        $stream.Dispose()
      }
      $client.Dispose()
    }
  }
} finally {
  $listener.Stop()
}
