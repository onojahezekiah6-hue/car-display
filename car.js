let canvas = document.querySelector('#car');
let ctx;
let renderer;

let W, H, dpr;
let angle = 0;
let target = 0;

const faces = [];
const rgb = (r, g, b) => [r, g, b];
const body = rgb(245, 112, 25);
const highlight = rgb(255, 151, 48);
const carbon = rgb(27, 30, 32);
const glass = rgb(35, 58, 68);
const rubber = rgb(24, 26, 28);
const metal = rgb(132, 143, 147);
const dark = rgb(39, 43, 44);
const seam = rgb(85, 43, 24);
const brake = rgb(240, 72, 35);
const rotor = rgb(91, 95, 96);

// Paint finishes used by the color picker.
const finishes = [
    ['Arancio Orange', '#f57019'],
    ['Sunset Orange', '#ff8b25'],
    ['Burnt Orange', '#b64b1c'],
    ['Copper', '#b87333'],
    ['Rosso Red', '#c8102e'],
    ['Scarlet', '#ff2400'],
    ['Crimson', '#a20d32'],
    ['Burgundy', '#661c32'],
    ['Coral', '#ff6f61'],
    ['Racing Red', '#e52b21'],
    ['Sunshine Yellow', '#ffd52a'],
    ['Lemon', '#f4ed44'],
    ['Champagne', '#e5c895'],
    ['Gold', '#c99b32'],
    ['Lime', '#b5eb24'],
    ['Acid Green', '#79e329'],
    ['Emerald', '#008b62'],
    ['Forest Green', '#23543c'],
    ['Olive', '#808641'],
    ['Mint', '#70dcb4'],
    ['Turquoise', '#28c9c1'],
    ['Teal', '#087e8b'],
    ['Ice Blue', '#9edcf5'],
    ['Sky Blue', '#55b7ef'],
    ['Cobalt', '#2455d6'],
    ['Electric Blue', '#1649ff'],
    ['Royal Blue', '#26409b'],
    ['Navy', '#152746'],
    ['Midnight Blue', '#101c35'],
    ['Steel Blue', '#557b96'],
    ['Lavender', '#b8a3ed'],
    ['Lilac', '#c59bd8'],
    ['Violet', '#793dd4'],
    ['Deep Purple', '#482378'],
    ['Plum', '#70365d'],
    ['Magenta', '#d829a2'],
    ['Hot Pink', '#ff3d91'],
    ['Rose', '#d97791'],
    ['Blush', '#f3b9c8'],
    ['Fuchsia', '#f00085'],
    ['Pearl White', '#f1eee5'],
    ['Bright White', '#ffffff'],
    ['Ivory', '#e6ddc6'],
    ['Silver', '#b8c3c7'],
    ['Titanium', '#89939a'],
    ['Graphite', '#53575b'],
    ['Charcoal', '#34383c'],
    ['Onyx Black', '#17191c'],
    ['Sand', '#bc9e78'],
    ['Bronze', '#8e6440']
];

function setPaint(hex) {
    const value = parseInt(hex.slice(1), 16);
    const color = [(value >> 16) & 255, (value >> 8) & 255, value & 255];

    // Faces share these arrays, so changing them updates the paint everywhere.
    for (let i = 0; i < 3; i++) {
        body[i] = color[i];
        highlight[i] = Math.round(color[i] + (255 - color[i]) * .23);
        seam[i] = Math.round(color[i] * .38 + 12);
    }
    if (renderer) renderer.updateColors();
}

