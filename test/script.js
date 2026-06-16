import VectorCanvas from 'https://gyverlibs.github.io/VectorCanvas.js/VectorCanvas.min.js'
// import VectorCanvas from '../VectorCanvas.js';

const SCALE = 1;
const canvas = document.getElementById('canvas');
const vc = new VectorCanvas(760, 460);

function buildScene() {
    vc.reset();

    vc.layer('border');
    vc.setStyle({ stroke: '#111827', lineWidth: 2 });
    vc.rectWH(0, 0, vc.width, vc.height);
    vc.rectWH(12, 12, vc.width - 24, vc.height - 24);

    vc.layer('grid');
    vc.setStyle({ stroke: '#e5e7eb', lineWidth: 1 });
    for (let x = 40; x < vc.width; x += 40) vc.line(x, 40, x, vc.height - 40);
    for (let y = 40; y < vc.height; y += 40) vc.line(40, y, vc.width - 40, y);

    vc.layer('primitives');
    vc.setStyle({ stroke: '#2563eb', fill: '#dbeafe', lineWidth: 4 });
    vc.circle(120, 120, 48);
    vc.fillCircle(120, 120, 20);
    vc.arc(220, 120, 50, Math.PI * 0.15, Math.PI * 1.55);
    vc.line(290, 70, 390, 170);

    vc.setStyle({ stroke: '#16a34a', fill: '#dcfce7', lineWidth: 3 });
    vc.rect(450, 72, 590, 168);
    vc.fillRectWH(620, 78, 80, 80);

    vc.setStyle({ stroke: '#dc2626', lineWidth: 4 });
    vc.polyline([[80, 270], [140, 220], [200, 280], [260, 230], [320, 285]]);

    vc.setStyle({ stroke: '#9333ea', lineWidth: 3 });
    vc.polygon([[390, 285], [450, 220], [530, 250], [510, 330], [420, 340]]);

    vc.layer('state');
    vc.save();
    vc.setStyle({ stroke: '#f97316', fill: '#ffedd5', lineWidth: 5 });
    vc.circle(640, 280, 54);
    vc.fillCircle(640, 280, 24);
    vc.restore();
    vc.circle(640, 280, 72);

    vc.layer('text');
    vc.setStyle({ font: '28px Arial', textAlign: 'center', textBaseline: 'middle', fill: '#111827', stroke: '#111827', lineWidth: 1 });
    vc.fillText('VectorCanvas feature test', vc.width / 2, 32);
    vc.setStyle({ font: '16px Arial', textAlign: 'left', textBaseline: 'alphabetic', fill: '#374151' });
    vc.fillText('line, circle, arc, rect, rectWH, polyline, polygon, text, layers, save/restore', 40, 420);

    vc.renderTo(canvas);
}

function download(data, name, mimeType = 'application/octet-stream') {
    const blob = data instanceof Blob ? data : new Blob([data], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = name;
    link.click();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

document.querySelector('[data-save="png"]').addEventListener('click', () => {
    canvas.toBlob(blob => blob && download(blob, 'VectorCanvas.png', 'image/png'), 'image/png');
});

document.querySelector('[data-save="svg"]').addEventListener('click', () => {
    download(vc.toSVG(SCALE), 'VectorCanvas.svg', 'image/svg+xml');
});

document.querySelector('[data-save="dxf"]').addEventListener('click', () => {
    download(vc.toDXF(SCALE), 'VectorCanvas.dxf', 'application/dxf');
});

buildScene();
