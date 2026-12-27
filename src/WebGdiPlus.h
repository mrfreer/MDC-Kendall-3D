#pragma once

#include <cmath>
#include <cstdint>
#include <cstring>
#include <string>
#include <vector>

// Minimal Win32 & GDI+ compatibility layer backed by HTML5 Canvas 2D in WebAssembly.
// Allows the full C++17 Campus-Dash renderer and UI to compile directly to WASM via Emscripten.

using BYTE = uint8_t;
using DWORD = uint32_t;
using UINT = unsigned int;
using WPARAM = uintptr_t;
using LONG = int32_t;
using WORD = uint16_t;

constexpr DWORD SRCCOPY = 0x00CC0020;
constexpr DWORD BI_RGB = 0;
constexpr UINT DIB_RGB_COLORS = 0;
constexpr UINT CP_UTF8 = 65001;

// Virtual key codes matching Win32 constants used by Game.cpp
constexpr WPARAM VK_RETURN = 0x0D;
constexpr WPARAM VK_SHIFT  = 0x10;
constexpr WPARAM VK_ESCAPE = 0x1B;
constexpr WPARAM VK_SPACE  = 0x20;
constexpr WPARAM VK_LEFT   = 0x25;
constexpr WPARAM VK_UP     = 0x26;
constexpr WPARAM VK_RIGHT  = 0x27;
constexpr WPARAM VK_DOWN   = 0x28;

// External JS Canvas 2D bridge (implemented in web/gdi_library.js)
extern "C" {
    int  gdi_create_surface(int w, int h);
    void gdi_destroy_surface(int id);
    void gdi_bitblt(int dstId, int dx, int dy, int w, int h, int srcId, int sx, int sy);
    void gdi_draw_image(int dstId, int srcId, float dx, float dy, float dw, float dh);

    int  gdi_save(int id);
    void gdi_restore(int id, int state);
    void gdi_translate(int id, float x, float y);
    void gdi_rotate(int id, float deg);
    void gdi_set_clip_path(int id, const float* cmds, int count);
    void gdi_reset_clip(int id);

    void gdi_fill_rect(int id, int brushType, uint32_t c1, uint32_t c2,
                       float gx1, float gy1, float gx2, float gy2,
                       float x, float y, float w, float h);
    void gdi_draw_rect(int id, uint32_t color, float width, int cap, int dash,
                       float x, float y, float w, float h);
    void gdi_fill_ellipse(int id, int brushType, uint32_t c1, uint32_t c2,
                          float gx1, float gy1, float gx2, float gy2,
                          float x, float y, float w, float h);
    void gdi_draw_ellipse(int id, uint32_t color, float width, int cap, int dash,
                          float x, float y, float w, float h);
    void gdi_fill_pie(int id, int brushType, uint32_t c1, uint32_t c2,
                      float gx1, float gy1, float gx2, float gy2,
                      float x, float y, float w, float h, float startDeg, float sweepDeg);
    void gdi_draw_arc(int id, uint32_t color, float width, int cap, int dash,
                      float x, float y, float w, float h, float startDeg, float sweepDeg);
    void gdi_draw_line(int id, uint32_t color, float width, int cap, int dash,
                       float x1, float y1, float x2, float y2);
    void gdi_fill_polygon(int id, int brushType, uint32_t c1, uint32_t c2,
                          float gx1, float gy1, float gx2, float gy2,
                          const float* pts, int numPts);
    void gdi_fill_path(int id, int brushType, uint32_t c1, uint32_t c2,
                       float gx1, float gy1, float gx2, float gy2,
                       const float* cmds, int count);
    void gdi_draw_path(int id, uint32_t color, float width, int cap, int dash,
                       const float* cmds, int count);
    void gdi_draw_string_pt(int id, const char* utf8, const char* family,
                            float sizePx, int bold, uint32_t color,
                            float x, float y, int align, int lineAlign);
    void gdi_draw_string_rect(int id, const char* utf8, const char* family,
                              float sizePx, int bold, uint32_t color,
                              float x, float y, float w, float h, int align, int lineAlign);
}

// Surface handle wrappers mimicking Win32 HDC / HBITMAP
struct WebDC {
    int surfaceId = 0; // 0 = main onscreen canvas
};

struct WebBitmapHandle {
    int surfaceId = -1;
    int width = 0;
    int height = 0;
};

