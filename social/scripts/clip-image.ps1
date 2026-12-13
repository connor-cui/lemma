# Saves the image currently on the Windows clipboard as a PNG.
# Used to pull ChatGPT art out of the browser pane: click "Copy image" in ChatGPT, then run
#   powershell -NoProfile -STA -File social/scripts/clip-image.ps1 <out.png>
param([Parameter(Mandatory = $true)][string]$Out)
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$img = [System.Windows.Forms.Clipboard]::GetImage()
if ($null -eq $img) { Write-Error "No image on the clipboard"; exit 1 }
$dir = Split-Path -Parent $Out
if ($dir -and -not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir | Out-Null }
$img.Save($Out, [System.Drawing.Imaging.ImageFormat]::Png)
"saved $Out $($img.Width)x$($img.Height)"
