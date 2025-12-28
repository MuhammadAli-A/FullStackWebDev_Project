@echo off
cd /d "%~dp0"
C:\Users\Hassan\AppData\Local\Programs\Python\Python310\python.exe -m uvicorn main:app --host 0.0.0.0 --port 8000
pause
