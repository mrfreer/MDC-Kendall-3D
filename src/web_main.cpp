#include "Game.h"

#include <emscripten.h>
#include <memory>

namespace {
std::unique_ptr<kendall::CampusDashGame> g_game;
WebDC g_screenDC{ 0 };
int g_viewW = kendall::DEFAULT_WIN_W;
int g_viewH = kendall::DEFAULT_WIN_H;
}

extern "C" {

EMSCRIPTEN_KEEPALIVE
void wasm_init(int w, int h) {
    g_viewW = (w > 100) ? w : kendall::DEFAULT_WIN_W;
    g_viewH = (h > 100) ? h : kendall::DEFAULT_WIN_H;
    g_game = std::make_unique<kendall::CampusDashGame>();
    g_game->initialize(L".");
}

EMSCRIPTEN_KEEPALIVE
void wasm_resize(int w, int h) {
    if (w > 100 && h > 100) {
        g_viewW = w;
        g_viewH = h;
    }
}

EMSCRIPTEN_KEEPALIVE
void wasm_frame(float dt) {
    if (!g_game) return;
    if (dt > 0.05f) dt = 0.05f;
    if (dt < 0.0f) dt = 0.0f;
    g_game->update(dt);
    g_game->render(&g_screenDC, g_viewW, g_viewH);
}

EMSCRIPTEN_KEEPALIVE
void wasm_mouse_move(int x, int y) {
    if (g_game) g_game->onMouseMove(x, y);
}

EMSCRIPTEN_KEEPALIVE
void wasm_mouse_down(int x, int y) {
    if (g_game) g_game->onMouseDown(x, y);
}

EMSCRIPTEN_KEEPALIVE
void wasm_key_down(int vk) {
    if (g_game) g_game->onKeyDown(static_cast<WPARAM>(vk));
}

EMSCRIPTEN_KEEPALIVE
void wasm_key_up(int vk) {
    if (g_game) g_game->onKeyUp(static_cast<WPARAM>(vk));
}

EMSCRIPTEN_KEEPALIVE
void wasm_clear_keys() {
    if (!g_game) return;
    g_game->onKeyUp('W');
    g_game->onKeyUp('A');
    g_game->onKeyUp('S');
    g_game->onKeyUp('D');
    g_game->onKeyUp(VK_UP);
    g_game->onKeyUp(VK_DOWN);
    g_game->onKeyUp(VK_LEFT);
    g_game->onKeyUp(VK_RIGHT);
    g_game->onKeyUp(VK_SHIFT);
    g_game->onKeyUp(VK_SPACE);
}

EMSCRIPTEN_KEEPALIVE
void wasm_render_audio(float* outBuf, int frames, float sampleRate) {
    if (g_game) {
        g_game->audio().renderSamples(outBuf, frames, sampleRate);
    }
}

EMSCRIPTEN_KEEPALIVE
int wasm_get_state() {
    if (!g_game) return 0;
    return static_cast<int>(g_game->currentState());
}

EMSCRIPTEN_KEEPALIVE
void wasm_toggle_mute() {
    if (g_game) g_game->toggleMute();
}

EMSCRIPTEN_KEEPALIVE
int wasm_is_muted() {
    if (!g_game) return 0;
    return g_game->isMuted() ? 1 : 0;
}

} // extern "C"
