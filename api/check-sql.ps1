$ErrorActionPreference = 'Stop'

if ([string]::IsNullOrWhiteSpace($env:SQL_CONNECTION_STRING)) {
    [Console]::Error.WriteLine('SQL_CONNECTION_STRING is missing.')
    exit 2
}

$connection = $null
$command = $null
try {
    $connection = [System.Data.SqlClient.SqlConnection]::new($env:SQL_CONNECTION_STRING)
    $connection.Open()
    $command = $connection.CreateCommand()
    $command.CommandText = 'SELECT 1'
    $command.CommandTimeout = 5
    if ($command.ExecuteScalar() -ne 1) {
        throw 'Unexpected SQL Server response.'
    }
}
catch {
    [Console]::Error.WriteLine($_.Exception.GetBaseException().Message)
    exit 1
}
finally {
    if ($null -ne $command) { $command.Dispose() }
    if ($null -ne $connection) { $connection.Dispose() }
}
