export default class VectorCanvas {
    constructor(width = 0, height = 0) {
        this.width = width;
        this.height = height;
        this.reset();
    }

    // Set drawing surface size in pixels.
    setSize(width, height) {
        this.width = width;
        this.height = height;
        return this;
    }

    // Clear operations and restore default drawing state.
    reset() {
        this.ops = [];
        this._stack = [];
        this.lineWidth = 1;
        this.strokeStyle = '#000';
        this.fillStyle = '#000';
        this.font = '10px sans-serif';
        this.textAlign = 'start';
        this.textBaseline = 'alphabetic';
        this.currentLayer = '0';
        this.layerColors = new Map([['0', 7]]);
    }

    // Clear recorded operations without changing drawing state.
    clear() {
        this.ops = [];
        return this;
    }

    // Save the current drawing state on the stack.
    save() {
        this._stack.push({
            lineWidth: this.lineWidth,
            strokeStyle: this.strokeStyle,
            fillStyle: this.fillStyle,
            font: this.font,
            textAlign: this.textAlign,
            textBaseline: this.textBaseline,
            currentLayer: this.currentLayer,
        });
        return this;
    }

    // Restore the last saved drawing state.
    restore() {
        const state = this._stack.pop();
        if (state) Object.assign(this, state);
        return this;
    }

    // Update one or more drawing state fields.
    setStyle(style = {}) {
        if ('stroke' in style) this.strokeStyle = style.stroke;
        if ('strokeStyle' in style) this.strokeStyle = style.strokeStyle;
        if ('fill' in style) this.fillStyle = style.fill;
        if ('fillStyle' in style) this.fillStyle = style.fillStyle;
        if ('lineWidth' in style) this.lineWidth = style.lineWidth;
        if ('font' in style) this.font = style.font;
        if ('textAlign' in style) this.textAlign = style.textAlign;
        if ('align' in style) this.textAlign = style.align;
        if ('textBaseline' in style) this.textBaseline = style.textBaseline;
        if ('baseline' in style) this.textBaseline = style.baseline;
        if ('layer' in style) this.layer(style.layer);
        return this;
    }

    // Set the layer name and optionally its DXF ACI color.
    layer(name = '0', color = null) {
        this.currentLayer = name;
        if (color !== null) this.layerColors.set(name, color);
        return this;
    }

    // Attach the current layer to an operation.
    _withLayer(op) {
        op.layer = this.currentLayer || '0';
        return op;
    }

    _fontSizePx(font) {
        const m = /([\d.]+)px/.exec(font || '');
        return m ? parseFloat(m[1]) : 10;
    }

    _textLineHeight(op) {
        return this._fontSizePx(op.font) * 1.2;
    }

    _textLines(text) {
        return String(text).split(/\r\n|\r|\n/);
    }

    _textLineY(op, index, count) {
        let y = op.y;
        const lineHeight = this._textLineHeight(op);
        switch (op.baseline) {
            case 'middle':
                y -= lineHeight * (count - 1) / 2;
                break;
            case 'bottom':
            case 'ideographic':
                y -= lineHeight * (count - 1);
                break;
        }
        return y + lineHeight * index;
    }

    // Draw a stroked line segment.
    line(x1, y1, x2, y2) {
        this.ops.push(this._withLayer({ t: 'line', x1, y1, x2, y2, stroke: this.strokeStyle, lineWidth: this.lineWidth }));
        return this;
    }

    // Draw a stroked or filled circle.
    circle(x, y, r, fill = false) {
        this.ops.push(this._withLayer({
            t: 'circle',
            x, y, r, fill,
            color: fill ? this.fillStyle : this.strokeStyle,
            lineWidth: this.lineWidth,
        }));
        return this;
    }

    // Draw a filled circle.
    fillCircle(x, y, r) {
        return this.circle(x, y, r, true);
    }

    // Draw a stroked polyline, optionally closed.
    polyline(points, closed = false) {
        this.ops.push(this._withLayer({ t: 'polyline', points: points.map(p => [p[0], p[1]]), closed, stroke: this.strokeStyle, lineWidth: this.lineWidth }));
        return this;
    }

    // Draw a stroked polygon.
    polygon(points) {
        return this.polyline(points, true);
    }

    // Draw a stroked or filled rectangle from origin and size.
    rect(x, y, w, h, fill = false) {
        this.ops.push(this._withLayer({
            t: 'rect',
            x, y, w, h, fill,
            color: fill ? this.fillStyle : this.strokeStyle,
            lineWidth: this.lineWidth,
        }));
        return this;
    }

    // Draw a filled rectangle from origin and size.
    fillRect(x, y, w, h) {
        return this.rect(x, y, w, h, true);
    }

