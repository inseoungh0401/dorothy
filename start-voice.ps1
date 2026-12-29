# Starts the voice screen, keeps the daily notes, stops the server when the page says goodbye.
$root = Split-Path $PSScriptRoot
$notes = 'D:\Dorothy'  # one Markdown file per day; Obsidian can open this folder as a vault
New-Item -ItemType Directory -Force $notes, "$notes\inbox", "$notes\outbox", "$notes\status", "$notes\files", "$notes\talk", "$notes\log" | Out-Null
$static = "$root\src\src\openjarvis\server\static"
New-Item -ItemType Directory -Force $static | Out-Null
foreach ($file in 'voice.html', 'views.js', 'views.css', 'saju.js', 'land.js', 'leaflet.js', 'leaflet.css', 'satellites.json', 'exo2.woff2', 'jetbrains.woff2') { Copy-Item "$PSScriptRoot\$file" $static -Force }
if (Test-Path "$PSScriptRoot\start-sound.mp3") { Copy-Item "$PSScriptRoot\start-sound.mp3" $static -Force }  # the opening sound, chosen by the user
if (Test-Path "$PSScriptRoot\homes.json") { Copy-Item "$PSScriptRoot\homes.json" $static -Force }  # the user's own homes on the map
if (Test-Path "$PSScriptRoot\verses.js") { Copy-Item "$PSScriptRoot\verses.js", "$PSScriptRoot\verses-en.json" $static -Force }  # the private verse collection; everything else works without it

$listener = New-Object Net.HttpListener
$listener.Prefixes.Add('http://localhost:8001/')
$listener.Start()   # fails here if Jarvis voice is already running

