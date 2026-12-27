#pragma once

#ifdef __EMSCRIPTEN__
#include "WebGdiPlus.h"
#else
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>
#include <objidl.h>
#include <gdiplus.h>
#endif
