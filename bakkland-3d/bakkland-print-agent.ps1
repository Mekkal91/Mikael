# Bakkland print-agent
# Henter jobbene du sender med «Send til printer» på nettsiden, slicer dem med Bambu Studio
# og legger den ferdige filen (.gcode.3mf) på SD-kortet i printeren. Start printen fra
# printerskjermen eller fra Bambu Handy (printeren -> SD-kort).
#
# Start:  høyreklikk filen -> «Kjør med PowerShell», eller i et kommandovindu:
#         powershell -ExecutionPolicy Bypass -File "bakkland-print-agent.ps1"
# Første gang spør programmet om printerens IP-adresse og tilgangskode (printerskjermen:
# Innstillinger -> WLAN/Nettverk). Tilgangskoden lagres kryptert for din Windows-bruker.
# Endre printer:  ... -File "bakkland-print-agent.ps1" -NyPrinter
# Bare slice, ikke sende til printeren:  ... -BareSlice   (filen havner i mappen Ferdig)

param([switch]$NyPrinter, [switch]$BareSlice, [switch]$EnGang)

$ErrorActionPreference = 'Stop'
$Api   = '__BK3D_URL__'
$Token = '__BK3D_TOKEN__'
$Pause = 20   # sekunder mellom hver sjekk

$Hjem = Join-Path $env:LOCALAPPDATA 'BakklandPrintAgent'
$Jobber = Join-Path $Hjem 'Jobber'
$Ferdig = Join-Path $Hjem 'Ferdig'
New-Item -ItemType Directory -Force -Path $Hjem, $Jobber, $Ferdig | Out-Null
$Oppsett = Join-Path $Hjem 'printer.json'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

function Logg($t) { $l = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  ' + $t; Write-Host $l; Add-Content -Path (Join-Path $Hjem 'logg.txt') -Value $l -Encoding UTF8 }

# --- Bambu Studio ---
$Studio = @("$env:ProgramFiles\Bambu Studio\bambu-studio.exe", "${env:ProgramFiles(x86)}\Bambu Studio\bambu-studio.exe", "$env:LOCALAPPDATA\Programs\Bambu Studio\bambu-studio.exe") | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $Studio) { Logg 'Fant ikke Bambu Studio. Installer det, eller skriv stien i $Studio øverst i filen.'; Read-Host 'Trykk Enter for å avslutte'; exit 1 }

# --- Printeren (bare på denne PC-en) ---
function Les-Printer {
	if ($NyPrinter -or -not (Test-Path $Oppsett)) {
		Write-Host ''
		Write-Host 'Printeren: finn IP-adressen og tilgangskoden på printerskjermen (Innstillinger -> WLAN).'
		$ip = (Read-Host 'IP-adresse (for eksempel 192.168.1.50)').Trim()
		$kode = Read-Host 'Tilgangskode (Access Code)' -AsSecureString
		@{ ip = $ip; kode = ($kode | ConvertFrom-SecureString) } | ConvertTo-Json | Set-Content -Path $Oppsett -Encoding UTF8
	}
	$o = Get-Content $Oppsett -Raw | ConvertFrom-Json
	$s = $o.kode | ConvertTo-SecureString
	$kode = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
	return @{ ip = $o.ip; kode = $kode }
}
$Printer = $null
if (-not $BareSlice) { $Printer = Les-Printer }

$Hoder = @{ 'X-BK3D-Token' = $Token }
function Status($id, $st, $msg = '') {
	try { Invoke-RestMethod -Method Post -Uri "$Api/jobs/$id" -Headers $Hoder -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes((@{ status = $st; msg = $msg } | ConvertTo-Json))) | Out-Null }
	catch { Logg "Kunne ikke melde status: $($_.Exception.Message)" }
}
function Trygt-Navn($t) {
	$t = $t -replace 'æ', 'ae' -replace 'ø', 'o' -replace 'å', 'a' -replace 'Æ', 'AE' -replace 'Ø', 'O' -replace 'Å', 'A'
	$t = $t -replace '[^A-Za-z0-9_-]+', '-'
	return $t.Trim('-').Substring(0, [Math]::Min(40, $t.Trim('-').Length))
}