# Computer readings for the system screen, measured on the side so notes never wait for them, and only while that screen asks
$live = [hashtable]::Synchronized(@{ asked = [datetime]::MinValue; json = '{}' })
$meter = [powershell]::Create().AddScript({
    param($live)
    Add-Type -AssemblyName Microsoft.VisualBasic
    Add-Type 'using System.Runtime.InteropServices; public static class Cpu { [DllImport("kernel32.dll")] public static extern bool GetSystemTimes(out long idle, out long kernel, out long user); }'
    $info = New-Object Microsoft.VisualBasic.Devices.ComputerInfo
    $before = $null
    while ($true) {
        if (((Get-Date) - $live.asked).TotalSeconds -gt 8) { $before = $null; $live.json = '{}'; Start-Sleep -Milliseconds 300; continue }
        try {
            $idle = $kernel = $user = [long]0
            [void][Cpu]::GetSystemTimes([ref]$idle, [ref]$kernel, [ref]$user)
            $down = $up = [long]0
            foreach ($n in [Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
                if ($n.OperationalStatus -eq 'Up' -and $n.NetworkInterfaceType -in 'Ethernet', 'Wireless80211') { $t = $n.GetIPStatistics(); $down += $t.BytesReceived; $up += $t.BytesSent }
            }
            $apps = @{}
            foreach ($a in Get-Process) {
                if (-not $apps[$a.ProcessName]) { $apps[$a.ProcessName] = @{ cpu = 0.0; ram = [long]0 } }
                $apps[$a.ProcessName].cpu += [double]$a.CPU; $apps[$a.ProcessName].ram += $a.WorkingSet64
            }
            $now = @{ at = Get-Date; idle = $idle; all = $kernel + $user; down = $down; up = $up; apps = $apps }
            if ($before) {
                $sec = ($now.at - $before.at).TotalSeconds
                $gpu = $null
                try {
                    $g = "$(& nvidia-smi --query-gpu=utilization.gpu,temperature.gpu,memory.used,memory.total,power.draw --format=csv,noheader,nounits)".Split(',') | ForEach-Object { [double]$_ }
                    if ($g.Count -eq 5) { $gpu = @{ load = $g[0]; temp = $g[1]; used = $g[2]; total = $g[3]; watt = $g[4] } }
                } catch {}
                $top = $apps.Keys | Where-Object { $_ -ne 'Idle' } | Sort-Object { -$apps[$_].ram } | Select-Object -First 10 | ForEach-Object {
                    $was = if ($before.apps[$_]) { $before.apps[$_].cpu } else { $apps[$_].cpu }
                    @{ name = $_; ram = $apps[$_].ram; cpu = [math]::Max(0.0, ($apps[$_].cpu - $was) / $sec / [Environment]::ProcessorCount * 100) }
                }
                $live.json = @{
                    cpu = [math]::Round(100 * (1 - ($now.idle - $before.idle) / [math]::Max(1, $now.all - $before.all)))
                    ram = @{ used = $info.TotalPhysicalMemory - $info.AvailablePhysicalMemory; total = $info.TotalPhysicalMemory }
                    gpu = $gpu; top = @($top); up = [math]::Floor([Diagnostics.Stopwatch]::GetTimestamp() / [Diagnostics.Stopwatch]::Frequency)
                    net = @{ down = ($now.down - $before.down) / $sec; up = ($now.up - $before.up) / $sec }
                    disks = @([IO.DriveInfo]::GetDrives() | Where-Object { $_.IsReady -and $_.DriveType -eq 'Fixed' } | ForEach-Object { @{ name = $_.Name.Substring(0, 1); used = $_.TotalSize - $_.AvailableFreeSpace; total = $_.TotalSize } })
                } | ConvertTo-Json -Depth 4 -Compress
            }
            $before = $now
        } catch {}
        Start-Sleep -Milliseconds 1200
    }
}).AddArgument($live)
[void]$meter.BeginInvoke()
# Muse: requests go to inbox, answers come back in outbox, status remembers which were read aloud
function Write-Json($path, $value) { [IO.File]::WriteAllText($path, ($value | ConvertTo-Json)) }
function Read-Newest($folder, $most) {
    # shortcut: only the newest files are looked at, move old ones away if answers wait behind more than this
    Get-ChildItem "$notes\$folder" -Filter *.json | Where-Object { $_.Length -le 256KB } | Sort-Object LastWriteTime -Descending | Select-Object -First $most |
        ForEach-Object { try { [IO.File]::ReadAllText($_.FullName) } catch {} }  # still being synced: next time
}
# Own voice from ElevenLabs. The file is read every time, so a new key works at once; the key never goes to the page.
function Read-OwnVoice {
    $t = "$(Get-Content "$PSScriptRoot\elevenlabs-key.txt" -Raw -ErrorAction SilentlyContinue)"
    $key = [regex]::Match($t, 'sk_[A-Za-z0-9]{20,}').Value; $id = [regex]::Match($t, '(?<![A-Za-z0-9_])[A-Za-z0-9]{20}(?![A-Za-z0-9_])').Value
    if ($key -and $id) { @{ key = $key; id = $id } }
}
$calendar = $null  # the calendar file and when it was fetched, kept five minutes
function Get-CalendarFile($link) {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $ProgressPreference = 'SilentlyContinue'
    try { $got = Invoke-WebRequest -UseBasicParsing -TimeoutSec 12 -MaximumRedirection 0 $link -ErrorAction Stop } catch { throw 'the calendar could not be read' }  # its own message would print the address
    $bytes = $got.RawContentStream.ToArray()
    if (-not [Text.Encoding]::UTF8.GetString($bytes, 0, [Math]::Min(200, $bytes.Length)).Contains('BEGIN:VCALENDAR')) { throw 'not a calendar' }
    , $bytes
}
$news = @{}  # search words -> time and text, kept ten minutes

Start-Process "$root\tools\Ollama\ollama.exe" serve -WindowStyle Hidden
# With a saved NVIDIA key, chat text is sent to NVIDIA. Empty the key file to stay local.
$env:NIM_API_KEY = "$(Get-Content "$PSScriptRoot\nvidia-key.txt" -Raw -ErrorAction SilentlyContinue)".Trim()
if (Test-Path "$root\tools\torch-gpu") { $env:PYTHONPATH = "$root\tools\torch-gpu" }  # voice on the graphics card; delete that folder to go back to the processor
$env:OPENJARVIS_DOCUMENTS_DIR = "$notes\files"  # the only folder she may read documents from
$env:NIM_THINKING = '0'  # spoken replies: thinking added several seconds
$brain = if ($env:NIM_API_KEY) { '--engine nim --model nvidia/nemotron-3.5-super-vl-120b-a12b' } else { '--engine ollama --model qwen3.5:2b' }
$server = Start-Process "$root\bin\jarvis.cmd" "serve --host 127.0.0.1 --port 8000 --agent none $brain" -NoNewWindow -PassThru
try {
    for ($i = 0; $i -lt 120; $i++) {
        try { Invoke-RestMethod http://127.0.0.1:8000/health | Out-Null
            # load the voice model now, so the page does not wait for it after "start"
            Start-Process curl.exe '-s -o NUL -H "Content-Type: application/json" -d "{\"text\":\"Yes?\",\"voice_id\":\"af_heart\"}" http://127.0.0.1:8000/v1/speech/synthesize' -WindowStyle Hidden
            Start-Process chrome http://127.0.0.1:8000/voice.html; break } catch { Start-Sleep 1 }
    }
    while (-not $server.HasExited) {
        $pending = $listener.GetContextAsync()
        while (-not $pending.Wait(500)) { if ($server.HasExited) { return } }
        $c = $pending.Result
        # only our own page may read or add notes, or stop the server
        $ours = $c.Request.Headers['Origin'] -eq 'http://127.0.0.1:8000'
        $what = $c.Request.HttpMethod + ' ' + $c.Request.Url.AbsolutePath
        $stop = $ours -and $what -eq 'POST /stop'
        $c.Response.StatusCode = if ($stop) { 204 } else { 403 }
        try {
            if ($ours) { $c.Response.Headers.Add('Access-Control-Allow-Origin', 'http://127.0.0.1:8000') }
            if ($ours -and $what -eq 'POST /notes' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -le 65536) {
                $text = (New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
                $day = Get-Date -Format 'yyyy-MM-dd'
                if (-not (Test-Path "$notes\$day.md")) { $text = "# $day`n`n" + $text }
                [IO.File]::AppendAllText("$notes\$day.md", $text)
                $c.Response.StatusCode = 204
            } elseif ($ours -and $what -eq 'GET /notes') {
                # shortcut: sends the last 365 days whole, add an index if that grows past a few MB
                $files = Get-ChildItem $notes -Filter '????-??-??.md' | Sort-Object Name | Select-Object -Last 365
                $all = ($files | ForEach-Object { [IO.File]::ReadAllText($_.FullName) }) -join "`n"
                $bytes = [Text.Encoding]::UTF8.GetBytes("$all")
                $c.Response.StatusCode = 200
                $c.Response.ContentType = 'text/plain; charset=utf-8'
                $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            } elseif ($ours -and $what -eq 'POST /talk' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -le 65536) {
                # the conversation to go on with: one small file, replaced each time; written beside it first so a crash cannot leave half a file
                $text = (New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
                $null = $text | ConvertFrom-Json
                [IO.File]::WriteAllText("$notes\talk\new.json", $text)
                Move-Item -Force "$notes\talk\new.json" "$notes\talk\now.json"
                $c.Response.StatusCode = 204
            } elseif ($ours -and $what -eq 'GET /calendar') {
                # the private address is a key: it stays in this file and is never sent to the page
                $link = "$(Get-Content "$PSScriptRoot\calendar-key.txt" -Raw -ErrorAction SilentlyContinue)".Trim()
                if (-not $link) { $c.Response.StatusCode = 404 } else {
                    if (-not $calendar -or ((Get-Date) - $calendar.at).TotalMinutes -gt 5) { $calendar = @{ at = Get-Date; bytes = Get-CalendarFile $link } }
                    $c.Response.StatusCode = 200
                    $c.Response.ContentType = 'text/calendar; charset=utf-8'
                    $c.Response.OutputStream.Write($calendar.bytes, 0, $calendar.bytes.Length)
                }
            } elseif ($ours -and $what -eq 'POST /calendar' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -le 4096) {
                $link = "$(((New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd() | ConvertFrom-Json).url)".Trim()
                if (-not $link) { Remove-Item "$PSScriptRoot\calendar-key.txt" -ErrorAction SilentlyContinue; $calendar = $null; $c.Response.StatusCode = 204 }
                elseif ($link -notmatch '^https://(calendar\.google\.com|outlook\.(live|office365|office)\.com|[a-z0-9-]+\.icloud\.com)/\S+$') { $c.Response.StatusCode = 400 }
                else {
                    $calendar = @{ at = Get-Date; bytes = Get-CalendarFile $link }  # saved only when it really is a calendar
                    [IO.File]::WriteAllText("$PSScriptRoot\calendar-key.txt", $link)
                    $c.Response.StatusCode = 204
                }
            } elseif ($ours -and $what -eq 'POST /log' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -le 65536) {
                # one line for each thing asked: what was heard, understood and done
                $text = (New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
                $null = $text | ConvertFrom-Json
                [IO.File]::AppendAllText("$notes\log\$(Get-Date -Format 'yyyy-MM-dd').jsonl", ($text -replace '[\r\n]+', ' ') + "`n")
                $c.Response.StatusCode = 204
            } elseif ($ours -and $what -eq 'POST /forget' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -le 65536) {
                # takes one entry out of its day file; the same reading of the lines as parseNotes on the page
                $r = (New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd() | ConvertFrom-Json
                $f = "$notes\$($r.day).md"; $gone = $false
                if ("$($r.day)" -notmatch '\A\d{4}-\d\d-\d\d\z') { $c.Response.StatusCode = 400 } else {
                    if (Test-Path -LiteralPath $f) {
                        $lines = [IO.File]::ReadAllText($f) -split '\r?\n'; $left = New-Object Collections.Generic.List[string]
                        for ($i = 0; $i -lt $lines.Count; $i++) {
                            $end = $i; $entry = $null
                            if (-not $gone -and $lines[$i].StartsWith('- ', 'Ordinal')) {
                                $entry = $lines[$i].Substring(2)
                                while ($end + 1 -lt $lines.Count -and $lines[$end + 1] -match '^\s+\S') { $end++; $entry += ' / ' + $lines[$end].Trim() }
                            }
                            if ($null -ne $entry -and [string]::Equals($entry, "$($r.entry)", 'Ordinal')) { $gone = $true; $i = $end } else { $left.Add($lines[$i]) }
                        }
                        if ($gone) { [IO.File]::WriteAllText("$f.new", ($left -join "`n")); Move-Item -Force -LiteralPath "$f.new" $f }
                    }
                    $c.Response.StatusCode = if ($gone) { 204 } else { 404 }
                }
            } elseif ($ours -and $what -eq 'POST /topics' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -le 1048576) {
                # the topic notes, as Obsidian files; a file without her mark belongs to the user and is never touched
                $list = @((New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd() | ConvertFrom-Json | ForEach-Object { $_ })
                $bad = @($list | Where-Object { "$($_.name)" -notmatch '\A[^\\/:*?"<>|\x00-\x1f.][^\\/:*?"<>|\x00-\x1f]{0,39}\z' -or "$($_.text)" -notmatch '\A---\ndorothy: auto\n---\n' })
                if ($bad -or $list.Count -gt 40) { $c.Response.StatusCode = 400 } else {
                    $null = New-Item -ItemType Directory -Force "$notes\topics"
                    $hers = @(Get-ChildItem -LiteralPath "$notes\topics" -Filter *.md | Where-Object { [IO.File]::ReadAllText($_.FullName) -match '\A---\r?\ndorothy: auto\r?\n---' })
                    foreach ($t in $list) { $f = "$notes\topics\$($t.name).md"; if (-not (Test-Path -LiteralPath $f) -or $hers.FullName -contains $f) { [IO.File]::WriteAllText($f, "$($t.text)") } }
                    $hers | Where-Object { @($list.name) -notcontains $_.BaseName } | Remove-Item -Confirm:$false
                    $c.Response.StatusCode = 204
                }
            } elseif ($ours -and $what -eq 'GET /talk') {
                $text = if (Test-Path "$notes\talk\now.json") { [IO.File]::ReadAllText("$notes\talk\now.json") } else { '{}' }
                $bytes = [Text.Encoding]::UTF8.GetBytes($text)
                $c.Response.StatusCode = 200
                $c.Response.ContentType = 'application/json; charset=utf-8'
                $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            } elseif ($ours -and $what -in 'POST /inbox', 'POST /read' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -le 65536) {
                $r = (New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd() | ConvertFrom-Json
                # the number becomes a file name, so nothing that could leave the folder
                if ("$($r.id)" -notmatch '\A[A-Za-z0-9_-]{1,60}\z') { $c.Response.StatusCode = 400 } else {
                    $state = if ($what -eq 'POST /read') { 'read' } else { 'waiting' }
                    if ($state -eq 'waiting') { Write-Json "$notes\inbox\$($r.id).json" ([ordered]@{ id = $r.id; time = "$($r.time)"; request = "$($r.request)" }) }
                    Write-Json "$notes\status\$($r.id).json" ([ordered]@{ id = $r.id; status = $state; time = "$($r.time)"; request = "$($r.request)" })
                    $c.Response.StatusCode = 204
                }
            } elseif ($ours -and $what -eq 'GET /outbox') {
                $waiting = @(Read-Newest status 200 | Where-Object { $_ -notmatch '"status"\s*:\s*"read"' })
                $answers = if ($waiting) { @(Read-Newest outbox 100) } else { @() }
                $lists = foreach ($list in $waiting, $answers) { '[' + (@($list | ForEach-Object { ConvertTo-Json "$_" -Compress }) -join ',') + ']' }
                $bytes = [Text.Encoding]::UTF8.GetBytes('{"waiting":' + $lists[0] + ',"answers":' + $lists[1] + '}')
                $c.Response.StatusCode = 200
                $c.Response.ContentType = 'application/json; charset=utf-8'
                $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            } elseif ($ours -and $what -eq 'GET /voice') {
                $own = Read-OwnVoice
                $bytes = [Text.Encoding]::UTF8.GetBytes('{"id":"' + $(if ($own) { $own.id }) + '"}')
                $c.Response.StatusCode = 200
                $c.Response.ContentType = 'application/json; charset=utf-8'
                $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            } elseif ($ours -and $what -eq 'POST /speak' -and $c.Request.ContentLength64 -gt 0 -and $c.Request.ContentLength64 -le 16384) {
                $text = (New-Object IO.StreamReader($c.Request.InputStream, [Text.Encoding]::UTF8)).ReadToEnd()
                $own = Read-OwnVoice
                if (-not $own) { $c.Response.StatusCode = 404 } else {
                    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
                    try {
                        $got = Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -Method Post "https://api.elevenlabs.io/v1/text-to-speech/$($own.id)?output_format=mp3_44100_128" -Headers @{ 'xi-api-key' = $own.key } -ContentType 'application/json' -Body ([Text.Encoding]::UTF8.GetBytes((@{ text = $text; model_id = 'eleven_flash_v2_5' } | ConvertTo-Json)))
                        $bytes = $got.RawContentStream.ToArray()
                        $c.Response.StatusCode = 200
                        $c.Response.ContentType = 'audio/mpeg'
                        $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
                    } catch { $c.Response.StatusCode = if ($_.Exception.Response) { [int]$_.Exception.Response.StatusCode } else { 502 } }
                }
            } elseif ($ours -and $what -eq 'GET /stats') {
                $live.asked = Get-Date
                $bytes = [Text.Encoding]::UTF8.GetBytes($live.json)
                $c.Response.StatusCode = 200
                $c.Response.ContentType = 'application/json; charset=utf-8'
                $c.Response.OutputStream.Write($bytes, 0, $bytes.Length)
            } elseif ($ours -and $what -eq 'GET /transit') {
                # Toronto's own service alerts; the site does not let the page read them directly
                if (-not $transit -or ((Get-Date) - $transit.at).TotalMinutes -gt 1) {
                    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
                    $got = Invoke-WebRequest -UseBasicParsing -TimeoutSec 8 'https://alerts.ttc.ca/api/alerts/live-alerts'
                    $transit = @{ at = Get-Date; bytes = $got.RawContentStream.ToArray() }
                }
                $c.Response.StatusCode = 200
                $c.Response.ContentType = 'application/json; charset=utf-8'
                $c.Response.OutputStream.Write($transit.bytes, 0, $transit.bytes.Length)
            } elseif ($ours -and $what -eq 'GET /news') {
                # shortcut: notes wait while news is fetched (up to 8 s), move it to the side like the readings if that is felt
                # .NET would read the Korean words in the address with the wrong alphabet, so they are decoded here
                $q = [Uri]::UnescapeDataString(($c.Request.RawUrl -split 'q=', 2)[1])
                if ($q.Length -gt 100) { $c.Response.StatusCode = 400 } else {
                    if (-not $news[$q] -or ((Get-Date) - $news[$q].at).TotalMinutes -gt 10) {
                        if ($news.Count -gt 50) { $news.Clear() }
                        [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
                        $got = Invoke-WebRequest -UseBasicParsing -TimeoutSec 8 $(if ($q) { 'https://news.google.com/rss/search?hl=ko&gl=KR&ceid=KR:ko&q=' + [Uri]::EscapeDataString($q) } else { 'https://news.google.com/rss?hl=ko&gl=KR&ceid=KR:ko' })
                        $news[$q] = @{ at = Get-Date; bytes = $got.RawContentStream.ToArray() }
                    }
                    $c.Response.StatusCode = 200
                    $c.Response.ContentType = 'application/xml; charset=utf-8'
                    $c.Response.OutputStream.Write($news[$q].bytes, 0, $news[$q].bytes.Length)
                }
            }
        } catch { Write-Host "${what}: $_"; try { $c.Response.StatusCode = 500 } catch {} }
        try { $c.Response.Close() } catch {}
        if ($stop) { break }
    }
} finally {
    if (-not $server.HasExited) { taskkill /T /F /PID $server.Id | Out-Null }
    $listener.Stop()
}