function setupPaintPicker() {
    const picker = document.querySelector('#paint-picker');
    const toggle = document.querySelector('#paint-toggle');
    const panel = document.querySelector('#paint-panel');
    const swatches = document.querySelector('#swatches');
    const nameLabel = document.querySelector('#paint-name');
    const preview = document.querySelector('#paint-preview');

    function setOpen(open) {
        panel.hidden = !open;
        toggle.setAttribute('aria-expanded', String(open));
    }

    finishes.forEach(([name, hex], index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'swatch';
        button.style.backgroundColor = hex;
        button.title = name;
        button.setAttribute('aria-label', name);
        button.setAttribute('aria-pressed', String(index === 0));
        button.addEventListener('click', () => {
            swatches.querySelectorAll('button').forEach(swatch => {
                swatch.setAttribute('aria-pressed', String(swatch === button));
            });
            setPaint(hex);
            nameLabel.textContent = name;
            preview.style.backgroundColor = hex;
            canvas.setAttribute('aria-label', name + ' Lamborghini Revuelto-inspired 3D car');
        });
        swatches.appendChild(button);
    });

    toggle.addEventListener('click', () => setOpen(panel.hidden));
    document.addEventListener('click', event => {
        if (!picker.contains(event.target)) {
            setOpen(false);
        }
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !panel.hidden) {
            setOpen(false);
            toggle.focus();
        }
    });
}

function face(points, color, glow = 0) {
    faces.push({ points, color, glow });
}

function topLine(a, b, width, color, glow = 0) {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const length = Math.hypot(dx, dz) || 1;
    const ox = -dz / length * width / 2;
    const oz = dx / length * width / 2;
    face([
        [a[0] + ox, a[1], a[2] + oz],
        [b[0] + ox, b[1], b[2] + oz],
        [b[0] - ox, b[1], b[2] - oz],
        [a[0] - ox, a[1], a[2] - oz]
    ], color, glow);
}

function rearLine(a, b) {
    const x = -2.73;
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const length = Math.hypot(dy, dz) || 1;
    const oy = -dz / length * .018;
    const oz = dy / length * .018;
    face([
        [x, a[1] + oy, a[2] + oz],
        [x, b[1] + oy, b[2] + oz],
        [x, b[1] - oy, b[2] - oz],
        [x, a[1] - oy, a[2] - oz]
    ], [255, 45, 29], 1);
}

// Cross sections: longitudinal position, half width, shoulder height, crown height.
const sections = [
    [-2.68, .86, .69, .78],
    [-2.48, 1.04, .83, .88],
    [-2.12, 1.12, .94, .91],
    [-1.65, 1.13, .99, .92],
    [-1.10, 1.08, .78, .87],
    [-.50, 1.03, .70, .83],
    [.25, 1.02, .69, .81],
    [1.00, 1.08, .80, .80],
    [1.65, 1.12, .99, .74],
    [2.17, 1.06, .78, .61],
    [2.53, .95, .50, .49],
    [2.72, .72, .40, .43]
];

function ring(section) {
    const [x, w, h, c] = section;
    return [
        [x, .23, -w * .8],
        [x, .34, -w],
        [x, h, -w],
        [x, c, -w * .68],
        [x, c + .025, 0],
        [x, c, w * .68],
        [x, h, w],
        [x, .34, w],
        [x, .23, w * .8]
    ];
}

function loft(rings, color) {
    for (let i = 0; i < rings.length - 1; i++) {
        for (let j = 0; j < rings[i].length - 1; j++) {
            face([
                rings[i][j],
                rings[i + 1][j],
                rings[i + 1][j + 1],
                rings[i][j + 1]
            ], color);
        }
    }
    face(rings[0], color);
    face(rings.at(-1), color);
}

// Leave openings in the side panels for the wheels.
const bodyRings = sections.map(ring);
for (let i = 0; i < bodyRings.length - 1; i++) {
    for (let j = 2; j < 6; j++) {
        face([
            bodyRings[i][j], bodyRings[i + 1][j],
            bodyRings[i + 1][j + 1], bodyRings[i][j + 1]
        ], body);
    }
}
face(bodyRings[0], body);
face(bodyRings.at(-1), body);

const axlePositions = [-1.68, 1.64];
const archRadius = .51;
const sideSamples = [...sections.map(s => s[0])];
for (let i = 0; i <= 120; i++) {
    sideSamples.push(-2.68 + 5.40 * i / 120);
}
sideSamples.sort((a, b) => a - b);

function sideBottom(x) {
    let bottom = .23;
    for (const axle of axlePositions) {
        const dx = x - axle;
        if (Math.abs(dx) < archRadius) {
            bottom = Math.max(bottom, .46 + Math.sqrt(archRadius ** 2 - dx ** 2));
        }
    }
    return bottom;
}

