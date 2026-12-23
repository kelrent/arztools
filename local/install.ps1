$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
Set-Location $PSScriptRoot
if ((Test-Path run/active) -and (Get-Process -Id ([int](Get-Content run/active)) -ErrorAction SilentlyContinue)) { throw 'Stop Zeno Tools before installation' }
if (![Environment]::Is64BitOperatingSystem) { throw 'Windows x64 required' }
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$rt = Join-Path $PWD 'runtime'
New-Item -ItemType Directory -Force $rt | Out-Null
function Install-ZenoZip($Name, $Url, $Hash, $Program) {
    $target = Join-Path $rt $Name
    if (Test-Path (Join-Path $target $Program)) { return }
    Write-Host "Installing $Name..."
    $zip = Join-Path $rt "$Name.zip"
    if (!(Test-Path $zip)) {
        Invoke-WebRequest -UseBasicParsing -Uri $Url -OutFile "$zip.partial"
        Move-Item "$zip.partial" $zip
    }
    if ($Hash -and (Get-FileHash $zip -Algorithm SHA256).Hash -ne $Hash) {
        throw "SHA256 mismatch: $zip"
    }
    $stage = Join-Path $rt ([guid]::NewGuid().ToString())
    Expand-Archive -LiteralPath $zip -DestinationPath $stage
    $exe = Get-ChildItem -LiteralPath $stage -Recurse -File -Filter (Split-Path $Program -Leaf) | Select-Object -First 1
    if (!$exe) { throw "Missing $Program" }
    $dir = $exe.Directory.FullName
    if ($Name -eq 'mysql') {
        $dir = Split-Path $dir
        foreach ($tool in 'mysqld','mysql','mysqladmin','mysqldump') {
            $sig = Get-AuthenticodeSignature "$dir\bin\$tool.exe"
            if ($sig.Status -ne 'Valid' -or $sig.SignerCertificate.Subject -notmatch 'Oracle') {
                throw "Oracle signature verification failed: $tool"
            }
        }
    }
    Move-Item -LiteralPath $dir -Destination $target
}
Install-ZenoZip node 'https://nodejs.org/dist/v22.24.0/node-v22.24.0-win-x64.zip' '4263b6f719b291ceec663d4416100e745429f3981e76eb97d362409e635e3366' 'node.exe'
Install-ZenoZip php 'https://downloads.php.net/~windows/releases/archives/php-8.3.38-Win32-vs16-x64.zip' '302f54e27d56df546f88ed684263d0197a5c2aa091fa09499125058a06d047a7' 'php.exe'
Install-ZenoZip mysql 'https://cdn.mysql.com/archives/mysql-8.0/mysql-8.0.44-winx64.zip' '' 'bin\mysqld.exe'
Install-ZenoZip redis 'https://github.com/redis-windows/redis-windows/releases/download/8.12.2/Redis-8.12.2-Windows-x64-msys2.zip' '885bbe7c561448d65b7330a74b173a215a9003ef6299eaf765d6e0f9f775c16a' 'redis-server.exe'
$env:Path = "$rt\node;$rt\php;$env:Path"
$env:NEXT_TELEMETRY_DISABLED = '1'
@"
extension_dir="$rt\php\ext"
curl.cainfo="$rt\php\cacert.pem"
openssl.cafile="$rt\php\cacert.pem"
extension=curl
extension=mbstring
extension=openssl
extension=pdo_mysql
extension=zip
extension=fileinfo
extension=gd
date.timezone=Europe/Moscow
display_errors=Off
log_errors=On
"@ | Set-Content "$rt\php\php.ini" -Encoding Default
function Invoke-ZenoCommand {
    param([string]$Tool, [string[]]$Arguments)
    & $Tool @Arguments
    if ($LASTEXITCODE -ne 0) { throw "Failed: $Tool $Arguments" }
}
Invoke-ZenoCommand -Tool 'node.exe' -Arguments @('-e', "require('fs').writeFileSync('runtime/php/cacert.pem',require('tls').rootCertificates.join('\n'))")
Invoke-ZenoCommand -Tool 'node.exe' -Arguments @('launch.mjs', 'config')
Invoke-ZenoCommand -Tool 'php.exe' -Arguments @('-r', "exit(extension_loaded('pdo_mysql') && extension_loaded('curl') && extension_loaded('mbstring') ? 0 : 1);")
foreach ($required in '../arztools.tech/package-lock.json','../bots/vk-bot/yarn.lock','../database_schema/arizona_admins.sql','../admin.arztools.tech/index.php') {
    if (!(Test-Path -LiteralPath $required)) { throw "Missing $required. Apply the update to a complete project checkout." }
}
Push-Location ../arztools.tech
try {
    Invoke-ZenoCommand -Tool 'npm.cmd' -Arguments @('ci', '--no-audit', '--no-fund')
    Invoke-ZenoCommand -Tool 'npm.cmd' -Arguments @('run', 'build')
} finally { Pop-Location }
Push-Location ../bots/vk-bot
try {
    Invoke-ZenoCommand -Tool 'npx.cmd' -Arguments @('--yes', 'yarn@1.22.22', 'install', '--frozen-lockfile', '--ignore-scripts', '--network-timeout', '600000', '--network-concurrency', '2')
    Invoke-ZenoCommand -Tool 'node.exe' -Arguments @('generate.cjs')
} finally { Pop-Location }
Write-Host 'Configure local/config.env, then run start.bat'
