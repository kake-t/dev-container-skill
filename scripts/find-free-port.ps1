$ErrorActionPreference = 'Stop'

try {
    $output = netsh interface ipv4 show excludedportrange protocol=tcp
    if ($LASTEXITCODE -ne 0) {
        throw 'Could not read Windows IPv4 TCP port exclusions.'
    }

    $excludedRanges = foreach ($line in $output) {
        if ($line -match '^\s*(\d+)\s+(\d+)\s*\*?\s*$') {
            [pscustomobject]@{ Start = [int]$Matches[1]; End = [int]$Matches[2] }
        }
    }

    $port = 49152
    while ($port -le 65535) {
        $nextPort = $port
        foreach ($range in $excludedRanges) {
            if ($port -ge $range.Start -and $port -le $range.End) {
                $nextPort = [Math]::Max($nextPort, $range.End + 1)
            }
        }
        if ($nextPort -ne $port) {
            $port = $nextPort
            continue
        }

        $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
        try {
            $listener.ExclusiveAddressUse = $true
            $listener.Start()
        } catch [System.Net.Sockets.SocketException] {
            if ($_.Exception.SocketErrorCode -notin @('AddressAlreadyInUse', 'AccessDenied')) {
                throw
            }
            $port++
            continue
        } finally {
            $listener.Stop()
        }

        Write-Output $port
        exit 0
    }

    throw 'No free IPv4 loopback TCP port found in the range 49152-65535.'
} catch {
    [Console]::Error.WriteLine($_.Exception.Message)
    exit 1
}