    // Draw a stroked circular arc.
    arc(x, y, r, a0, a1, ccw = false) {
        const full = Math.abs(Math.abs(a1 - a0) - 2 * Math.PI) < 1e-6;
        if (full) return this.circle(x, y, r);
        this.ops.push(this._withLayer({ t: 'arc', x, y, r, a0, a1, ccw, stroke: this.strokeStyle, lineWidth: this.lineWidth }));
        return this;
    }

    // Draw stroked or filled text.
    text(text, x, y, fill = false) {
        this.ops.push(this._withLayer({
            t: 'text',
            text, x, y, fill,
            color: fill ? this.fillStyle : this.strokeStyle,
            lineWidth: this.lineWidth,
            font: this.font,
            align: this.textAlign,
            baseline: this.textBaseline,
        }));
        return this;
    }

    // Draw filled text.
    fillText(text, x, y) {
        return this.text(text, x, y, true);
    }

    // Replay recorded operations to a real canvas.
    renderTo(canvas, background = null) {
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('VectorCanvas.renderTo: 2D context is not available');
        canvas.width = this.width;
        canvas.height = this.height;

        if (background) {
            ctx.fillStyle = background;
            ctx.fillRect(0, 0, this.width, this.height);
        }

        for (const op of this.ops) {
            switch (op.t) {
                case 'rect':
                    if (op.fill) {
                        ctx.fillStyle = op.color;
                        ctx.fillRect(op.x, op.y, op.w, op.h);
                    } else {
                        ctx.strokeStyle = op.color;
                        ctx.lineWidth = op.lineWidth;
                        ctx.strokeRect(op.x, op.y, op.w, op.h);
                    }
                    break;
                case 'line':
                    ctx.strokeStyle = op.stroke;
                    ctx.lineWidth = op.lineWidth;
                    ctx.beginPath();
                    ctx.moveTo(op.x1, op.y1);
                    ctx.lineTo(op.x2, op.y2);
                    ctx.stroke();
                    break;
                case 'circle':
                    ctx.beginPath();
                    ctx.arc(op.x, op.y, op.r, 0, 2 * Math.PI);
                    if (op.fill) {
                        ctx.fillStyle = op.color;
                        ctx.fill();
                    } else {
                        ctx.strokeStyle = op.color;
                        ctx.lineWidth = op.lineWidth;
                        ctx.stroke();
                    }
                    break;
                case 'arc':
                    ctx.strokeStyle = op.stroke;
                    ctx.lineWidth = op.lineWidth;
                    ctx.beginPath();
                    ctx.arc(op.x, op.y, op.r, op.a0, op.a1, op.ccw);
                    ctx.stroke();
                    break;
                case 'polyline':
                    ctx.strokeStyle = op.stroke;
                    ctx.lineWidth = op.lineWidth;
                    ctx.beginPath();
                    for (let i = 0; i < op.points.length; i++) {
                        const p = op.points[i];
                        if (i) ctx.lineTo(p[0], p[1]);
                        else ctx.moveTo(p[0], p[1]);
                    }
                    if (op.closed) ctx.closePath();
                    ctx.stroke();
                    break;
                case 'text':
                    ctx.font = op.font;
                    ctx.textAlign = op.align;
                    ctx.textBaseline = op.baseline;
                    const lines = this._textLines(op.text);
                    if (op.fill) {
                        ctx.fillStyle = op.color;
                        for (let i = 0; i < lines.length; i++) {
                            ctx.fillText(lines[i], op.x, this._textLineY(op, i, lines.length));
                        }
                    } else {
                        ctx.strokeStyle = op.color;
                        ctx.lineWidth = op.lineWidth;
                        for (let i = 0; i < lines.length; i++) {
                            ctx.strokeText(lines[i], op.x, this._textLineY(op, i, lines.length));
                        }
                    }
                    break;
            }
        }

        return canvas;
    }

    // Export recorded operations as SVG text.
    toSVG(pxPerMm) {
        const W = this.width;
        const H = this.height;
        const fmt = v => (+v).toFixed(2);
        const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const arcPath = op => {
            const x0 = op.x + Math.cos(op.a0) * op.r;
            const y0 = op.y + Math.sin(op.a0) * op.r;
            const x1 = op.x + Math.cos(op.a1) * op.r;
            const y1 = op.y + Math.sin(op.a1) * op.r;
            let sweepAngle = op.ccw ? op.a0 - op.a1 : op.a1 - op.a0;
            while (sweepAngle < 0) sweepAngle += 2 * Math.PI;
            while (sweepAngle > 2 * Math.PI) sweepAngle -= 2 * Math.PI;
            const large = sweepAngle > Math.PI ? 1 : 0;
            const sweep = op.ccw ? 0 : 1;
            return `M ${fmt(x0)} ${fmt(y0)} A ${fmt(op.r)} ${fmt(op.r)} 0 ${large} ${sweep} ${fmt(x1)} ${fmt(y1)}`;
        };

        const out = ['<?xml version="1.0" encoding="UTF-8"?>'];
        out.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(W / pxPerMm)}mm" height="${fmt(H / pxPerMm)}mm" viewBox="0 0 ${fmt(W)} ${fmt(H)}">`);

