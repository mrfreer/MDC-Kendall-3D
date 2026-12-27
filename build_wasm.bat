@echo off
setlocal
if not exist public mkdir public

if defined EMSDK (
    call "%EMSDK%\emsdk_env.bat" >nul 2>&1
)

em++ -std=c++17 -O3 -Wall -Wextra ^
    src/web_main.cpp ^
    src/CampusMap.cpp ^
    src/MapRenderer.cpp ^
    src/ScoreManager.cpp ^
    src/Audio.cpp ^
    src/Game.cpp ^
    --js-library web/gdi_library.js ^
    -s EXPORTED_FUNCTIONS="['_wasm_init','_wasm_resize','_wasm_frame','_wasm_mouse_move','_wasm_mouse_down','_wasm_key_down','_wasm_key_up','_wasm_clear_keys','_wasm_render_audio','_wasm_get_state','_wasm_toggle_mute','_wasm_is_muted','_malloc','_free']" ^
    -s EXPORTED_RUNTIME_METHODS="['UTF8ToString','stringToNewUTF8','HEAPF32']" ^
    -s ALLOW_MEMORY_GROWTH=1 ^
    -s ENVIRONMENT=web ^
    -s MODULARIZE=1 ^
    -s EXPORT_NAME=createCampusDash ^
    -o public/campus_dash.js

if errorlevel 1 exit /b 1
echo WebAssembly build succeeded: public\campus_dash.js + public\campus_dash.wasm
endlocal
