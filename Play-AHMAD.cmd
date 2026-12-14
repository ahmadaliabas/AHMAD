@echo off
setlocal EnableExtensions DisableDelayedExpansion
if /i "%~1"=="pareto-residency" shift
if /i "%~1"=="-Language" (
  if "%~2"=="" goto usage
  set "AHMAD_MENU_LANGUAGE=%~2"
  shift
  shift
)
if not "%~1"=="" goto usage
if not defined AHMAD_GAME_DIR set "AHMAD_GAME_DIR=%~dp0..\NVIDIA.Xbox.v1.0.2.1"
if not exist "%AHMAD_GAME_DIR%\game_scarlett_master.exe" (
  call :show_error "launcher.batch.game_missing" "Set AHMAD_GAME_DIR to your own dump folder containing game_scarlett_master.exe."
  exit /b 2
)
set "runner=%~dp0ahmad-3d-rtx-pareto-residency.exe"
if not exist "%runner%" set "runner=%~dp0target\release\ahmad.exe"
if not exist "%runner%" (
  call :show_error "launcher.batch.runner_missing" "Extract the Windows release or run cargo build --release --locked -p ahmad."
  exit /b 2
)
if not defined AHMAD_AMBIENT_AIR set "AHMAD_AMBIENT_AIR=1.5"
if not defined AHMAD_CACHE_DIR if defined AHMAD_HOME set "AHMAD_CACHE_DIR=%AHMAD_HOME%\cache-pareto"
if not defined AHMAD_CACHE_DIR set "AHMAD_CACHE_DIR=%LOCALAPPDATA%\AHMAD\cache-pareto"
if not defined AHMAD_TEXTURE_NO_WAIT set "AHMAD_TEXTURE_NO_WAIT=1"
if not defined AHMAD_RELAY set "AHMAD_RELAY=2"
if not defined AHMAD_WIDE_BACK set "AHMAD_WIDE_BACK=1"
if not defined AHMAD_CARD_REHASH_RUNS set "AHMAD_CARD_REHASH_RUNS=1"
if not defined AHMAD_JOIN_COPIES set "AHMAD_JOIN_COPIES=1"
if not defined AHMAD_INDIRECT_WINDOW set "AHMAD_INDIRECT_WINDOW=1"
if not defined AHMAD_RELAY_COPY set "AHMAD_RELAY_COPY=1"
if not defined AHMAD_CARD_STEPS set "AHMAD_CARD_STEPS=2"
if not defined AHMAD_INDIRECT_BATCH set "AHMAD_INDIRECT_BATCH=2"
if not defined AHMAD_MAP_THREADS set "AHMAD_MAP_THREADS=1"
if not defined AHMAD_CARD_AWAKE set "AHMAD_CARD_AWAKE=0"
if not defined AHMAD_SHOW_AFTER set "AHMAD_SHOW_AFTER=1"
if not defined AHMAD_AMBIENT set "AHMAD_AMBIENT=0.8"
if not defined AHMAD_THIN set "AHMAD_THIN=1"
if not defined AHMAD_JOIN_PARTS set "AHMAD_JOIN_PARTS=8"
if not defined AHMAD_UPLOAD_AHEAD set "AHMAD_UPLOAD_AHEAD=1"
if not defined AHMAD_LEVELS_ON_DEMAND set "AHMAD_LEVELS_ON_DEMAND=1"
if not defined AHMAD_CARD_BUFFERS_MIN_KB set "AHMAD_CARD_BUFFERS_MIN_KB=64"
if not defined AHMAD_LOG if not defined RUST_LOG set "AHMAD_LOG=warn"
"%runner%" run "%AHMAD_GAME_DIR%\game_scarlett_master.exe" --console series-s --execute
exit /b %errorlevel%

:usage
call :show_error "launcher.batch.usage" "Usage: Play-AHMAD.cmd [pareto-residency] [-Language LANG]"
exit /b 2

:show_error
if not exist "%~dp0scripts\locale.ps1" goto fallback_error
if not exist "%~dp0locales\en.json" goto fallback_error
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\locale.ps1" -AHMADKey "%~1"
exit /b

:fallback_error
echo %~2 1>&2
exit /b
