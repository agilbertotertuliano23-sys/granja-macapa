@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Macapá Alimentos · loja 3D em http://localhost:18911/
start "" http://localhost:18911/index.html
python -m http.server 18911
