# ============================================================================
# Azriel Paradise - envoie les 4 reglages Supabase a Netlify.
# Lancement (terminal VS Code, dossier "azriel paradise") :
#   powershell -ExecutionPolicy Bypass -File .\configurer-netlify.ps1
# Les valeurs tapees ne s'affichent pas et ne sont enregistrees dans aucun fichier.
# ============================================================================
$ErrorActionPreference = 'Continue'
Set-Location $PSScriptRoot

$SupabaseUrl = 'https://pkzusbowbfdgxmxbnqff.supabase.co'
$AnonKey     = 'sb_publishable_w_BD730AekpVxG7omqCqPg_TAs6xrny'
$DbHost      = 'aws-0-eu-west-1.pooler.supabase.com'
$DbUser      = 'postgres.pkzusbowbfdgxmxbnqff'

function Read-Secret([string]$prompt) {
  $s = Read-Host -Prompt $prompt -AsSecureString
  $b = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($s)
  try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($b).Trim() } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($b) }
}

Write-Host ''
Write-Host '=== Configuration d''Azriel Paradise sur Netlify ===' -ForegroundColor Cyan
Write-Host 'Ce que vous tapez ou collez reste invisible : c''est normal. Validez avec Entree.'
Write-Host ''

# 1. Mot de passe de la base
do {
  $pw = Read-Secret '1) Tapez le mot de passe de la base Supabase (lettres et chiffres)'
  $ok = $pw -match '^[A-Za-z0-9]{6,64}$'
  if (-not $ok) { Write-Host '   Il faut uniquement des lettres (sans accent) et des chiffres, 6 caracteres minimum. Recommencez.' -ForegroundColor Yellow }
} until ($ok)

# 2. Cle secrete
do {
  $secret = Read-Secret '2) Collez la cle secrete Supabase (commence par sb_secret_) puis Entree'
  $ok = ($secret -match '^sb_secret_[A-Za-z0-9_\-]{10,}$') -or ($secret -match '^eyJ[\w\-]+\.[\w\-]+\.[\w\-]+$')
  if (-not $ok) { Write-Host '   Ce n''est pas une cle secrete Supabase (elle commence par sb_secret_). Recommencez.' -ForegroundColor Yellow }
} until ($ok)

$DatabaseUrl = "postgresql://${DbUser}:${pw}@${DbHost}:6543/postgres"

Write-Host ''
Write-Host 'Envoi a Netlify...'
$vars = [ordered]@{ SUPABASE_URL = $SupabaseUrl; SUPABASE_ANON_KEY = $AnonKey; DATABASE_URL = $DatabaseUrl; SUPABASE_SERVICE_ROLE_KEY = $secret }
foreach ($k in $vars.Keys) {
  $cliArgs = @('-y', 'netlify-cli@27.13.0', 'env:set', $k, $vars[$k])
  & npx @cliArgs *> $null
  if ($LASTEXITCODE -eq 0) { Write-Host "   OK  $k" -ForegroundColor Green } else { Write-Host "   ECHEC  $k (verifiez que ce dossier est relie au site azriel-paradise)" -ForegroundColor Red }
}
$pw = $null; $secret = $null; $DatabaseUrl = $null
Write-Host ''
Write-Host 'Termine. Revenez dans Claude et dites : "configure".' -ForegroundColor Cyan
