param([switch]$StartOnly)
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$local = Join-Path $root '.local'
$mysql = Get-ChildItem -LiteralPath $local -Directory -Filter 'mysql-*-winx64' | Select-Object -First 1
if (-not $mysql) { throw 'Extract the MySQL Windows ZIP into .local first.' }
$server = Join-Path $mysql.FullName 'bin/mysqld.exe'
$client = Join-Path $mysql.FullName 'bin/mysql.exe'
$data = Join-Path $local 'mysql-data'
$log = Join-Path $local 'mysql-error.log'
$envFile = Join-Path $root '.env'
$port = 3307

if (-not (Test-Path -LiteralPath $data)) {
    $init = Start-Process -FilePath $server -ArgumentList @('--no-defaults','--initialize-insecure',('--basedir="' + $mysql.FullName + '"'),('--datadir="' + $data + '"')) -WindowStyle Hidden -Wait -PassThru
    if ($init.ExitCode -ne 0) { throw 'MySQL initialization failed. Check the error log in .local/mysql-data.' }
}
if (-not (Test-NetConnection 127.0.0.1 -Port $port -InformationLevel Quiet -WarningAction SilentlyContinue)) {
    Start-Process -FilePath $server -ArgumentList @('--no-defaults',('--basedir="' + $mysql.FullName + '"'),('--datadir="' + $data + '"'),"--port=$port",'--bind-address=127.0.0.1','--mysqlx=OFF',('--log-error="' + $log + '"')) -WindowStyle Hidden
}
if ($StartOnly -or (Test-Path -LiteralPath $envFile)) { return }

function New-LocalSecret {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    return ([BitConverter]::ToString($bytes)).Replace('-','').ToLowerInvariant()
}

$rootPassword = New-LocalSecret
$appPassword = New-LocalSecret
$adminPassword = New-LocalSecret
$jwtSecret = New-LocalSecret
$ready = $false
for ($i = 0; $i -lt 30; $i++) {
    $socket = [Net.Sockets.TcpClient]::new()
    try { $socket.Connect('127.0.0.1',$port); $ready = $true; break } catch { Start-Sleep -Seconds 1 } finally { $socket.Dispose() }
}
if (-not $ready) { throw "MySQL did not start. Check $log." }

$sql = @"
CREATE DATABASE property_listing CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'property_app'@'localhost' IDENTIFIED BY '$appPassword';
GRANT ALL PRIVILEGES ON property_listing.* TO 'property_app'@'localhost';
ALTER USER 'root'@'localhost' IDENTIFIED BY '$rootPassword';
"@
$sql | & $client --protocol=TCP --host=127.0.0.1 --port=$port --user=root
if ($LASTEXITCODE -ne 0) { throw 'Local MySQL provisioning failed.' }
[IO.File]::WriteAllText((Join-Path $local 'mysql-root-password.txt'),$rootPassword)
@"
DB_HOST=127.0.0.1
DB_PORT=$port
DB_NAME=property_listing
DB_USER=property_app
DB_PASSWORD=$appPassword
JWT_SECRET=$jwtSecret
ADMIN_EMAIL=admin@example.test
ADMIN_PASSWORD=$adminPassword
PORT=3000
"@ | Set-Content -LiteralPath $envFile -Encoding ASCII
Write-Output 'Local MySQL database and ignored .env configured.'