        let layer = null;
        const setLayer = name => {
            name ||= '';
            if (name === layer) return;
            if (layer) out.push('</g>');
            layer = name;
            if (layer) out.push(`<g id="${esc(layer)}">`);
        };

        for (const op of this.ops) {
            setLayer(op.layer);
            switch (op.t) {
                case 'rect':
                    if (op.fill) out.push(`<rect x="${fmt(op.x)}" y="${fmt(op.y)}" width="${fmt(op.w)}" height="${fmt(op.h)}" fill="${op.color}"/>`);
                    else out.push(`<rect x="${fmt(op.x)}" y="${fmt(op.y)}" width="${fmt(op.w)}" height="${fmt(op.h)}" fill="none" stroke="${op.color}" stroke-width="${fmt(op.lineWidth)}"/>`);
                    break;
                case 'line':
                    out.push(`<line x1="${fmt(op.x1)}" y1="${fmt(op.y1)}" x2="${fmt(op.x2)}" y2="${fmt(op.y2)}" stroke="${op.stroke}" stroke-width="${fmt(op.lineWidth)}"/>`);
                    break;
                case 'circle':
                    if (op.fill) out.push(`<circle cx="${fmt(op.x)}" cy="${fmt(op.y)}" r="${fmt(op.r)}" fill="${op.color}"/>`);
                    else out.push(`<circle cx="${fmt(op.x)}" cy="${fmt(op.y)}" r="${fmt(op.r)}" fill="none" stroke="${op.color}" stroke-width="${fmt(op.lineWidth)}"/>`);
                    break;
                case 'arc':
                    out.push(`<path d="${arcPath(op)}" fill="none" stroke="${op.stroke}" stroke-width="${fmt(op.lineWidth)}"/>`);
                    break;
                case 'polyline': {
                    const points = op.points.map(p => `${fmt(p[0])},${fmt(p[1])}`).join(' ');
                    const tag = op.closed ? 'polygon' : 'polyline';
                    out.push(`<${tag} points="${points}" fill="none" stroke="${op.stroke}" stroke-width="${fmt(op.lineWidth)}"/>`);
                    break;
                }
                case 'text': {
                    const size = this._fontSizePx(op.font);
                    const anchor = op.align === 'center' ? 'middle' : 'start';
                    const baseline = op.baseline === 'middle' ? 'central' : 'auto';
                    const paint = op.fill ? `fill="${op.color}"` : `fill="none" stroke="${op.color}" stroke-width="${fmt(op.lineWidth)}"`;
                    const lines = this._textLines(op.text);
                    const text = lines
                        .map((line, i) => `<tspan x="${fmt(op.x)}" y="${fmt(this._textLineY(op, i, lines.length))}">${esc(line)}</tspan>`)
                        .join('');
                    out.push(`<text font-family="Arial, sans-serif" font-size="${fmt(size)}" ${paint} text-anchor="${anchor}" dominant-baseline="${baseline}">${text}</text>`);
                    break;
                }
            }
        }