for (const side of [-1, 1]) {
    const edge = x => {
        const [, w, shoulder] = sectionAt(x);
        const bottom = Math.min(shoulder, sideBottom(x));
        const lowerWidth = w * (.8 + .2 * Math.min(1, (bottom - .23) / .11));
        return [[x, bottom, side * lowerWidth], [x, shoulder, side * w]];
    };
    for (let i = 0; i < sideSamples.length - 1; i++) {
        const a = edge(sideSamples[i]);
        const b = edge(sideSamples[i + 1]);
        face([a[0], b[0], b[1], a[1]], body);
    }
    // Inner wheel-well liners.
    for (const axle of axlePositions) {
        for (let i = 0; i < 32; i++) {
            const arc = (t, inner) => {
                const x = axle + Math.cos(t) * archRadius;
                const y = .46 + Math.sin(t) * archRadius;
                return [x, y, side * (inner ? .83 : sectionAt(x)[1])];
            };
            const a = i * Math.PI / 32;
            const b = (i + 1) * Math.PI / 32;
            face([arc(a, false), arc(b, false), arc(b, true), arc(a, true)], carbon);
        }
    }
}

// Interpolate the body surface so trim follows the sculpted panels.
function sectionAt(x) {
    for (let i = 0; i < sections.length - 1; i++) {
        const a = sections[i];
        const b = sections[i + 1];
        if (x <= b[0]) {
            const t = Math.max(0, (x - a[0]) / (b[0] - a[0]));
            return a.map((value, j) => value + (b[j] - value) * t);
        }
    }
    return sections.at(-1);
}

function hoodPoint(x, z) {
    const [, width, shoulder, crown] = sectionAt(x);
    const fraction = Math.abs(z) / width;
    let y;
    if (fraction <= .68) {
        y = crown + .025 * (1 - fraction / .68);
    } else {
        y = crown + (shoulder - crown) * (fraction - .68) / .32;
    }
    return [x, y + .012, z];
}

function sideLine(a, b, side, thickness, color) {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const length = Math.hypot(dx, dy) || 1;
    const ox = -dy / length * thickness / 2;
    const oy = dx / length * thickness / 2;
    const point = (x, y) => [x, y, side * (sectionAt(x)[1] + .012)];
    face([
        point(a[0] + ox, a[1] + oy),
        point(b[0] + ox, b[1] + oy),
        point(b[0] - ox, b[1] - oy),
        point(a[0] - ox, a[1] - oy)
    ], color);
}

// Hood shut lines, central crease and small vents.
for (const side of [-1, 1]) {
    const line = [[1.02, .65], [1.65, .63], [2.17, .49], [2.57, .29]];
    for (let i = 0; i < line.length - 1; i++) {
        const [ax, az] = line[i];
        const [bx, bz] = line[i + 1];
        topLine(hoodPoint(ax, side * az), hoodPoint(bx, side * bz), .014, seam);
    }
    for (let i = 0; i < 4; i++) {
        const x = 1.17 + i * .085;
        topLine(hoodPoint(x, side * .72), hoodPoint(x + .025, side * .91), .025, carbon);
    }
}

// Small gold shield on the nose.
face([
    hoodPoint(2.48, -.055), hoodPoint(2.48, .055),
    hoodPoint(2.57, .035), hoodPoint(2.60, 0), hoodPoint(2.57, -.035)
], [222, 177, 69]);

const cabin = [
    [-1.30, .73, .87, .94],
    [-.87, .77, .86, 1.18],
    [-.43, .77, .85, 1.27],
    [.05, .75, .83, 1.28],
    [.45, .71, .81, 1.15],
    [.98, .65, .79, .84]
];

function roof(section) {
    const [x, w, b, t] = section;
    return [
        [x, b, -w],
        [x, t - .05, -w * .76],
        [x, t, -w * .45],
        [x, t, w * .45],
        [x, t - .05, w * .76],
        [x, b, w]
    ];
}

