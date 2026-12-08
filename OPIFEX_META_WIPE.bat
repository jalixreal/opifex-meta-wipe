@echo off
chcp 65001 >nul 2>&1
title OPİFEX META WIPE
node "%~dp0opifex_meta_wipe.js" %*
pause
