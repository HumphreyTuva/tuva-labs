param(
  [Parameter(Mandatory = $true)][ValidateRange(1, 1000000)][int]$AmountKes,
  [Parameter(Mandatory = $true)][ValidateLength(1, 160)][string]$Description,
  [string]$ClientName = '',
  [string]$ClientEmail = ''
)

if (-not $env:PAYMENT_LINK_SECRET) {
  $env:PAYMENT_LINK_SECRET = Read-Host 'Paste the PAYMENT_LINK_SECRET from your deployment environment'
}
if (-not $env:PAYMENT_LINK_SECRET) { throw 'PAYMENT_LINK_SECRET is required.' }

$payload = @{
  amount_kes = $AmountKes
  description = $Description
  client_name = $ClientName
  client_email = $ClientEmail
} | ConvertTo-Json

$result = Invoke-RestMethod -Method Post -Uri 'https://tuvalabs.co.ke/api/payments/create' `
  -Headers @{ Authorization = "Bearer $env:PAYMENT_LINK_SECRET" } `
  -ContentType 'application/json' -Body $payload

Set-Clipboard $result.url
Write-Host "Payment link created and copied to clipboard:`n$($result.url)" -ForegroundColor Green
