param([string]$ReleasePage)
$ErrorActionPreference = 'Stop'
if ($ReleasePage) { $ReleasePage = (Resolve-Path -LiteralPath $ReleasePage).Path }
Push-Location -LiteralPath $PSScriptRoot
try {
    if ($ReleasePage) { node pack.cjs $ReleasePage } else { node pack.cjs }
    if ($LASTEXITCODE) { throw 'HTML build failed' }
    $version = '1.0.3351.48'
    $archive = "..\dist\webview2-$version.zip"
    $sdk = "..\dist\webview2-$version"
    if (-not (Test-Path -LiteralPath $archive)) {
        $url = "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg"
        Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $archive
    }
    $expected = 'AD98E9D951361E62B6EDC137273EC1787242C5C28539C1A101F98A1E07D060F9'
    if ((Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash -ne $expected) { throw 'WebView2 SDK checksum mismatch' }
    Expand-Archive -LiteralPath $archive -DestinationPath $sdk -Force
    $refs = @('/r:System.Windows.Forms.dll','/r:System.Drawing.dll','/r:System.Core.dll','/r:System.dll')
    foreach ($name in 'Microsoft.Web.WebView2.WinForms','Microsoft.Web.WebView2.Core') {
        $dll = "$sdk\lib\net462\$name.dll"
        $refs += @("/r:$dll","/resource:$dll,$name")
    }
    $refs += @("/resource:$sdk\runtimes\win-x64\native\WebView2Loader.dll,loader",
        "/resource:$sdk\NOTICE.txt,Microsoft.WebView2.NOTICE",
        "/resource:$sdk\LICENSE.txt,Microsoft.WebView2.LICENSE",
        '/resource:..\dist\Tide-T15-5.5.0.html,app')
    $csc = "$env:windir\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
    & $csc /nologo /target:winexe /platform:x64 /optimize+ /codepage:65001 /win32manifest:app.manifest /win32icon:app.ico /out:..\dist\Tide-T15-5.5.0-win-x64.exe @refs Desktop.cs
    if ($LASTEXITCODE) { throw 'Windows build failed' }
} finally {
    Pop-Location
}
