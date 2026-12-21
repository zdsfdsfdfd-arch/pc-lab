$ErrorActionPreference='Stop'
Push-Location (Split-Path -Parent $PSScriptRoot)
try {
$lib='dist/Runtime'
if(!(Test-Path host/sdk/lib/net462/Microsoft.Web.WebView2.Core.dll)){
 New-Item -Path host/sdk -ItemType Directory -Force | Out-Null
 Invoke-WebRequest -UseBasicParsing -Uri https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.3537.50/microsoft.web.webview2.1.0.3537.50.nupkg -OutFile host/sdk.zip
 Expand-Archive -LiteralPath host/sdk.zip -DestinationPath host/sdk -Force
}
New-Item -ItemType Directory -Path $lib -Force | Out-Null
Copy-Item host/sdk/lib/net462/Microsoft.Web.WebView2.Core.dll,host/sdk/lib/net462/Microsoft.Web.WebView2.WinForms.dll,host/sdk/runtimes/win-x64/native/WebView2Loader.dll,host/sdk/LICENSE.txt,host/sdk/NOTICE.txt -Destination $lib -Force
& "$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319/csc.exe" /nologo /target:winexe /platform:x64 /reference:System.Net.Http.dll /reference:System.Web.Extensions.dll /optimize /utf8output /codepage:65001 /resource:host/read.js,reader /reference:$lib/Microsoft.Web.WebView2.Core.dll /reference:$lib/Microsoft.Web.WebView2.WinForms.dll /out:dist/PC-Lab.exe host\PC.cs
if($LASTEXITCODE -ne 0){throw "Build failed"}
} finally {
 Pop-Location
}
