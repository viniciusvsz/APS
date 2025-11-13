@echo off
cd "%~dp0"

echo ===============================
echo Instalando dependencias da API
echo ===============================
cd api
call npm install
cd ..

echo ===============================
echo Instalando dependencias do APP
echo ===============================
cd mobile
call npm install
cd ..

echo ===============================
echo Iniciando servidor da API em nova janela
echo ===============================
start powershell -NoExit "cd '%~dp0api'; node index.js"

echo ===============================
echo Iniciando Expo em nova janela
echo ===============================
start powershell -NoExit "cd '%~dp0mobile'; npx expo start"

echo ===============================
echo Tudo pronto! Servidor e app iniciados.
echo ===============================
pause