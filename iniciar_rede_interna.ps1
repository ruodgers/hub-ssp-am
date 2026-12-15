$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$streamlit = Join-Path $root "paineis\mulheres\.venv\Scripts\streamlit.exe"

Write-Host "Iniciando Hub e Paineis na rede interna (0.0.0.0)..." -ForegroundColor Cyan

Start-Process -FilePath "powershell" -ArgumentList "-NoExit", "-Command", "cd '$root'; npm run build; npx vite preview --port 5173 --host 0.0.0.0"
Start-Process -FilePath $streamlit -ArgumentList "run", "$root\paineis\mulheres\app.py", "--server.port", "8501", "--server.address", "0.0.0.0", "--server.headless", "true", "--server.enableCORS", "false", "--server.enableXsrfProtection", "false"
Start-Process -FilePath $streamlit -ArgumentList "run", "$root\paineis\criancas\app.py", "--server.port", "8502", "--server.address", "0.0.0.0", "--server.headless", "true", "--server.enableCORS", "false", "--server.enableXsrfProtection", "false"
Start-Process -FilePath $streamlit -ArgumentList "run", "$root\paineis\portal\app.py", "--server.port", "8503", "--server.address", "0.0.0.0", "--server.headless", "true", "--server.enableCORS", "false", "--server.enableXsrfProtection", "false"

Write-Host "Servidores iniciados nas portas 5173, 8501, 8502 e 8503." -ForegroundColor Green
