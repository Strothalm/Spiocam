# Startet jede EXE, wartet, fotografiert den Bildschirm und fragt das Spiel ueber die Fernsteuerung, ob es laeuft.
param([string]$nur = '')
$ErrorActionPreference = 'Continue'; New-Item -ItemType Directory -Force bilder | Out-Null; $schlecht = 0
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Bild($n) { $b = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object System.Drawing.Bitmap $b.Width, $b.Height; $g = [System.Drawing.Graphics]::FromImage($i); $g.CopyFromScreen(0, 0, 0, 0, $i.Size); $i.Save("$PWD/bilder/$n.png"); $g.Dispose(); $i.Dispose() }
$L = @(@('klein', 'aus/klein/Demiurge.exe', 9333), @('klein-entwickler', 'aus/klein/Demiurge-Entwickler.exe', 9334), @('gross', 'aus/gross/Demiurge.exe', 9335))
# Verkleinertes Bild als Text ins Protokoll, damit man es auch ohne Download ansehen kann
function Klein($f) { if (!(Test-Path $f)) { return }; $a = [System.Drawing.Image]::FromFile((Resolve-Path $f)); $b = New-Object System.Drawing.Bitmap $a, 640, ([int](640 * $a.Height / $a.Width)); $m = New-Object System.IO.MemoryStream; $b.Save($m, [System.Drawing.Imaging.ImageFormat]::Jpeg); Write-Host "BILD $(Split-Path $f -Leaf) $([Convert]::ToBase64String($m.ToArray()))"; $a.Dispose(); $b.Dispose() }
foreach ($e in $L | Where-Object { $_[0] -like "$nur*" }) {
  foreach ($lauf in 1, 2) {
    $env:DEMIURGE_PROTOKOLL = "$PWD/bilder/$($e[0])-$lauf.txt"; $env:DEMIURGE_PRUEFEN = "$PWD/game/desktop/pruefen-klein.js"; $env:DEMIURGE_ARGUMENTE = "--remote-debugging-port=$($e[2]) --remote-allow-origins=*"; $arg = if ($e[0] -eq 'gross') { @("--remote-debugging-port=$($e[2])", '--remote-allow-origins=*') } else { @('-') }
    $t = Get-Date; $p = Start-Process (Resolve-Path $e[1]) -ArgumentList $arg -PassThru; Start-Sleep -Milliseconds 700; Bild "$($e[0])-$lauf-start"
    if ($e[0] -eq 'gross') { node game/desktop/pruefen.js $e[2] $lauf "bilder/$($e[0])-$lauf-spiel.png"; if ($LASTEXITCODE) { $schlecht++ } }
    else { foreach ($i in 1..80) { Start-Sleep 1; if ((Test-Path $env:DEMIURGE_PROTOKOLL) -and (Select-String 'fertig|FEHLER' $env:DEMIURGE_PROTOKOLL -Quiet)) { break } } }
    Bild "$($e[0])-$lauf-schirm"; Write-Host "$($e[0]) Lauf $lauf nach $([int]((Get-Date) - $t).TotalSeconds) s"
    Get-Process | Where-Object { $_.ProcessName -like 'Demiurge*' -and $_.MainWindowHandle -ne 0 } | ForEach-Object { Write-Host "Fenster: $($_.MainWindowTitle)"; [void]$_.CloseMainWindow() }
    Start-Sleep 4; $rest = Get-Process | Where-Object { $_.ProcessName -like 'Demiurge*' }; if ($rest) { Write-Host 'Beendet sich nicht'; $schlecht++; $rest | Stop-Process -Force; Start-Sleep 2 }
    if (Test-Path $env:DEMIURGE_PROTOKOLL) { Get-Content $env:DEMIURGE_PROTOKOLL | ForEach-Object { Write-Host "  $_" }; if (-not (Select-String 'fertig' $env:DEMIURGE_PROTOKOLL -Quiet) -or (Select-String 'FEHLER' $env:DEMIURGE_PROTOKOLL -Quiet) -or ($lauf -eq 2 -and -not (Select-String 'Laden 4\d\d\d' $env:DEMIURGE_PROTOKOLL -Quiet))) { Write-Host 'NICHT BESTANDEN'; $schlecht++ } }
    Klein "bilder/$($e[0])-$lauf-start.png"; Klein "bilder/$($e[0])-$lauf-schirm.png"
  }
}
Get-ChildItem -Recurse -File "$env:LOCALAPPDATA/Demiurge" -Depth 1 -ErrorAction SilentlyContinue | ForEach-Object { Write-Host $_.FullName }
if ($schlecht) { Write-Error "$schlecht Pruefungen fehlgeschlagen"; exit 1 }