loft(cabin.map(roof), glass);

// Exposed engine bay behind the cockpit.
face([
    [-2.47, .91, -.56], [-1.31, .96, -.55],
    [-1.31, .96, .55], [-2.47, .91, .56]
], carbon);
for (const side of [-1, 1]) {
    face([
        [-2.38, .94, side * .10], [-1.39, 1.00, side * .10],
        [-1.42, .99, side * .40], [-2.38, .93, side * .40]
    ], dark);
    for (let i = 0; i < 6; i++) {
        const x = -2.32 + i * .15;
        topLine(
            [x, .96 + i * .008, side * .12],
            [x + .035, .96 + i * .008, side * .39],
            .055, metal
        );
    }
    // Rear wing supports and blade.
    face([
        [-2.35, .82, side * .57], [-2.48, 1.00, side * .57],
        [-2.37, 1.00, side * .57], [-2.19, .84, side * .57]
    ], carbon);
}
face([
    [-2.65, 1.00, -1.02], [-2.34, 1.03, -.93],
    [-2.34, 1.03, .93], [-2.65, 1.00, 1.02]
], carbon);

// Twin hexagonal exhaust outlets.
for (const center of [-.19, .19]) {
    for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        const b = (i + 1) * Math.PI / 3;
        const edge = (theta, radius) => [
            -2.77, .72 + Math.sin(theta) * radius * .72,
            center + Math.cos(theta) * radius
        ];
        face([edge(a, .16), edge(b, .16), edge(b, .115), edge(a, .115)], metal);
        face([[-2.765, .72, center], edge(a, .115), edge(b, .115)], carbon);
    }
}

// Roof panel and window pillars.
for (let i = 1; i < 3; i++) {
    const a = cabin[i];
    const b = cabin[i + 1];
    face([
        [a[0], a[3] + .012, -a[1] * .45],
        [b[0], b[3] + .012, -b[1] * .45],
        [b[0], b[3] + .012, b[1] * .45],
        [a[0], a[3] + .012, a[1] * .45]
    ], body);
}

for (const s of [-1, 1]) {
    // Door outline and flush handle.
    const door = [[.88, .74], [.75, .39], [-.40, .39], [-.60, .67]];
    for (let i = 0; i < door.length - 1; i++) {
        sideLine(door[i], door[i + 1], s, .015, seam);
    }
    sideLine([-.35, .66], [-.12, .66], s, .035, carbon);
    // Slats inside the side intake.
    for (let i = 0; i < 3; i++) {
        const x = -1.14 + i * .15;
        face([
            [x, .48, s * 1.125], [x + .025, .48, s * 1.125],
            [x + .15, .69, s * 1.105], [x + .12, .69, s * 1.105]
        ], dark);
    }

    face([
        [-.62, .88, s * .78],
        [-.55, 1.23, s * .60],
        [-.47, 1.25, s * .60],
        [-.52, .88, s * .78]
    ], dark);

    // Carbon side sill and the large intake behind the door.
    face([
        [-1.1, .31, s * 1.04],
        [1.18, .31, s * 1.04],
        [.95, .42, s * 1.06],
        [-.96, .43, s * 1.07]
    ], dark);
    face([
        [-1.38, .42, s * 1.12],
        [-.72, .45, s * 1.06],
        [-.39, .72, s * 1.045],
        [-1.09, .81, s * 1.10]
    ], carbon);
    face([
        [-1.39, .42, s * 1.13],
        [-1.06, .82, s * 1.11],
        [-.93, .82, s * 1.10],
        [-1.25, .43, s * 1.13]
    ], highlight);

    // Mirror.
    face([
        [.55, .87, s * .71],
        [.79, .91, s * .91],
        [.74, .97, s * 1.04],
        [.49, .95, s * .99]
    ], body);

    // Recessed angular headlight housing.
    face([
        hoodPoint(1.79, s * .82),
        hoodPoint(1.92, s * 1.02),
        hoodPoint(2.48, s * .88),
        hoodPoint(2.43, s * .62)
    ], carbon);
    // The three branches of the LED signature.
    const lampPoint = (x, z) => {
        const p = hoodPoint(x, s * z);
        p[1] += .014;
        return p;
    };
    topLine(lampPoint(2.39, .76), lampPoint(2.13, .84), .035, [222, 245, 255], 1);
    topLine(lampPoint(2.13, .84), lampPoint(1.89, .83), .035, [222, 245, 255], 1);
    topLine(lampPoint(2.13, .84), lampPoint(1.98, 1.01), .035, [222, 245, 255], 1);

    // Rear Y-shaped light clusters.
    face([
        [-2.70, .72, s * .38],
        [-2.58, .83, s * .99],
        [-2.64, .65, s * 1.01],
        [-2.71, .61, s * .38]
    ], carbon);
    rearLine([0, .68, s * .67], [0, .68, s * .42]);
    rearLine([0, .68, s * .67], [0, .78, s * .91]);
    rearLine([0, .68, s * .67], [0, .64, s * .94]);
    face([
        [2.74, .25, 0],
        [2.72, .25, s * .82],
        [2.64, .42, s * .96],
        [2.74, .39, 0]
    ], carbon);
}