using HDC = WebDC*;
using HBITMAP = WebBitmapHandle*;
using HGDIOBJ = void*;

struct BITMAPINFOHEADER {
    DWORD biSize = 0;
    LONG  biWidth = 0;
    LONG  biHeight = 0;
    WORD  biPlanes = 1;
    WORD  biBitCount = 32;
    DWORD biCompression = BI_RGB;
    DWORD biSizeImage = 0;
    LONG  biXPelsPerMeter = 0;
    LONG  biYPelsPerMeter = 0;
    DWORD biClrUsed = 0;
    DWORD biClrImportant = 0;
};

struct BITMAPINFO {
    BITMAPINFOHEADER bmiHeader;
};

inline HDC GetDC(void*) {
    static WebDC screen{ 0 };
    return &screen;
}

inline int ReleaseDC(void*, HDC) { return 1; }

inline HDC CreateCompatibleDC(HDC) {
    return new WebDC{ -1 };
}

inline bool DeleteDC(HDC dc) {
    if (dc && dc->surfaceId != 0) {
        delete dc;
    }
    return true;
}

inline HBITMAP CreateDIBSection(HDC, const BITMAPINFO* bmi, UINT, void** ppvBits, void*, DWORD) {
    int w = bmi ? bmi->bmiHeader.biWidth : 1;
    int h = bmi ? std::abs(bmi->bmiHeader.biHeight) : 1;
    int id = gdi_create_surface(w, h);
    auto* bmp = new WebBitmapHandle{ id, w, h };
    if (ppvBits) {
        *ppvBits = static_cast<void*>(bmp);
    }
    return bmp;
}

inline HGDIOBJ SelectObject(HDC dc, HGDIOBJ obj) {
    if (!dc) return nullptr;
    auto* prev = new WebBitmapHandle{ dc->surfaceId, 0, 0 };
    auto* bmp = static_cast<WebBitmapHandle*>(obj);
    if (bmp) {
        dc->surfaceId = bmp->surfaceId;
    }
    return prev;
}

inline bool DeleteObject(HGDIOBJ obj) {
    auto* bmp = static_cast<WebBitmapHandle*>(obj);
    if (bmp) {
        if (bmp->surfaceId > 0) {
            gdi_destroy_surface(bmp->surfaceId);
        }
        delete bmp;
    }
    return true;
}

inline void GdiFlush() {}

inline bool BitBlt(HDC dst, int dx, int dy, int w, int h, HDC src, int sx, int sy, DWORD) {
    if (!dst || !src) return false;
    gdi_bitblt(dst->surfaceId, dx, dy, w, h, src->surfaceId, sx, sy);
    return true;
}