        setLayer('');
        out.push('</svg>');
        return out.join('\n');
    }

    // Export recorded operations as DXF R12 text.
    toDXF(pxPerMm) {
        const H = this.height;
        const out = [];
        const put = (code, value) => { out.push(code); out.push(value); };
        const mx = x => (x / pxPerMm).toFixed(4);
        const my = y => ((H - y) / pxPerMm).toFixed(4);
        const ml = v => (v / pxPerMm).toFixed(4);
        const ma = a => ((-a * 180 / Math.PI) % 360 + 360) % 360;
        const textStyle = 'VECTORCANVAS';
        const opLayer = op => op.layer || '0';
        const textHAlign = align => {
            switch (align) {
                case 'center': return 1;
                case 'right':
                case 'end': return 2;
                default: return 0;
            }
        };
        const textVAlign = baseline => {
            switch (baseline) {
                case 'top':
                case 'hanging': return 3;
                case 'middle': return 2;
                case 'bottom':
                case 'ideographic': return 1;
                default: return 0;
            }
        };
        const seg = (layer, x1, y1, x2, y2) => {
            put(0, 'LINE');
            put(8, layer);
            put(62, 256); // BYLAYER
            put(10, mx(x1)); put(20, my(y1));
            put(11, mx(x2)); put(21, my(y2));
        };
        const solid = (layer, points) => {
            put(0, 'SOLID');
            put(8, layer);
            put(62, 256); // BYLAYER
            put(10, mx(points[0][0])); put(20, my(points[0][1]));
            put(11, mx(points[1][0])); put(21, my(points[1][1]));
            put(12, mx(points[2][0])); put(22, my(points[2][1]));
            put(13, mx(points[3][0])); put(23, my(points[3][1]));
        };

        put(0, 'SECTION'); put(2, 'HEADER');
        put(9, '$ACADVER'); put(1, 'AC1009');
        put(9, '$INSUNITS'); put(70, 4); // 4 = millimetres
        put(0, 'ENDSEC');

        put(0, 'SECTION'); put(2, 'TABLES');
        const layers = new Set(['0']);
        for (const name of this.layerColors.keys()) layers.add(name);
        for (const op of this.ops) layers.add(opLayer(op));
        put(0, 'TABLE'); put(2, 'LAYER'); put(70, layers.size);
        const layerDef = (name, color) => {
            put(0, 'LAYER'); put(2, name); put(70, 0); put(62, color); put(6, 'CONTINUOUS');
        };
        for (const name of layers) layerDef(name, this.layerColors.get(name) ?? 7);
        put(0, 'ENDTAB');
        put(0, 'TABLE'); put(2, 'STYLE'); put(70, 1);
        put(0, 'STYLE');
        put(2, textStyle);
        put(70, 0);
        put(40, 0);
        put(41, 1);
        put(50, 0);
        put(71, 0);
        put(42, 2.5);
        put(3, 'txt');
        put(4, '');
        put(0, 'ENDTAB');
        put(0, 'ENDSEC');

        put(0, 'SECTION'); put(2, 'ENTITIES');
        for (const op of this.ops) {
            const layer = opLayer(op);
            switch (op.t) {
                case 'line':
                    seg(layer, op.x1, op.y1, op.x2, op.y2);
                    break;
                case 'circle':
                    if (op.fill) {
                        const steps = 48;
                        for (let i = 0; i < steps; i++) {
                            const a0 = i / steps * 2 * Math.PI;
                            const a1 = (i + 1) / steps * 2 * Math.PI;
                            solid(layer, [
                                [op.x, op.y],
                                [op.x + Math.cos(a0) * op.r, op.y + Math.sin(a0) * op.r],
                                [op.x + Math.cos(a1) * op.r, op.y + Math.sin(a1) * op.r],
                                [op.x + Math.cos(a1) * op.r, op.y + Math.sin(a1) * op.r],
                            ]);
                        }
                        break;
                    }
                    put(0, 'CIRCLE'); put(8, layer);
                    put(62, 256); // BYLAYER
                    put(10, mx(op.x)); put(20, my(op.y)); put(40, ml(op.r));
                    break;
                case 'arc':
                    put(0, 'ARC'); put(8, layer);
                    put(62, 256); // BYLAYER
                    put(10, mx(op.x)); put(20, my(op.y)); put(40, ml(op.r));
                    put(50, ma(op.ccw ? op.a0 : op.a1).toFixed(4));
                    put(51, ma(op.ccw ? op.a1 : op.a0).toFixed(4));
                    break;
                case 'polyline':
                    for (let i = 1; i < op.points.length; i++) {
                        seg(layer, op.points[i - 1][0], op.points[i - 1][1], op.points[i][0], op.points[i][1]);
                    }
                    if (op.closed && op.points.length > 1) {
                        const last = op.points[op.points.length - 1];
                        const first = op.points[0];
                        seg(layer, last[0], last[1], first[0], first[1]);
                    }
                    break;
                case 'rect': {
                    const x0 = op.x, y0 = op.y, x1 = op.x + op.w, y1 = op.y + op.h;
                    if (op.fill) {
                        solid(layer, [[x0, y0], [x1, y0], [x0, y1], [x1, y1]]);
                        break;
                    }
                    seg(layer, x0, y0, x1, y0);
                    seg(layer, x1, y0, x1, y1);
                    seg(layer, x1, y1, x0, y1);
                    seg(layer, x0, y1, x0, y0);
                    break;
                }
                case 'text': {
                    const hpx = this._fontSizePx(op.font);
                    const halign = textHAlign(op.align);
                    const valign = textVAlign(op.baseline);
                    const needsAlignPoint = halign !== 0 || valign !== 0;
                    const lines = this._textLines(op.text);
                    for (let i = 0; i < lines.length; i++) {
                        const y = this._textLineY(op, i, lines.length);
                        put(0, 'TEXT'); put(8, layer);
                        put(62, 256); // BYLAYER
                        put(10, mx(op.x)); put(20, my(y)); put(40, ml(hpx));
                        put(1, lines[i]);
                        put(7, textStyle);
                        if (needsAlignPoint) {
                            put(72, halign);
                            put(73, valign);
                            put(11, mx(op.x)); put(21, my(y));
                        }
                    }
                    break;
                }
            }
        }
        put(0, 'ENDSEC');
        put(0, 'EOF');

        return out.join('\r\n') + '\r\n';
    }
}
