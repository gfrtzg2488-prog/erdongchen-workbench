@echo off
chcp 65001 >nul
title 启程 CRM
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo 未检测到 Node.js，请先安装 Node.js 18 或更高版本：
  echo https://nodejs.org/zh-cn/download
  echo.
  pause
  exit /b 1
)

echo.
echo  启程 CRM 正在启动...
echo  启动后请在浏览器打开：http://localhost:3000
echo  默认账号：admin    密码：123456
echo  数据保存在当前目录 data\crm.json
echo  关闭此窗口即停止服务
echo.

start "" http://localhost:3000
node server.js

pause