// UTF-8 <-> std::wstring helpers
namespace web_utf {

inline std::string wideToUtf8(const wchar_t* s, int len) {
    if (!s) return {};
    std::string out;
    for (int i = 0; (len < 0) ? (s[i] != 0) : (i < len); ++i) {
        uint32_t cp = static_cast<uint32_t>(s[i]);
        if (cp < 0x80) {
            out.push_back(static_cast<char>(cp));
        } else if (cp < 0x800) {
            out.push_back(static_cast<char>(0xC0 | (cp >> 6)));
            out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
        } else if (cp < 0x10000) {
            out.push_back(static_cast<char>(0xE0 | (cp >> 12)));
            out.push_back(static_cast<char>(0x80 | ((cp >> 6) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
        } else {
            out.push_back(static_cast<char>(0xF0 | (cp >> 18)));
            out.push_back(static_cast<char>(0x80 | ((cp >> 12) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | ((cp >> 6) & 0x3F)));
            out.push_back(static_cast<char>(0x80 | (cp & 0x3F)));
        }
    }
    return out;
}

inline std::wstring utf8ToWide(const std::string& s) {
    std::wstring out;
    size_t i = 0;
    const size_t n = s.size();
    while (i < n) {
        uint8_t c = static_cast<uint8_t>(s[i]);
        uint32_t cp = 0;
        if (c < 0x80) {
            cp = c;
            i += 1;
        } else if ((c & 0xE0) == 0xC0 && i + 1 < n) {
            cp = ((c & 0x1F) << 6) | (static_cast<uint8_t>(s[i + 1]) & 0x3F);
            i += 2;
        } else if ((c & 0xF0) == 0xE0 && i + 2 < n) {
            cp = ((c & 0x0F) << 12)
               | ((static_cast<uint8_t>(s[i + 1]) & 0x3F) << 6)
               | (static_cast<uint8_t>(s[i + 2]) & 0x3F);
            i += 3;
        } else if ((c & 0xF8) == 0xF0 && i + 3 < n) {
            cp = ((c & 0x07) << 18)
               | ((static_cast<uint8_t>(s[i + 1]) & 0x3F) << 12)
               | ((static_cast<uint8_t>(s[i + 2]) & 0x3F) << 6)
               | (static_cast<uint8_t>(s[i + 3]) & 0x3F);
            i += 4;
        } else {
            cp = c;
            i += 1;
        }
        out.push_back(static_cast<wchar_t>(cp));
    }
    return out;
}

} // namespace web_utf

constexpr int PixelFormat32bppARGB = 1;
constexpr int PixelFormat32bppRGB  = 2;

namespace Gdiplus {

enum SmoothingMode {
    SmoothingModeDefault = 0,
    SmoothingModeHighQuality = 1
};

enum TextRenderingHint {
    TextRenderingHintAntiAliasGridFit = 0,
    TextRenderingHintClearTypeGridFit = 1
};

enum InterpolationMode {
    InterpolationModeHighQualityBicubic = 1
};

enum FontStyle {
    FontStyleRegular = 0,
    FontStyleBold = 1
};

enum Unit {
    UnitPixel = 2
};

enum StringAlignment {
    StringAlignmentNear = 0,
    StringAlignmentCenter = 1,
    StringAlignmentFar = 2
};

enum LineCap {
    LineCapFlat = 0,
    LineCapRound = 2
};

enum DashStyle {
    DashStyleSolid = 0,
    DashStyleDash = 1
};

using GraphicsState = int;

struct Color {
    uint32_t argb = 0xFF000000u;

    Color() = default;
    Color(BYTE a, BYTE r, BYTE g, BYTE b)
        : argb((static_cast<uint32_t>(a) << 24) |
               (static_cast<uint32_t>(r) << 16) |
               (static_cast<uint32_t>(g) << 8)  |
                static_cast<uint32_t>(b)) {}
};

struct PointF {
    float X = 0.0f;
    float Y = 0.0f;
    PointF() = default;
    PointF(float x, float y) : X(x), Y(y) {}
};

struct RectF {
    float X = 0.0f;
    float Y = 0.0f;
    float Width = 0.0f;
    float Height = 0.0f;
    RectF() = default;
    RectF(float x, float y, float w, float h) : X(x), Y(y), Width(w), Height(h) {}
};

class Brush {
public:
    virtual ~Brush() = default;
    int brushType = 0; // 0 = solid, 1 = linear gradient
    uint32_t c1 = 0xFF000000u;
    uint32_t c2 = 0xFF000000u;
    float gx1 = 0.0f, gy1 = 0.0f, gx2 = 0.0f, gy2 = 0.0f;
};

class SolidBrush : public Brush {
public:
    explicit SolidBrush(const Color& c) {
        brushType = 0;
        c1 = c.argb;
        c2 = c.argb;
    }
};

class LinearGradientBrush : public Brush {
public:
    LinearGradientBrush(const PointF& p1, const PointF& p2, const Color& col1, const Color& col2) {
        brushType = 1;
        c1 = col1.argb;
        c2 = col2.argb;
        gx1 = p1.X; gy1 = p1.Y;
        gx2 = p2.X; gy2 = p2.Y;
    }
};

class Pen {
public:
    uint32_t color = 0xFF000000u;
    float width = 1.0f;
    int cap = LineCapFlat;
    int dash = DashStyleSolid;

    Pen(const Color& c, float w = 1.0f) : color(c.argb), width(w) {}
    void SetStartCap(LineCap c) { cap = static_cast<int>(c); }
    void SetEndCap(LineCap c) { cap = static_cast<int>(c); }
    void SetDashStyle(DashStyle d) { dash = static_cast<int>(d); }
};

class GraphicsPath {
public:
    // Flat encoded command buffer:
    // 1.0f -> AddArc(x, y, w, h, startDeg, sweepDeg)
    // 2.0f -> AddRectangle(x, y, w, h)
    // 3.0f -> CloseFigure()
    std::vector<float> cmds;

    void AddArc(float x, float y, float w, float h, float startAngle, float sweepAngle) {
        cmds.push_back(1.0f);
        cmds.push_back(x);
        cmds.push_back(y);
        cmds.push_back(w);
        cmds.push_back(h);
        cmds.push_back(startAngle);
        cmds.push_back(sweepAngle);
    }

    void AddRectangle(const RectF& r) {
        cmds.push_back(2.0f);
        cmds.push_back(r.X);
        cmds.push_back(r.Y);
        cmds.push_back(r.Width);
        cmds.push_back(r.Height);
    }

    void AddEllipse(float x, float y, float w, float h) {
        AddArc(x, y, w, h, 0.0f, 360.0f);
        CloseFigure();
    }

    void CloseFigure() {
        cmds.push_back(3.0f);
    }
};

class FontFamily {
public:
    std::string name;
    explicit FontFamily(const wchar_t* familyName) {
        name = web_utf::wideToUtf8(familyName, -1);
    }
};

class Font {
public:
    std::string family;
    float sizePx = 14.0f;
    bool bold = false;

    Font(const FontFamily* ff, float emSize, int style = FontStyleRegular, Unit = UnitPixel)
        : family(ff ? ff->name : "Segoe UI"),
          sizePx(emSize),
          bold((style & FontStyleBold) != 0) {}
};

class StringFormat {
public:
    int align = StringAlignmentNear;
    int lineAlign = StringAlignmentNear;

    void SetAlignment(StringAlignment a) { align = static_cast<int>(a); }
    void SetLineAlignment(StringAlignment a) { lineAlign = static_cast<int>(a); }
};

class Bitmap {
public:
    int surfaceId = -1;
    bool ownsSurface = false;

    Bitmap(int w, int h, int /*pixelFormat*/) {
        surfaceId = gdi_create_surface(w, h);
        ownsSurface = true;
    }

    // Wraps a DIBSection sentinel pointer returned by CreateDIBSection
    Bitmap(int /*w*/, int /*h*/, int /*stride*/, int /*pixelFormat*/, BYTE* scan0) {
        auto* bmp = reinterpret_cast<WebBitmapHandle*>(scan0);
        surfaceId = bmp ? bmp->surfaceId : -1;
        ownsSurface = false;
    }

    ~Bitmap() {
        if (ownsSurface && surfaceId > 0) {
            gdi_destroy_surface(surfaceId);
        }
    }

    Bitmap(const Bitmap&) = delete;
    Bitmap& operator=(const Bitmap&) = delete;
};

class Graphics {
public:
    int surfaceId = 0;

    explicit Graphics(HDC hdc) : surfaceId(hdc ? hdc->surfaceId : 0) {}
    explicit Graphics(Bitmap* bmp) : surfaceId(bmp ? bmp->surfaceId : 0) {}

    void SetSmoothingMode(SmoothingMode) {}
    void SetTextRenderingHint(TextRenderingHint) {}
    void SetInterpolationMode(InterpolationMode) {}

    GraphicsState Save() {
        return gdi_save(surfaceId);
    }

    void Restore(GraphicsState state) {
        gdi_restore(surfaceId, state);
    }

    void TranslateTransform(float dx, float dy) {
        gdi_translate(surfaceId, dx, dy);
    }

    void RotateTransform(float angleDeg) {
        gdi_rotate(surfaceId, angleDeg);
    }

    void SetClip(const GraphicsPath* path) {
        if (!path || path->cmds.empty()) return;
        gdi_set_clip_path(surfaceId, path->cmds.data(), static_cast<int>(path->cmds.size()));
    }

    void ResetClip() {
        gdi_reset_clip(surfaceId);
    }

    void FillRectangle(const Brush* b, float x, float y, float w, float h) {
        if (!b) return;
        gdi_fill_rect(surfaceId, b->brushType, b->c1, b->c2, b->gx1, b->gy1, b->gx2, b->gy2, x, y, w, h);
    }

    void FillRectangle(const Brush* b, int x, int y, int w, int h) {
        FillRectangle(b, static_cast<float>(x), static_cast<float>(y),
                      static_cast<float>(w), static_cast<float>(h));
    }

    void DrawRectangle(const Pen* p, float x, float y, float w, float h) {
        if (!p) return;
        gdi_draw_rect(surfaceId, p->color, p->width, p->cap, p->dash, x, y, w, h);
    }

    void FillEllipse(const Brush* b, float x, float y, float w, float h) {
        if (!b) return;
        gdi_fill_ellipse(surfaceId, b->brushType, b->c1, b->c2, b->gx1, b->gy1, b->gx2, b->gy2, x, y, w, h);
    }

    void DrawEllipse(const Pen* p, float x, float y, float w, float h) {
        if (!p) return;
        gdi_draw_ellipse(surfaceId, p->color, p->width, p->cap, p->dash, x, y, w, h);
    }

    void FillPie(const Brush* b, float x, float y, float w, float h, float startAngle, float sweepAngle) {
        if (!b) return;
        gdi_fill_pie(surfaceId, b->brushType, b->c1, b->c2, b->gx1, b->gy1, b->gx2, b->gy2,
                     x, y, w, h, startAngle, sweepAngle);
    }

    void DrawArc(const Pen* p, float x, float y, float w, float h, float startAngle, float sweepAngle) {
        if (!p) return;
        gdi_draw_arc(surfaceId, p->color, p->width, p->cap, p->dash, x, y, w, h, startAngle, sweepAngle);
    }

    void DrawLine(const Pen* p, float x1, float y1, float x2, float y2) {
        if (!p) return;
        gdi_draw_line(surfaceId, p->color, p->width, p->cap, p->dash, x1, y1, x2, y2);
    }

    void DrawLine(const Pen* p, const PointF& a, const PointF& b) {
        DrawLine(p, a.X, a.Y, b.X, b.Y);
    }

    void FillPolygon(const Brush* b, const PointF* pts, int count) {
        if (!b || !pts || count < 3) return;
        gdi_fill_polygon(surfaceId, b->brushType, b->c1, b->c2, b->gx1, b->gy1, b->gx2, b->gy2,
                         reinterpret_cast<const float*>(pts), count);
    }

    void FillPath(const Brush* b, const GraphicsPath* path) {
        if (!b || !path || path->cmds.empty()) return;
        gdi_fill_path(surfaceId, b->brushType, b->c1, b->c2, b->gx1, b->gy1, b->gx2, b->gy2,
                      path->cmds.data(), static_cast<int>(path->cmds.size()));
    }

    void DrawPath(const Pen* p, const GraphicsPath* path) {
        if (!p || !path || path->cmds.empty()) return;
        gdi_draw_path(surfaceId, p->color, p->width, p->cap, p->dash,
                      path->cmds.data(), static_cast<int>(path->cmds.size()));
    }

    void DrawString(const wchar_t* str, int len, const Font* font,
                    const PointF& origin, const Brush* brush) {
        DrawString(str, len, font, origin, nullptr, brush);
    }

    void DrawString(const wchar_t* str, int len, const Font* font,
                    const PointF& origin, const StringFormat* sf, const Brush* brush) {
        if (!str || !font || !brush) return;
        std::string utf8 = web_utf::wideToUtf8(str, len);
        int align = sf ? sf->align : StringAlignmentNear;
        int lineAlign = sf ? sf->lineAlign : StringAlignmentNear;
        gdi_draw_string_pt(surfaceId, utf8.c_str(), font->family.c_str(),
                           font->sizePx, font->bold ? 1 : 0, brush->c1,
                           origin.X, origin.Y, align, lineAlign);
    }

    void DrawString(const wchar_t* str, int len, const Font* font,
                    const RectF& layoutRect, const StringFormat* sf, const Brush* brush) {
        if (!str || !font || !brush) return;
        std::string utf8 = web_utf::wideToUtf8(str, len);
        int align = sf ? sf->align : StringAlignmentNear;
        int lineAlign = sf ? sf->lineAlign : StringAlignmentNear;
        gdi_draw_string_rect(surfaceId, utf8.c_str(), font->family.c_str(),
                             font->sizePx, font->bold ? 1 : 0, brush->c1,
                             layoutRect.X, layoutRect.Y, layoutRect.Width, layoutRect.Height,
                             align, lineAlign);
    }

    void DrawImage(const Bitmap* bmp, float x, float y, float w, float h) {
        if (!bmp || bmp->surfaceId < 0) return;
        gdi_draw_image(surfaceId, bmp->surfaceId, x, y, w, h);
    }

    void DrawImage(const Bitmap* bmp, int x, int y, int w, int h) {
        DrawImage(bmp, static_cast<float>(x), static_cast<float>(y),
                  static_cast<float>(w), static_cast<float>(h));
    }
};

} // namespace Gdiplus
