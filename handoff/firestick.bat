@echo off
REM Xtra-Vision -> Fire Stick: install latest build, launch it, measure fps + memory.
REM Run on a Windows PC on the same home network as the stick (Wi-Fi or Ethernet to the eir router).
setlocal
set STICK=192.168.1.196:5555
set PKG=ie.xtravision.dundalk
set APK_URL=https://github.com/jayr999/Xtravision-firestick-/releases/download/latest/xtravision.apk
cd /d "%~dp0"

if not exist platform-tools\adb.exe (
  echo Downloading Android platform-tools from Google...
  curl -L -o platform-tools.zip https://dl.google.com/android/repository/platform-tools-latest-windows.zip || goto :err
  tar -xf platform-tools.zip || goto :err
)
set ADB=platform-tools\adb.exe

echo.
echo Connecting to the Fire Stick. WATCH THE TV: tick "Always allow from this computer" and press OK.
%ADB% connect %STICK%
timeout /t 8 >nul
%ADB% connect %STICK%
%ADB% -s %STICK% get-state || goto :err

echo.
echo Downloading latest Xtra-Vision APK...
curl -L -o xtravision.apk %APK_URL% || goto :err
echo Installing (keeps your saved profile)...
%ADB% -s %STICK% install -r xtravision.apk || goto :err

echo.
echo Freeing memory before the test...
%ADB% -s %STICK% shell am kill-all
%ADB% -s %STICK% shell pm trim-caches 999G

echo Launching Xtra-Vision...
%ADB% -s %STICK% shell am force-stop %PKG%
%ADB% -s %STICK% shell monkey -p %PKG% -c android.intent.category.LAUNCHER 1 >nul
echo Waiting 40s for loading. Walk around the shop with the remote while it measures.
timeout /t 40 >nul
%ADB% -s %STICK% shell dumpsys gfxinfo %PKG% reset >nul

echo Measuring for 30 seconds - keep walking and turning in the shop...
timeout /t 30 >nul

set OUT=stick-report.txt
echo Xtra-Vision Fire Stick report %date% %time% > %OUT%
echo ===== DEVICE ===== >> %OUT%
%ADB% -s %STICK% shell getprop ro.product.model >> %OUT%
%ADB% -s %STICK% shell getprop ro.build.version.name >> %OUT%
echo ===== FRAMES (fps) ===== >> %OUT%
%ADB% -s %STICK% shell dumpsys gfxinfo %PKG% >> %OUT%
echo ===== APP MEMORY ===== >> %OUT%
%ADB% -s %STICK% shell dumpsys meminfo %PKG% >> %OUT%
echo ===== SYSTEM MEMORY ===== >> %OUT%
%ADB% -s %STICK% shell cat /proc/meminfo >> %OUT%
echo ===== STORAGE ===== >> %OUT%
%ADB% -s %STICK% shell df -h /data >> %OUT%
echo ===== CPU / GPU LOAD ===== >> %OUT%
%ADB% -s %STICK% shell top -n 1 -b -m 12 >> %OUT%
echo ===== APP ERRORS ===== >> %OUT%
%ADB% -s %STICK% logcat -d -t 400 chromium:W *:E >> %OUT%

%ADB% -s %STICK% exec-out screencap -p > stick-screen.png

echo.
echo Done. Send stick-report.txt and stick-screen.png back to Claude in the chat.
start "" notepad %OUT%
pause
exit /b 0

:err
echo.
echo Something failed above. Check the stick is on, ADB debugging is on
echo (Settings ^> My Fire TV ^> Developer options), and the PC is on the same router.
pause
exit /b 1
