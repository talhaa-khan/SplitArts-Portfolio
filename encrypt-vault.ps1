param(
  [Parameter(Mandatory = $true)]
  [string]$Pin,
  [int]$Iterations = 120000
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$masterJsonPath = Join-Path $root 'data\portfolio_vault_master.json'
$outJsPath = Join-Path $root 'vault-data.enc.js'

if (-not (Test-Path -LiteralPath $masterJsonPath)) {
  throw "Master dataset not found: $masterJsonPath"
}

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$jsonText = [System.IO.File]::ReadAllText($masterJsonPath, $utf8NoBom)
# Fix any legacy ../assets/ paths to assets/ for root deployment
$jsonText = $jsonText.Replace('../assets/', 'assets/')

# Gzip-compress UTF-8 JSON before encrypting (shrinks payload from ~1.5MB to ~250KB)
$plainBytes = $utf8NoBom.GetBytes($jsonText)
$ms = New-Object System.IO.MemoryStream
$gz = New-Object System.IO.Compression.GZipStream($ms, [System.IO.Compression.CompressionLevel]::Optimal, $true)
$gz.Write($plainBytes, 0, $plainBytes.Length)
$gz.Dispose()
$compressedBytes = $ms.ToArray()
$ms.Dispose()

# Generate random 16-byte salt & 16-byte IV
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$salt = New-Object byte[] 16
$iv = New-Object byte[] 16
$rng.GetBytes($salt)
$rng.GetBytes($iv)
$rng.Dispose()

# Derive 64 bytes via PBKDF2-HMAC-SHA256: 32 bytes AES-256 key + 32 bytes HMAC-SHA256 key
$pbkdf2 = New-Object System.Security.Cryptography.Rfc2898DeriveBytes(
  $Pin,
  $salt,
  $Iterations,
  [System.Security.Cryptography.HashAlgorithmName]::SHA256
)
$keyMaterial = $pbkdf2.GetBytes(64)
$pbkdf2.Dispose()

$encKey = New-Object byte[] 32
$macKey = New-Object byte[] 32
[Array]::Copy($keyMaterial, 0, $encKey, 0, 32)
[Array]::Copy($keyMaterial, 32, $macKey, 0, 32)

# Encrypt with AES-256-CBC (PKCS7)
$aes = [System.Security.Cryptography.Aes]::Create()
$aes.KeySize = 256
$aes.Mode = [System.Security.Cryptography.CipherMode]::CBC
$aes.Padding = [System.Security.Cryptography.PaddingMode]::PKCS7
$aes.Key = $encKey
$aes.IV = $iv

$encStream = New-Object System.IO.MemoryStream
$cs = New-Object System.Security.Cryptography.CryptoStream($encStream, $aes.CreateEncryptor(), [System.Security.Cryptography.CryptoStreamMode]::Write)
$cs.Write($compressedBytes, 0, $compressedBytes.Length)
$cs.FlushFinalBlock()
$cipherBytes = $encStream.ToArray()
$cs.Dispose()
$encStream.Dispose()
$aes.Dispose()

# Encrypt-then-MAC: HMAC-SHA256 over (salt || iv || ciphertext)
$macInput = New-Object byte[] ($salt.Length + $iv.Length + $cipherBytes.Length)
[Array]::Copy($salt, 0, $macInput, 0, $salt.Length)
[Array]::Copy($iv, 0, $macInput, $salt.Length, $iv.Length)
[Array]::Copy($cipherBytes, 0, $macInput, $salt.Length + $iv.Length, $cipherBytes.Length)

$hmac = New-Object System.Security.Cryptography.HMACSHA256 -ArgumentList (,$macKey)
$macBytes = $hmac.ComputeHash($macInput)
$hmac.Dispose()

$isNumeric = $Pin -match '^\d+$'
$payload = [ordered]@{
  v         = 1
  alg       = 'PBKDF2-SHA256+AES-256-CBC+HMAC-SHA256+GZIP'
  iter      = $Iterations
  pinLength = if ($isNumeric -and $Pin.Length -ge 4 -and $Pin.Length -le 8) { $Pin.Length } else { 0 }
  salt      = [Convert]::ToBase64String($salt)
  iv        = [Convert]::ToBase64String($iv)
  mac       = [Convert]::ToBase64String($macBytes)
  ct        = [Convert]::ToBase64String($cipherBytes)
}

$js = "window.PORTFOLIO_VAULT_ENCRYPTED = " + ($payload | ConvertTo-Json -Compress) + ";"
[System.IO.File]::WriteAllText($outJsPath, $js, $utf8NoBom)

$rawKB = [Math]::Round($plainBytes.Length / 1KB, 1)
$encKB = [Math]::Round(([System.IO.FileInfo]$outJsPath).Length / 1KB, 1)
Write-Host ("Encrypted vault written to vault-data.enc.js | Plain JSON: {0} KB -> Encrypted+Gzip: {1} KB | Iterations: {2}" -f $rawKB, $encKB, $Iterations)