function wheel(x, s) {
    const y = .46;
    const z = s * 1.04;
    const radius = .46;
    const inner = .30;
    const segments = 40;
    const p = (a, rad, zz) => [
        x + Math.cos(a) * rad,
        y + Math.sin(a) * rad,
        zz
    ];

    for (let i = 0; i < segments; i++) {
        const a = i * 2 * Math.PI / segments;
        const b = (i + 1) * 2 * Math.PI / segments;
        face([
            p(a, radius, z - s * .19), p(b, radius, z - s * .19),
            p(b, radius, z + s * .12), p(a, radius, z + s * .12)
        ], rubber);
        face([
            p(a, radius, z + s * .12), p(b, radius, z + s * .12),
            p(b, inner, z + s * .14), p(a, inner, z + s * .14)
        ], rubber);
        face([
            p(a, inner, z + s * .145), p(b, inner, z + s * .145),
            p(b, .265, z + s * .15), p(a, .265, z + s * .15)
        ], metal);
        face([
            [x, y, z + s * .13],
            p(a, .265, z + s * .13),
            p(b, .265, z + s * .13)
        ], dark);
        // Brake disc behind the spokes.
        face([
            p(a, .22, z + s * .137), p(b, .22, z + s * .137),
            p(b, .10, z + s * .137), p(a, .10, z + s * .137)
        ], rotor);
    }

    // Painted brake caliper and drilled disc holes.
    face([
        [x + .15, y - .15, z + s * .145],
        [x + .24, y - .10, z + s * .145],
        [x + .24, y + .10, z + s * .145],
        [x + .15, y + .15, z + s * .145]
    ], brake);
    for (let i = 0; i < 16; i++) {
        const a = i * 2 * Math.PI / 16;
        const cx = x + Math.cos(a) * .185;
        const cy = y + Math.sin(a) * .185;
        const hole = [];
        for (let j = 0; j < 6; j++) {
            const b = j * 2 * Math.PI / 6;
            hole.push([cx + Math.cos(b) * .012, cy + Math.sin(b) * .012, z + s * .142]);
        }
        face(hole, dark);
    }

    for (let i = 0; i < 7; i++) {
        const a = i * 2 * Math.PI / 7;
        face([
            p(a, .055, z + s * .17),
            p(a + .13, .265, z + s * .16),
            p(a + .30, .265, z + s * .16),
            p(a + .5, .055, z + s * .17)
        ], metal);
    }

    for (let i = 0; i < 20; i++) {
        face([
            [x, y, z + s * .18],
            p(i * 2 * Math.PI / 20, .07, z + s * .18),
            p((i + 1) * 2 * Math.PI / 20, .07, z + s * .18)
        ], metal);
    }
    // Five wheel bolts.
    for (let i = 0; i < 5; i++) {
        const a = i * 2 * Math.PI / 5;
        const cx = x + Math.cos(a) * .045;
        const cy = y + Math.sin(a) * .045;
        const bolt = [];
        for (let j = 0; j < 6; j++) {
            const b = j * 2 * Math.PI / 6;
            bolt.push([cx + Math.cos(b) * .012, cy + Math.sin(b) * .012, z + s * .185]);
        }
        face(bolt, dark);
    }
}

