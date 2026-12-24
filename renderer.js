// A depth-buffered studio renderer. The 2D renderer remains available as a fallback.
function createStudioRenderer(gl, faces, materials) {
    const vertexSource = `
        attribute vec3 aPosition;
        attribute vec3 aNormal;
        attribute vec3 aColor;
        attribute float aMaterial;
        uniform float uAngle;
        uniform float uAspect;
        varying vec3 vPosition;
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying vec3 vColor;
        varying float vMaterial;

        void main() {
            float c = cos(uAngle);
            float s = sin(uAngle);
            vec3 p = vec3(aPosition.x * c + aPosition.z * s,
                          aPosition.y,
                         -aPosition.x * s + aPosition.z * c);
            vNormal = vec3(aNormal.x * c + aNormal.z * s,
                           aNormal.y,
                          -aNormal.x * s + aNormal.z * c);
            vPosition = p;
            vLocal = aPosition;
            vColor = aColor;
            vMaterial = aMaterial;
            float pitch = 0.21;
            float y = p.y - 0.65;
            float viewY = y * cos(pitch) - p.z * sin(pitch);
            float viewZ = y * sin(pitch) + p.z * cos(pitch);
            float distance = 8.2 - viewZ;
            float focal = min(uAspect * 2.15, 4.8);
            float near = 0.1;
            float far = 50.0;
            gl_Position = vec4(p.x * focal / uAspect, viewY * focal,
                (far + near) / (far - near) * distance -
                2.0 * far * near / (far - near), distance);
        }`;

    const fragmentSource = `
        precision highp float;
        varying vec3 vPosition;
        varying vec3 vLocal;
        varying vec3 vNormal;
        varying vec3 vColor;
        varying float vMaterial;

        float softbox(vec3 r, vec3 direction, float spread) {
            return pow(max(dot(r, normalize(direction)), 0.0), spread);
        }

        void main() {
            if (vMaterial > 8.5) {
                float d = length(vec2(vLocal.x / 3.15, vLocal.z / 1.48));
                float alpha = (1.0 - smoothstep(0.35, 1.0, d)) * 0.64;
                gl_FragColor = vec4(0.0, 0.0, 0.0, alpha);
                return;
            }
            vec3 eye = normalize(vec3(0.0, 2.35, 8.03) - vPosition);
            vec3 n = normalize(vNormal);
            if (dot(n, eye) < 0.0) n = -n;
            vec3 r = reflect(-eye, n);
            vec3 light = normalize(vec3(-0.4, 0.85, 0.55));
            float diffuse = max(dot(n, light), 0.0);
            float sky = smoothstep(-0.6, 0.9, n.y);
            vec3 base = pow(max(vColor, vec3(0.001)), vec3(2.2));
            vec3 color = base * (0.27 + 0.48 * diffuse + 0.19 * sky);
            float strip = softbox(r, vec3(-0.5, 0.75, 0.35), 18.0);
            float rim = softbox(r, vec3(0.7, 0.48, -0.7), 25.0);
            float overhead = softbox(r, vec3(0.1, 1.0, 0.0), 9.0);
            float fresnel = pow(1.0 - max(dot(n, eye), 0.0), 3.0);
            if (vMaterial < 1.5) {
                color += vec3(0.80, 0.88, 1.0) *
                    (strip * 0.48 + rim * 0.48 + overhead * 0.16 + fresnel * 0.10);
            } else if (vMaterial < 2.5) {
                color += vec3(0.55, 0.73, 0.85) *
                    (strip * 0.55 + rim * 0.32 + overhead * 0.18 + fresnel * 0.18);
            } else if (vMaterial < 3.5) {
                color += vec3(0.85) * (strip * 0.65 + rim * 0.55 + overhead * 0.22);
            } else if (vMaterial > 5.5) {
                color = base * 1.5;
            } else {
                color += vec3(0.15) * (strip + rim) * 0.18;
            }
            gl_FragColor = vec4(pow(max(color, vec3(0.0)), vec3(1.0 / 2.2)), 1.0);
        }`;

    function compile(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            throw new Error(gl.getShaderInfoLog(shader));
        }
        return shader;
    }

    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program));
    }
    gl.useProgram(program);

    function normal(points) {
        const n = [0, 0, 0];
        for (let i = 0; i < points.length; i++) {
            const a = points[i];
            const b = points[(i + 1) % points.length];
            n[0] += (a[1] - b[1]) * (a[2] + b[2]);
            n[1] += (a[2] - b[2]) * (a[0] + b[0]);
            n[2] += (a[0] - b[0]) * (a[1] + b[1]);
        }
        const length = Math.hypot(...n) || 1;
        return n.map(v => v / length);
    }

    const key = p => p.map(v => v.toFixed(5)).join(',');
    const averages = new Map();
    const prepared = faces.map(f => {
        const n = normal(f.points);
        const center = [0, 1, 2].map(i =>
            f.points.reduce((sum, p) => sum + p[i], 0) / f.points.length);
        const smooth = f.color === materials.body || f.color === materials.glass;
        if (smooth && n[0] * center[0] + n[1] * (center[1] - .55) + n[2] * center[2] < 0) {
            for (let i = 0; i < 3; i++) n[i] *= -1;
        }
        if (smooth) {
            for (const p of f.points) {
                const k = (f.color === materials.body ? 'b:' : 'g:') + key(p);
                const sum = averages.get(k) || [0, 0, 0];
                for (let i = 0; i < 3; i++) sum[i] += n[i];
                averages.set(k, sum);
            }
        }
        return { ...f, n, smooth };
    });

    const positions = [];
    const normals = [];
    const colorRefs = [];
    const ids = [];
    function add(p, n, color, id) {
        positions.push(...p);
        normals.push(...n);
        colorRefs.push(color);
        ids.push(id);
    }
    for (const f of prepared) {
        const id = f.glow ? 6 :
            f.color === materials.body || f.color === materials.highlight ? 1 :
            f.color === materials.glass ? 2 :
            f.color === materials.metal || f.color === materials.rotor ? 3 : 4;
        for (let i = 1; i < f.points.length - 1; i++) {
            for (const p of [f.points[0], f.points[i], f.points[i + 1]]) {
                let n = f.n;
                if (f.smooth) {
                    const k = (f.color === materials.body ? 'b:' : 'g:') + key(p);
                    const avg = averages.get(k);
                    const len = Math.hypot(...avg) || 1;
                    n = n.map((v, j) => v * .35 + avg[j] / len * .65);
                }
                add(p, n, f.color, id);
            }
        }
    }
    const meshCount = ids.length;
    const shadow = [[-3.2, .01, -1.5], [3.2, .01, -1.5], [3.2, .01, 1.5], [-3.2, .01, 1.5]];
    for (const i of [0, 1, 2, 0, 2, 3]) add(shadow[i], [0, 1, 0], [0, 0, 0], 9);

    function attribute(name, values, size, dynamic = false) {
        const buffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), dynamic ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
        const location = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(location);
        gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
        return buffer;
    }
    attribute('aPosition', positions, 3);
    attribute('aNormal', normals, 3);
    const colors = () => colorRefs.flatMap(c => c.map(v => v / 255));
    const colorBuffer = attribute('aColor', colors(), 3, true);
    attribute('aMaterial', ids, 1);
    const angleLocation = gl.getUniformLocation(program, 'uAngle');
    const aspectLocation = gl.getUniformLocation(program, 'uAspect');

    return {
        updateColors() {
            gl.bindBuffer(gl.ARRAY_BUFFER, colorBuffer);
            gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(colors()), gl.DYNAMIC_DRAW);
        },
        draw(angle, width, height) {
            if (!width || !height) return;
            gl.viewport(0, 0, width, height);
            gl.clearColor(0, 0, 0, 0);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.useProgram(program);
            gl.uniform1f(angleLocation, angle);
            gl.uniform1f(aspectLocation, width / height);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
            gl.disable(gl.DEPTH_TEST);
            gl.depthMask(false);
            gl.drawArrays(gl.TRIANGLES, meshCount, 6);
            gl.depthMask(true);
            gl.disable(gl.BLEND);
            gl.enable(gl.DEPTH_TEST);
            gl.drawArrays(gl.TRIANGLES, 0, meshCount);
        }
    };
}