function Send-TilPrinter($fil, $navn) {
	# Implisitt FTPS (port 990) på printeren, bruker bblp. curl.exe følger med Windows 10/11.
	$curl = Join-Path $env:SystemRoot 'System32\curl.exe'
	if (-not (Test-Path $curl)) { throw 'Fant ikke curl.exe (følger med Windows 10 og 11).' }
	$cfg = Join-Path $Hjem 'curl.tmp'
	Set-Content -Path $cfg -Value ('user = "bblp:' + $Printer.kode + '"') -Encoding ASCII
	try {
		& $curl --silent --show-error --insecure --ftp-pasv --connect-timeout 15 -K $cfg -T $fil ("ftps://" + $Printer.ip + ":990/" + $navn) 2>&1 | ForEach-Object { Logg "curl: $_" }
		if ($LASTEXITCODE -ne 0) { throw "Opplasting til printeren feilet (curl-kode $LASTEXITCODE). Sjekk IP-adressen, tilgangskoden og at SD-kortet står i." }
	} finally { Remove-Item $cfg -Force -ErrorAction SilentlyContinue }
}

function Kjor-Jobb($j) {
	$id = $j.id
	Logg "Ny jobb: bestilling #$($j.order) – $($j.name)"
	Status $id 'henter'
	$navn = '{0}-{1}' -f $j.order, (Trygt-Navn $j.name)
	$mappe = Join-Path $Jobber $navn
	New-Item -ItemType Directory -Force -Path $mappe | Out-Null
	$inn = Join-Path $mappe 'modell.3mf'
	Invoke-WebRequest -Uri $j.file -OutFile $inn -UseBasicParsing
	Status $id 'slicer'
	$ut = "$navn.gcode.3mf"
	$p = Start-Process -FilePath $Studio -ArgumentList @('--slice', '0', '--outputdir', "`"$mappe`"", '--export-3mf', "`"$ut`"", "`"$inn`"") -Wait -PassThru -WindowStyle Hidden
	$utFil = Join-Path $mappe $ut
	if (-not (Test-Path $utFil)) { throw "Bambu Studio laget ingen ferdig fil (kode $($p.ExitCode))." }
	Copy-Item $utFil (Join-Path $Ferdig $ut) -Force
	if ($BareSlice) { Status $id 'ferdig' "Slicet: $ut ligger i mappen Ferdig på PC-en"; Logg "Ferdig: $ut"; return }
	Status $id 'sender'
	Send-TilPrinter $utFil $ut
	$antall = if ($j.quantity -gt 1) { " Kunden vil ha $($j.quantity) stk." } else { '' }
	Status $id 'ferdig' ("$ut ligger på SD-kortet. Start fra printerskjermen eller Handy." + $antall)
	Logg "Ferdig: $ut ligger på printerens SD-kort."
}

Logg "Print-agent startet. Bambu Studio: $Studio"
if ($Printer) { Logg "Printer: $($Printer.ip)" }
Logg 'Venter på jobber fra nettsiden. Lukk vinduet for å stoppe.'
while ($true) {
	try {
		$svar = Invoke-RestMethod -Uri "$Api/jobs" -Headers $Hoder
		foreach ($j in @($svar.jobs)) {
			if (-not $j) { continue }
			try { Kjor-Jobb $j } catch { Logg "Feil: $($_.Exception.Message)"; Status $j.id 'feil' $_.Exception.Message }
		}
	} catch { Logg "Får ikke kontakt med nettsiden: $($_.Exception.Message)" }
	if ($EnGang) { break }
	Start-Sleep -Seconds $Pause
}
