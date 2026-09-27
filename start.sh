#!/usr/bin/env bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
echo "=========================================================="
echo " Starting ChatGPT Local Ollama & MySQL Application"
echo "=========================================================="

# Check if MySQL is running
if /opt/lampp/bin/mysqladmin -u root ping 2>/dev/null || mysqladmin -u root ping 2>/dev/null; then
    echo "✓ MySQL database service is running"
else
    echo "⚠️  MySQL might not be running. Start it with: sudo /opt/lampp/lampp startmysql"
fi

# Check if Ollama is running
if curl -s http://localhost:11434/api/tags >/dev/null; then
    echo "✓ Ollama service is reachable on http://localhost:11434"
else
    echo "⚠️  Ollama does not appear to be running. Start it with: ollama serve"
fi

# Trap to kill both background jobs on Ctrl+C
cleanup() {
    echo ""
    echo "Stopping servers..."
    kill $BACKEND_PID 2>/dev/null || true
    kill $FRONTEND_PID 2>/dev/null || true
    exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# Start Backend
echo "Starting Backend on http://localhost:8088..."
cd "$DIR/backend"
./venv/bin/python3 -m uvicorn main:app --host 0.0.0.0 --port 8088 &
BACKEND_PID=$!

# Wait 2 seconds for backend to initialize
sleep 2

# Start Frontend
echo "Starting Frontend on http://localhost:5174..."
cd "$DIR/frontend"
./node_modules/.bin/vite --port 5174 --host 0.0.0.0 &
FRONTEND_PID=$!

echo ""
echo "=========================================================="
echo "🚀 Application is running!"
echo "👉 Web App (ChatGPT UI):  http://localhost:5174"
echo "👉 Backend API Docs:      http://localhost:8088/docs"
echo "👉 phpMyAdmin (MySQL DB): http://localhost/phpmyadmin"
echo "=========================================================="
echo "Press Ctrl+C to stop both servers."

wait
