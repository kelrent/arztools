$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$output = Join-Path $PSScriptRoot 'database_schema'
New-Item -ItemType Directory -Force -Path $output | Out-Null

$encoding = [Text.Encoding]::GetEncoding(28591)

$databases = @(
    'arizona_admins',
    'arizona_auth',
    'arizona_bot',
    'arizona_leaders',
    'arizona_tools'
)

foreach ($db in $databases) {
    $source = Join-Path $PSScriptRoot "$db.sql"
    $target = Join-Path $output "$db.sql"
    $temp = "$target.tmp"

    Write-Host "`nProcessing $db..." -ForegroundColor Cyan

    if (!(Test-Path $source)) {
        throw "Missing file: $source"
    }

    $reader = [IO.StreamReader]::new(
        $source, $encoding, $false, 1048576
    )
    $writer = [IO.StreamWriter]::new(
        $temp, $false, $encoding, 1048576
    )

    $skipData = $false
    $tables = 0
    $sections = 0

    try {
        while (($line = $reader.ReadLine()) -ne $null) {
            if ($line -match '^-- Dumping data for table ') {
                $skipData = $true
                $sections++
                continue
            }

            if ($skipData) {
                if ($line -match '^UNLOCK TABLES;\s*$') {
                    $skipData = $false
                    continue
                }

                if ($line -match '^-- (Table structure|Final view structure|Dumping routines|Dump completed|Dumping triggers)') {
                    throw "Unexpected dump format in $db"
                }

                continue
            }

            if ($line -match '^\s*(INSERT|REPLACE|LOAD DATA)\b') {
                throw "Unexpected data statement in $db"
            }

            if ($line -match '^CREATE TABLE ') {
                $tables++
            }

            $writer.WriteLine($line)
        }

        if ($skipData -or $tables -eq 0) {
            throw "Incomplete or unsupported dump: $db"
        }
    }
    finally {
        $reader.Dispose()
        $writer.Dispose()
    }

    Move-Item -Force $temp $target

    $size = [math]::Round((Get-Item $target).Length / 1KB, 2)

    Write-Host "[OK] Tables: $tables" -ForegroundColor Green
    Write-Host "[OK] Data sections removed: $sections"
    Write-Host "[OK] Size: $size KB"
}

Write-Host "`nDONE!" -ForegroundColor Green