for (const x of [-1.68, 1.64]) {
    for (const s of [-1, 1]) {
        wheel(x, s);
    }
}

function rotate(point) {
    const [x, y, z] = point;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [x * c + z * s, y, -x * s + z * c];
}

function project(point) {
    const [x, y, z] = point;
    const k = 8 / (8 - z);
    const scale = Math.min(W / 7.2, H / 3.1);
    return [
        W * .52 + x * scale * k,
        H * .60 - (y - .65) * scale * k + z * scale * .17,
        z
    ];
}

function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const scale = Math.min(W / 7.2, H / 3.1);

    ctx.save();
    ctx.translate(W * .52, H * .76);
    ctx.scale(1, .19);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, scale * 3.1);
    shadow.addColorStop(0, '#000b');
    shadow.addColorStop(.65, '#0006');
    shadow.addColorStop(1, '#0000');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(0, 0, scale * 3.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const polys = faces.map(f => {
        const r = f.points.map(rotate);
        const p = r.map(project);
        const u = r[1].map((v, i) => v - r[0][i]);
        const v = r[2].map((v, i) => v - r[0][i]);
        const n = [
            u[1] * v[2] - u[2] * v[1],
            u[2] * v[0] - u[0] * v[2],
            u[0] * v[1] - u[1] * v[0]
        ];
        const len = Math.hypot(...n) || 1;
        const light = Math.abs((n[0] * -.25 + n[1] * .86 + n[2] * .43) / len);
        const k = f.glow ? 1 : .43 + .64 * light;
        return {
            p,
            z: r.reduce((a, b) => a + b[2], 0) / r.length,
            c: f.color.map(v => Math.min(255, Math.round(v * k)))
        };
    }).sort((a, b) => a.z - b.z);

    for (const f of polys) {
        ctx.beginPath();
        f.p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
        ctx.closePath();
        ctx.fillStyle = 'rgb(' + f.c.join(',') + ')';
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = .65;
        ctx.fill();
        ctx.stroke();
    }
}

function resize() {
    const bounds = canvas.getBoundingClientRect();
    W = bounds.width;
    H = bounds.height;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
}

function scroll() {
    const max = document.documentElement.scrollHeight - innerHeight;
    const t = max > 0 ? Math.min(1, scrollY / max) : 0;
    target = -.48 + t * Math.PI * 2;
    document.querySelector('#angle').textContent = String(Math.round(t * 360)).padStart(3, '0') + '°';
    document.querySelector('#fill').style.width = t * 100 + '%';
    document.querySelectorAll('.chapter').forEach(el => {
        const bounds = el.getBoundingClientRect();
        el.classList.toggle('active', bounds.top < innerHeight * .45 && bounds.bottom > innerHeight * .45);
    });
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function frame() {
    angle = reduced.matches ? target : angle + (target - angle) * .16;
    if (renderer) {
        renderer.draw(angle, canvas.width, canvas.height);
    } else {
        draw();
    }
    requestAnimationFrame(frame);
}

function initializeRenderer() {
    const gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false
    });
    if (gl && typeof createStudioRenderer === 'function') {
        try {
            renderer = createStudioRenderer(gl, faces, { body, highlight, glass, metal, rotor });
            return;
        } catch (error) {
            console.warn('Studio rendering unavailable; using the 2D renderer.', error);
            const replacement = canvas.cloneNode(false);
            canvas.replaceWith(replacement);
            canvas = replacement;
        }
    } else if (gl) {
        const replacement = canvas.cloneNode(false);
        canvas.replaceWith(replacement);
        canvas = replacement;
    }
    ctx = canvas.getContext('2d');
}

initializeRenderer();
addEventListener('resize', () => {
    resize();
    scroll();
});
addEventListener('scroll', scroll, { passive: true });
resize();
scroll();
angle = target;
setupPaintPicker();
frame();
