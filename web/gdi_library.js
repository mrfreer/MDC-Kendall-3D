// Emscripten JS library bridging C++ GDI+ calls to HTML5 Canvas 2D surfaces.
mergeInto(LibraryManager.library, {
  $GDI__deps: [],
  $GDI: {
    surfaces: {},
    nextId: 1,

    getSurface: function(id) {
      if (id === 0) {
        var s0 = GDI.surfaces[0];
        if (!s0) {
          var canvas = Module.canvas || document.getElementById('game-canvas');
          var ctx = canvas.getContext('2d');
          s0 = { canvas: canvas, ctx: ctx, depth: 0, clipDepth: 0, states: [] };
          GDI.surfaces[0] = s0;
        }
        return s0;
      }
      return GDI.surfaces[id];
    },

    argbToCss: function(argb) {
      var a = (argb >>> 24) & 255;
      var r = (argb >>> 16) & 255;
      var g = (argb >>> 8) & 255;
      var b = argb & 255;
      if (a === 255) {
        return 'rgb(' + r + ',' + g + ',' + b + ')';
      }
      return 'rgba(' + r + ',' + g + ',' + b + ',' + (a / 255).toFixed(4) + ')';
    },

    makeFillStyle: function(ctx, brushType, c1, c2, gx1, gy1, gx2, gy2) {
      if (brushType === 1) {
        var grad = ctx.createLinearGradient(gx1, gy1, gx2, gy2);
        grad.addColorStop(0, GDI.argbToCss(c1));
        grad.addColorStop(1, GDI.argbToCss(c2));
        return grad;
      }
      return GDI.argbToCss(c1);
    },

    applyPen: function(ctx, color, width, cap, dash) {
      ctx.strokeStyle = GDI.argbToCss(color);
      ctx.lineWidth = width;
      ctx.lineCap = (cap === 2) ? 'round' : 'butt';
      ctx.lineJoin = 'round';
      if (dash === 1) {
        var d = Math.max(4, width * 2.4);
        ctx.setLineDash([d, d * 0.85]);
      } else {
        ctx.setLineDash([]);
      }
    },

    buildPath: function(ctx, cmdsPtr, count) {
      var f32 = HEAPF32;
      var idx = cmdsPtr >> 2;
      var end = idx + count;
      var degToRad = Math.PI / 180;
      ctx.beginPath();
      while (idx < end) {
        var op = f32[idx++];
        if (op === 1) {
          var x = f32[idx++], y = f32[idx++], w = f32[idx++], h = f32[idx++];
          var startDeg = f32[idx++], sweepDeg = f32[idx++];
          var rx = Math.max(0.01, w * 0.5);
          var ry = Math.max(0.01, h * 0.5);
          var cx = x + rx;
          var cy = y + ry;
          var startRad = startDeg * degToRad;
          var endRad = (startDeg + sweepDeg) * degToRad;
          ctx.ellipse(cx, cy, rx, ry, 0, startRad, endRad, sweepDeg < 0);
        } else if (op === 2) {
          var rx2 = f32[idx++], ry2 = f32[idx++], rw2 = f32[idx++], rh2 = f32[idx++];
          ctx.rect(rx2, ry2, rw2, rh2);
        } else if (op === 3) {
          ctx.closePath();
        }
      }
    },

    makeFont: function(familyPtr, sizePx, bold) {
      var fam = UTF8ToString(familyPtr);
      var stack = (fam === 'Segoe UI' || !fam)
        ? '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, Roboto, sans-serif'
        : '"' + fam + '", system-ui, sans-serif';
      return (bold ? '700 ' : '400 ') + sizePx.toFixed(2) + 'px ' + stack;
    },

    setAlign: function(ctx, align, lineAlign) {
      ctx.textAlign = (align === 1) ? 'center' : (align === 2 ? 'right' : 'left');
      ctx.textBaseline = (lineAlign === 1) ? 'middle' : (lineAlign === 2 ? 'bottom' : 'top');
    }
  },

  gdi_create_surface__deps: ['$GDI'],
  gdi_create_surface: function(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, w);
    c.height = Math.max(1, h);
    var ctx = c.getContext('2d');
    var id = GDI.nextId++;
    GDI.surfaces[id] = { canvas: c, ctx: ctx, depth: 0, clipDepth: 0, states: [] };
    return id;
  },

  gdi_destroy_surface__deps: ['$GDI'],
  gdi_destroy_surface: function(id) {
    if (id > 0 && GDI.surfaces[id]) {
      delete GDI.surfaces[id];
    }
  },

  gdi_bitblt__deps: ['$GDI'],
  gdi_bitblt: function(dstId, dx, dy, w, h, srcId, sx, sy) {
    var dst = GDI.getSurface(dstId);
    var src = GDI.getSurface(srcId);
    if (!dst || !src) return;
    dst.ctx.drawImage(src.canvas, sx, sy, w, h, dx, dy, w, h);
  },

  gdi_draw_image__deps: ['$GDI'],
  gdi_draw_image: function(dstId, srcId, dx, dy, dw, dh) {
    var dst = GDI.getSurface(dstId);
    var src = GDI.getSurface(srcId);
    if (!dst || !src) return;
    dst.ctx.imageSmoothingEnabled = true;
    dst.ctx.imageSmoothingQuality = 'high';
    dst.ctx.drawImage(src.canvas, dx, dy, dw, dh);
  },

  gdi_save__deps: ['$GDI'],
  gdi_save: function(id) {
    var s = GDI.getSurface(id);
    if (!s) return 0;
    s.ctx.save();
    s.depth++;
    var handle = s.states.length + 1;
    s.states.push({ depth: s.depth, clipDepth: s.clipDepth });
    return handle;
  },

  gdi_restore__deps: ['$GDI'],
  gdi_restore: function(id, stateHandle) {
    var s = GDI.getSurface(id);
    if (!s || stateHandle <= 0 || stateHandle > s.states.length) return;
    var rec = s.states[stateHandle - 1];
    s.states.length = stateHandle - 1;
    while (s.depth >= rec.depth && s.depth > 0) {
      s.ctx.restore();
      s.depth--;
    }
    s.clipDepth = rec.clipDepth;
  },

  gdi_translate__deps: ['$GDI'],
  gdi_translate: function(id, x, y) {
    var s = GDI.getSurface(id);
    if (s) s.ctx.translate(x, y);
  },

  gdi_rotate__deps: ['$GDI'],
  gdi_rotate: function(id, deg) {
    var s = GDI.getSurface(id);
    if (s) s.ctx.rotate(deg * Math.PI / 180);
  },

  gdi_set_clip_path__deps: ['$GDI'],
  gdi_set_clip_path: function(id, cmdsPtr, count) {
    var s = GDI.getSurface(id);
    if (!s) return;
    s.ctx.save();
    s.depth++;
    s.clipDepth++;
    GDI.buildPath(s.ctx, cmdsPtr, count);
    s.ctx.clip();
  },

  gdi_reset_clip__deps: ['$GDI'],
  gdi_reset_clip: function(id) {
    var s = GDI.getSurface(id);
    if (!s) return;
    while (s.clipDepth > 0 && s.depth > 0) {
      s.ctx.restore();
      s.depth--;
      s.clipDepth--;
    }
  },

  gdi_fill_rect__deps: ['$GDI'],
  gdi_fill_rect: function(id, brushType, c1, c2, gx1, gy1, gx2, gy2, x, y, w, h) {
    var s = GDI.getSurface(id);
    if (!s) return;
    s.ctx.fillStyle = GDI.makeFillStyle(s.ctx, brushType, c1, c2, gx1, gy1, gx2, gy2);
    s.ctx.fillRect(x, y, w, h);
  },

  gdi_draw_rect__deps: ['$GDI'],
  gdi_draw_rect: function(id, color, width, cap, dash, x, y, w, h) {
    var s = GDI.getSurface(id);
    if (!s) return;
    GDI.applyPen(s.ctx, color, width, cap, dash);
    s.ctx.strokeRect(x, y, w, h);
    if (dash === 1) s.ctx.setLineDash([]);
  },

  gdi_fill_ellipse__deps: ['$GDI'],
  gdi_fill_ellipse: function(id, brushType, c1, c2, gx1, gy1, gx2, gy2, x, y, w, h) {
    var s = GDI.getSurface(id);
    if (!s || w <= 0 || h <= 0) return;
    s.ctx.fillStyle = GDI.makeFillStyle(s.ctx, brushType, c1, c2, gx1, gy1, gx2, gy2);
    s.ctx.beginPath();
    s.ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    s.ctx.fill();
  },

  gdi_draw_ellipse__deps: ['$GDI'],
  gdi_draw_ellipse: function(id, color, width, cap, dash, x, y, w, h) {
    var s = GDI.getSurface(id);
    if (!s || w <= 0 || h <= 0) return;
    GDI.applyPen(s.ctx, color, width, cap, dash);
    s.ctx.beginPath();
    s.ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    s.ctx.stroke();
    if (dash === 1) s.ctx.setLineDash([]);
  },

  gdi_fill_pie__deps: ['$GDI'],
  gdi_fill_pie: function(id, brushType, c1, c2, gx1, gy1, gx2, gy2, x, y, w, h, startDeg, sweepDeg) {
    var s = GDI.getSurface(id);
    if (!s || w <= 0 || h <= 0) return;
    var degToRad = Math.PI / 180;
    var cx = x + w * 0.5, cy = y + h * 0.5;
    s.ctx.fillStyle = GDI.makeFillStyle(s.ctx, brushType, c1, c2, gx1, gy1, gx2, gy2);
    s.ctx.beginPath();
    s.ctx.moveTo(cx, cy);
    s.ctx.ellipse(cx, cy, w * 0.5, h * 0.5, 0, startDeg * degToRad, (startDeg + sweepDeg) * degToRad, sweepDeg < 0);
    s.ctx.closePath();
    s.ctx.fill();
  },

  gdi_draw_arc__deps: ['$GDI'],
  gdi_draw_arc: function(id, color, width, cap, dash, x, y, w, h, startDeg, sweepDeg) {
    var s = GDI.getSurface(id);
    if (!s || w <= 0 || h <= 0) return;
    var degToRad = Math.PI / 180;
    GDI.applyPen(s.ctx, color, width, cap, dash);
    s.ctx.beginPath();
    s.ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.5, h * 0.5, 0, startDeg * degToRad, (startDeg + sweepDeg) * degToRad, sweepDeg < 0);
    s.ctx.stroke();
    if (dash === 1) s.ctx.setLineDash([]);
  },

  gdi_draw_line__deps: ['$GDI'],
  gdi_draw_line: function(id, color, width, cap, dash, x1, y1, x2, y2) {
    var s = GDI.getSurface(id);
    if (!s) return;
    GDI.applyPen(s.ctx, color, width, cap, dash);
    s.ctx.beginPath();
    s.ctx.moveTo(x1, y1);
    s.ctx.lineTo(x2, y2);
    s.ctx.stroke();
    if (dash === 1) s.ctx.setLineDash([]);
  },

  gdi_fill_polygon__deps: ['$GDI'],
  gdi_fill_polygon: function(id, brushType, c1, c2, gx1, gy1, gx2, gy2, ptsPtr, numPts) {
    var s = GDI.getSurface(id);
    if (!s || numPts < 3) return;
    var f32 = HEAPF32;
    var idx = ptsPtr >> 2;
    s.ctx.fillStyle = GDI.makeFillStyle(s.ctx, brushType, c1, c2, gx1, gy1, gx2, gy2);
    s.ctx.beginPath();
    s.ctx.moveTo(f32[idx], f32[idx + 1]);
    for (var i = 1; i < numPts; i++) {
      s.ctx.lineTo(f32[idx + i * 2], f32[idx + i * 2 + 1]);
    }
    s.ctx.closePath();
    s.ctx.fill();
  },

  gdi_fill_path__deps: ['$GDI'],
  gdi_fill_path: function(id, brushType, c1, c2, gx1, gy1, gx2, gy2, cmdsPtr, count) {
    var s = GDI.getSurface(id);
    if (!s) return;
    s.ctx.fillStyle = GDI.makeFillStyle(s.ctx, brushType, c1, c2, gx1, gy1, gx2, gy2);
    GDI.buildPath(s.ctx, cmdsPtr, count);
    s.ctx.fill();
  },

  gdi_draw_path__deps: ['$GDI'],
  gdi_draw_path: function(id, color, width, cap, dash, cmdsPtr, count) {
    var s = GDI.getSurface(id);
    if (!s) return;
    GDI.applyPen(s.ctx, color, width, cap, dash);
    GDI.buildPath(s.ctx, cmdsPtr, count);
    s.ctx.stroke();
    if (dash === 1) s.ctx.setLineDash([]);
  },

  gdi_draw_string_pt__deps: ['$GDI'],
  gdi_draw_string_pt: function(id, utf8Ptr, familyPtr, sizePx, bold, color, x, y, align, lineAlign) {
    var s = GDI.getSurface(id);
    if (!s) return;
    var txt = UTF8ToString(utf8Ptr);
    s.ctx.font = GDI.makeFont(familyPtr, sizePx, bold);
    s.ctx.fillStyle = GDI.argbToCss(color);
    GDI.setAlign(s.ctx, align, lineAlign);
    // Small optical vertical offset for GDI+ -> Canvas top alignment parity
    var yAdj = (lineAlign === 0) ? (y + sizePx * 0.08) : y;
    s.ctx.fillText(txt, x, yAdj);
  },

  gdi_draw_string_rect__deps: ['$GDI'],
  gdi_draw_string_rect: function(id, utf8Ptr, familyPtr, sizePx, bold, color, x, y, w, h, align, lineAlign) {
    var s = GDI.getSurface(id);
    if (!s) return;
    var txt = UTF8ToString(utf8Ptr);
    var ctx = s.ctx;
    ctx.font = GDI.makeFont(familyPtr, sizePx, bold);
    ctx.fillStyle = GDI.argbToCss(color);
    ctx.textAlign = (align === 1) ? 'center' : (align === 2 ? 'right' : 'left');
    ctx.textBaseline = 'top';

    var lineHeight = sizePx * 1.28;
    var maxW = Math.max(10, w - 4);
    var paragraphs = txt.split('\n');
    var lines = [];
    for (var p = 0; p < paragraphs.length; p++) {
      var words = paragraphs[p].split(/\s+/);
      var cur = '';
      for (var i = 0; i < words.length; i++) {
        var word = words[i];
        var test = cur ? (cur + ' ' + word) : word;
        if (ctx.measureText(test).width > maxW && cur) {
          lines.push(cur);
          cur = word;
        } else {
          cur = test;
        }
      }
      if (cur || paragraphs.length > 1) lines.push(cur);
    }

    var totalH = lines.length * lineHeight;
    var startY = y;
    if (lineAlign === 1) {
      startY = y + (h - totalH) * 0.5;
    } else if (lineAlign === 2) {
      startY = y + h - totalH;
    }

    var drawX = (align === 1) ? (x + w * 0.5) : (align === 2 ? (x + w) : x);
    for (var li = 0; li < lines.length; li++) {
      var ly = startY + li * lineHeight;
      if (ly > y + h + lineHeight) break;
      ctx.fillText(lines[li], drawX, ly);
    }
  }
});
