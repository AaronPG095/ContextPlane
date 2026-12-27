[CmdletBinding()]
param(
    [Parameter(Position = 0)]
    [string[]]$RepoPaths = @(),

    [switch]$AllKnown,
    [switch]$Check,
    [switch]$DryRun,
    [string]$InitPrefix = ""
)

$ErrorActionPreference = "Stop"
$Config = Get-Content -Raw (Join-Path $PSScriptRoot "ticket.config.json") | ConvertFrom-Json
if ($Config.mode -eq "universal" -and $Config.tracker -eq "local") {
    Write-Output "Skipping vendored workflow sync in universal mode with local tracking."
    exit 0
}

throw "Repository sync requires a workflow installation with sync support."
