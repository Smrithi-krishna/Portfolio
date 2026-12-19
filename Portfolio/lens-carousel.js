(() => {
    "use strict";

    const root = document.getElementById("lens");
    if (!root) return;

    const PROJECTS = (window.PORTFOLIO_PROJECTS || []).map((p) => ({
        cat: p.cat === "concept" ? "cyber" : p.cat,
        kicker: p.kicker,
        title: p.title,
        caption: p.caption,
        tags: p.tags || [],
        links: p.links || []
    }));
    const n = PROJECTS.length;
    if (!n) return;

    const canvas = root.querySelector(".clc-canvas");
    const copyEl = root.querySelector(".clc-copy");
    const countEl = root.querySelector(".clc-count");
    const barEl = root.querySelector(".clc-bar > span");
    const fallbackImg = root.querySelector(".clc-fallback");
    const prevBtn = root.querySelector('[data-dir="-1"]');
    const nextBtn = root.querySelector('[data-dir="1"]');
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const bend = 0.55;

    const PALETTES = {
        web: ["#2d4637", "#5F7A65"],
        uiux: ["#7d4f33", "#D4A373"],
        cyber: ["#1c2a3a", "#3f6e8c"],
        ai: ["#3a3262", "#7c6aa8"]
    };

    const CAT_LABEL = {
        web: "Web Development",
        uiux: "Design",
        cyber: "Cybersecurity",
        ai: "AI"
    };

    /* ---------- Motion maths (same as the original component) ---------- */

    const wrap = (i, m) => (m > 0 ? ((i % m) + m) % m : 0);

    const offsetOf = (i, pos, m) => {
        if (m <= 0) return 0;
        return wrap(i - pos + m / 2, m) - m / 2;
    };

    const restFor = (pos, velocity, max = 3) =>
        Math.round(pos + Math.max(-max, Math.min(max, velocity * 0.18)));

    const springStep = (pos, vel, target, dt, omega = 11) => {
        const a = (target - pos) * omega * omega - vel * 2 * omega;
        const v = vel + a * dt;
        return [pos + v * dt, v];
    };

    const cardSize = (w, h) => {
        const cw = Math.min(w < 640 ? w * 0.56 : w * 0.22, h * 0.34);
        return [Math.round(cw), Math.round(cw * 1.25)];
    };

    const pad2 = (k) => (k < 10 ? "0" + k : String(k));

    /* ---------- Shaders (verbatim from the component) ---------- */

    const VERT =
        "attribute vec2 aPos;" +
        "uniform vec2 uRes;uniform vec2 uSize;uniform float uX;uniform float uBend;uniform float uVel;uniform float uIntro;uniform float uLift;" +
        "varying vec2 vUv;varying float vX;" +
        "void main(){" +
        "vec2 p=vec2(uX+(aPos.x-.5)*uSize.x,(aPos.y-.5)*uSize.y);" +
        "p.y-=(1.-uIntro)*uSize.y*.9;" +
        "vec2 n=p/(uRes*.5);" +
        "float x=clamp(n.x,-1.4,1.4);" +
        "n.y*=1.+uBend*x*x;" +
        "n.y+=uVel*.05*sin(aPos.x*3.14159)*(aPos.y-.5);" +
        "n.x*=1.-.06*uBend*x*x;n.y+=uLift;" +
        "vUv=aPos;vX=x;" +
        "gl_Position=vec4(n,0.,1.);}";

    const FRAG =
        "precision highp float;" +
        "uniform sampler2D uTex;uniform vec2 uSize;uniform float uAspect;uniform float uVel;uniform float uIntro;uniform float uShift;uniform float uReady;" +
        "varying vec2 vUv;varying float vX;" +
        "float box(vec2 q,vec2 b,float r){vec2 d=abs(q)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}" +
        "void main(){" +
        "float a=uSize.x/uSize.y;vec2 uv=vUv-.5;" +
        "if(uAspect>a)uv.x*=a/uAspect;else uv.y*=uAspect/a;" +
        "uv=uv/1.12+.5;uv.x+=uShift;" +
        "float ca=(.0012+.0045*vX*vX)*(1.+abs(uVel)*1.2);" +
        "vec3 c=vec3(texture2D(uTex,uv+vec2(ca,0.)).r,texture2D(uTex,uv).g,texture2D(uTex,uv-vec2(ca,0.)).b);" +
        "c=mix(vec3(.11,.11,.12),c,uReady);" +
        "c*=1.-.42*min(1.,vX*vX);" +
        "float d=box((vUv-.5)*uSize,uSize*.5,14.);" +
        "float rim=smoothstep(-5.,0.,d);" +
        "c+=rim*.10;" +
        "c+=.07*smoothstep(.55,1.,vUv.y)*(1.-abs(vX));" +
        "float al=smoothstep(.75,-.75,d)*uIntro;" +
        "gl_FragColor=vec4(c*al,al);}";

    /* ---------- Card artwork: each project becomes a texture ---------- */

    const wrapLines = (ctx, text, maxW) => {
        const words = String(text).split(/\s+/);
        const lines = [];
        let line = "";
        for (const w of words) {
            const test = line ? line + " " + w : w;
            if (ctx.measureText(test).width > maxW && line) {
                lines.push(line);
                line = w;
            } else {
                line = test;
            }
        }
        if (line) lines.push(line);
        return lines;
    };

    const makeCard = (p, i) => {
        const c = document.createElement("canvas");
        c.width = 512;
        c.height = 640;
        const x = c.getContext("2d");
        const pal = PALETTES[p.cat] || PALETTES.web;

        const g = x.createLinearGradient(0, 0, 0, 640);
        g.addColorStop(0, pal[0]);
        g.addColorStop(1, pal[1]);
        x.fillStyle = g;
        x.fillRect(0, 0, 512, 640);

        const glow = x.createRadialGradient(390, 170, 8, 390, 170, 320);
        glow.addColorStop(0, "rgba(255,255,255,0.30)");
        glow.addColorStop(1, "rgba(255,255,255,0)");
        x.fillStyle = glow;
        x.fillRect(0, 0, 512, 640);

        x.strokeStyle = "rgba(255,255,255,0.16)";
        x.lineWidth = 1.25;
        for (let r = 56; r <= 320; r += 44) {
            x.beginPath();
            x.arc(390, 170, r, 0, Math.PI * 2);
            x.stroke();
        }

        x.fillStyle = "#ffffff";
        x.font = "500 22px ui-sans-serif, system-ui, sans-serif";
        x.fillText(pad2(i + 1), 40, 66);

        x.globalAlpha = 0.8;
        x.font = "500 15px ui-sans-serif, system-ui, sans-serif";
        x.fillText((CAT_LABEL[p.cat] || "Project").toUpperCase(), 40, 96);

        x.globalAlpha = 0.85;
        x.font = "500 19px ui-sans-serif, system-ui, sans-serif";
        wrapLines(x, p.tags.join("  ·  "), 432)
            .slice(0, 2)
            .forEach((ln, k) => x.fillText(ln, 40, 140 + k * 28));

        x.globalAlpha = 1;
        x.fillStyle = "#fbf6ee";
        x.font = '400 56px Georgia, "Times New Roman", serif';
        const titleLines = wrapLines(x, p.title, 432).slice(0, 4);
        titleLines.forEach((ln, k) => {
            x.fillText(ln, 40, 600 - (titleLines.length - 1 - k) * 64);
        });

        return c;
    };

    const cards = PROJECTS.map(makeCard);

    /* ---------- Copy block (title letters rise in) ---------- */

    const el = (tag, cls, text) => {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text != null) e.textContent = text;
        return e;
    };

    const renderCopy = (idx, shown) => {
        const p = PROJECTS[idx];
        copyEl.className = "clc-copy";
        copyEl.textContent = "";

        if (p.kicker) copyEl.appendChild(el("span", "clc-kicker", p.kicker));

        const h = el("h2", "clc-title");
        const line = el("span", "clc-line");
        let j = 0;
        p.title.split(" ").forEach((word, w, all) => {
            const ws = el("span");
            ws.style.display = "inline-block";
            ws.style.whiteSpace = "nowrap";
            for (const ch of word) {
                const c = el("span", "clc-ch", ch);
                c.style.transitionDelay = 60 + j * 24 + "ms";
                ws.appendChild(c);
                j++;
            }
            line.appendChild(ws);
            if (w < all.length - 1) {
                line.appendChild(document.createTextNode(" "));
                j++;
            }
        });
        h.appendChild(line);
        copyEl.appendChild(h);

        if (p.caption) copyEl.appendChild(el("span", "clc-cap", p.caption));

        if (p.links && p.links.length) {
            const box = el("div", "clc-links");
            p.links.forEach((l) => {
                const a = el("a", null, l.label);
                a.href = l.url;
                a.target = "_blank";
                a.rel = "noopener noreferrer";
                box.appendChild(a);
            });
            copyEl.appendChild(box);
        }

        if (shown) {
            requestAnimationFrame(() =>
                requestAnimationFrame(() => copyEl.classList.add("clc-in"))
            );
        }
    };

    /* ---------- State shared by the WebGL and fallback paths ---------- */

    let active = -1;
    let usingGL = false;
    let shown = false;

    const setActive = (idx) => {
        active = idx;
        renderCopy(idx, shown);
        countEl.innerHTML = pad2(idx + 1) + " <i>/ " + pad2(n) + "</i>";
        barEl.style.transform = "scaleX(" + (idx + 1) / n + ")";
        if (!usingGL && fallbackImg) {
            fallbackImg.src = cards[idx].toDataURL("image/png");
            fallbackImg.alt = PROJECTS[idx].title;
        }
    };

    /* ---------- WebGL ---------- */

    let gl = null;
    let mesh = null;
    const u = {};
    let texs = [];

    const shader = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        return s;
    };

    /** A (segX × segY) grid of quads as triangles, positions 0..1. */
    const grid = (segX, segY) => {
        const out = [];
        for (let y = 0; y < segY; y++) {
            for (let x = 0; x < segX; x++) {
                const x0 = x / segX, x1 = (x + 1) / segX;
                const y0 = y / segY, y1 = (y + 1) / segY;
                out.push(x0, y0, x1, y0, x0, y1, x0, y1, x1, y0, x1, y1);
            }
        }
        return new Float32Array(out);
    };

    const initGL = () => {
        gl =
            canvas.getContext("webgl", { premultipliedAlpha: true, antialias: true, alpha: true }) ||
            canvas.getContext("experimental-webgl", { premultipliedAlpha: true, antialias: true, alpha: true });
        if (!gl) return false;

        const prog = gl.createProgram();
        gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT));
        gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            console.warn("lens carousel: " + gl.getProgramInfoLog(prog));
            return false;
        }
        gl.useProgram(prog);

        mesh = grid(36, 12);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(prog, "aPos");
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        ["uRes", "uSize", "uX", "uBend", "uVel", "uIntro", "uTex", "uAspect", "uShift", "uReady", "uLift"]
            .forEach((k) => (u[k] = gl.getUniformLocation(prog, k)));

        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);

        texs = cards.map((cv) => {
            const t = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv);
            [
                [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
                [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
                [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
                [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
            ].forEach(([p, v]) => gl.texParameteri(gl.TEXTURE_2D, p, v));
            return { t, aspect: cv.width / cv.height };
        });

        return true;
    };

    // Stage metrics, measured on resize only; the frame loop reads these.
    let W = 1, H = 1, dpr = 1, cw = 1, ch = 1, gap = 1;
    let pos = 0, vel = 0, target = 0;
    let intro = reduced.matches ? 1 : 0;
    let introStart = -1;
    let dragging = false, dragX = 0, dragPos = 0, lastX = 0, lastT = 0, flick = 0;
    let raf = 0, last = 0, visible = true, current = 0;

    const resize = (w, h) => {
        W = Math.max(1, w);
        H = Math.max(1, h);
        dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        [cw, ch] = cardSize(W, H);
        gap = cw * 0.14;
        if (gl) gl.viewport(0, 0, canvas.width, canvas.height);
        kick();
    };

    const draw = () => {
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(u.uRes, W, H);
        gl.uniform2f(u.uSize, cw, ch);
        gl.uniform1f(u.uBend, bend);
        gl.uniform1f(u.uVel, reduced.matches ? 0 : Math.max(-1, Math.min(1, vel * 0.12)));
        gl.uniform1f(u.uLift, W < 640 ? 0.3 : 0.15);

        const step = cw + gap;
        for (let i = 0; i < n; i++) {
            const d = offsetOf(i, pos, n);
            const x = d * step;
            if (Math.abs(x) > W * 0.5 + step * 1.5) continue;
            const order = Math.abs(d);
            const t = Math.max(0, Math.min(1, (intro - order * 0.12) / 0.6));
            const e = 1 - Math.pow(1 - t, 3);
            gl.bindTexture(gl.TEXTURE_2D, texs[i].t);
            gl.uniform1f(u.uX, x);
            gl.uniform1f(u.uIntro, e);
            gl.uniform1f(u.uAspect, texs[i].aspect);
            gl.uniform1f(u.uReady, 1);
            gl.uniform1f(u.uShift, Math.max(-0.05, Math.min(0.05, -d * 0.035)));
            gl.drawArrays(gl.TRIANGLES, 0, mesh.length / 2);
        }
    };

    const onIndex = (idx) => {
        if (idx !== active) setActive(idx);
    };

    const frame = (now) => {
        raf = 0;
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
        last = now;

        if (intro < 1) {
            if (introStart < 0) introStart = now;
            intro = Math.min(1.5, (now - introStart) / 1100);
            if (intro >= 1.5) intro = 1;
        }

        if (!dragging) {
            if (reduced.matches) {
                pos = target;
                vel = 0;
            } else {
                const r = springStep(pos, vel, target, dt);
                pos = r[0];
                vel = r[1];
            }
        }

        onIndex(wrap(Math.round(pos), n));
        draw();

        const settled =
            !dragging &&
            Math.abs(target - pos) < 0.0005 &&
            Math.abs(vel) < 0.001 &&
            (intro >= 1 || reduced.matches);

        if (settled) {
            pos = target;
            draw();
            last = 0;
        } else if (visible) {
            raf = requestAnimationFrame(frame);
        }
    };

    const kick = () => {
        if (usingGL && !raf && visible) raf = requestAnimationFrame(frame);
    };

    const go = (dir) => {
        target = Math.round(target) + dir;
        if (usingGL) {
            kick();
        } else {
            pos = target;
            onIndex(wrap(target, n));
        }
    };

    /* ---------- Input ---------- */

    canvas.addEventListener("pointerdown", (e) => {
        if (!usingGL || e.button !== 0) return;
        dragging = true;
        dragX = lastX = e.clientX;
        lastT = e.timeStamp;
        dragPos = pos;
        flick = 0;
        canvas.setPointerCapture(e.pointerId);
        kick();
    });

    canvas.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const step = cw + gap;
        pos = dragPos - (e.clientX - dragX) / step;
        const dts = Math.max(1, e.timeStamp - lastT) / 1000;
        flick = flick * 0.6 + (-(e.clientX - lastX) / step / dts) * 0.4;
        vel = flick;
        lastX = e.clientX;
        lastT = e.timeStamp;
        kick();
    });

    const endDrag = () => {
        if (!dragging) return;
        dragging = false;
        target = restFor(pos, flick);
        vel = flick;
        kick();
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    root.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight") go(1);
        else if (e.key === "ArrowLeft") go(-1);
        else return;
        e.preventDefault();
    });

    if (prevBtn) prevBtn.addEventListener("click", () => go(-1));
    if (nextBtn) nextBtn.addEventListener("click", () => go(1));

    reduced.addEventListener("change", kick);

    /* ---------- Start ---------- */

    usingGL = initGL();
    if (!usingGL) root.classList.add("no-gl");

    setActive(0);

    new ResizeObserver((entries) => {
        const r = entries[0].contentRect;
        if (r.width > 0 && r.height > 0) {
            resize(r.width, r.height);
        }
    }).observe(root);

    new IntersectionObserver((entries) => {
        visible = entries[0].isIntersecting;
        if (visible && !shown) {
            shown = true;
            renderCopy(active, true);
        }
        kick();
    }, { threshold: 0.15 }).observe(root);

    window.portfolioCarousel = {
        jumpTo(index) {
            const safe = wrap(Number(index) || 0, n);
            target = safe;
            pos = safe;
            vel = 0;
            shown = true;
            const rect = root.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                resize(rect.width, rect.height);
            }
            setActive(safe);
            kick();
        },
        refresh() {
            const rect = root.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
                shown = true;
                resize(rect.width, rect.height);
                renderCopy(active < 0 ? 0 : active, true);
            }
        }
    };
})();
