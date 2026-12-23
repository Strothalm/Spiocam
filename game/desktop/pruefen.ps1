# Startet jede EXE, wartet, fotografiert den Bildschirm und fragt das Spiel ueber die Fernsteuerung, ob es laeuft.
$ErrorActionPreference = 'Continue'; New-Item -ItemType Directory -Force bilder | Out-Null; $schlecht = 0
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Bild($n) { $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object System.Drawing.Bitmap $b.Width, $b.Height; $g = [System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$PWD/bilder/$n.png"); $g.Dispose(); $i.Dispose() }
$L = @(@('klein', 'aus/klein/Demiurge.exe', 9333), @('klein-entwickler', 'aus/klein/Demiurge-Entwickler.exe', 9334), @('gross', 'aus/gross/Demiurge.exe', 9335))
foreach ($e in $L) {
  foreach ($lauf in 1, 2) {
    $env:DEMIURGE_ARGUMENTE = "--remote-debugging-port=$($e[2]) --remote-allow-origins=*"; $arg = if ($e[0] -eq 'gross') { @("--remote-debugging-port=$($e[2])", '--remote-allow-origins=*') } else { @('-') }
    $t = Get-Date; $p = Start-Process (Resolve-Path $e[1]) -ArgumentList $arg -PassThru; Start-Sleep -Milliseconds 700; Bild "$($e[0])-$lauf-start"
    node game/desktop/pruefen.js $e[2] $lauf "bilder/$($e[0])-$lauf-spiel.png"; if ($LASTEXITCODE) { $schlecht++ }
    Bild "$($e[0])-$lauf-schirm"; Write-Host "$($e[0]) Lauf $lauf nach $([int]((Get-Date) - $t).TotalSeconds) s"
    Get-Process | Where-Object { $_.ProcessName -like 'Demiurge*' -and $_.MainWindowHandle -ne 0 } | ForEach-Object { Write-Host "Fenster: $($_.MainWindowTitle)"; [void]$_.CloseMainWindow() }
    Start-Sleep 4; $rest = Get-Process | Where-Object { $_.ProcessName -like 'Demiurge*' }; if ($rest) { Write-Host 'Beendet sich nicht'; $schlecht++; $rest | Stop-Process -Force; Start-Sleep 2 }
  }
}
Get-ChildItem -Recurse -File "$env:LOCALAPPDATA/Demiurge" -Depth 1 -ErrorAction SilentlyContinue | ForEach-Object { Write-Host $_.FullName }
if ($schlecht) { Write-Error "$schlecht Pruefungen fehlgeschlagen"; exit 1 }
