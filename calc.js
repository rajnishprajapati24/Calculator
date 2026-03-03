/* ══════════════════════════════════════════
   CAPTAIN AMERICA PRO CALCULATOR — calc.js
   ══════════════════════════════════════════ */

/* ─── ENERGY / EXPLOSION ─── */
let energy = 0;
const efill = document.getElementById('efill');
const epct = document.getElementById('epct');

function addEnergy(v) {
    energy = Math.min(100, energy + v);
    efill.style.width = energy + '%';
    epct.textContent = Math.round(energy) + '%';
    if (energy >= 100) triggerDestruction();
}
function resetEnergy() {
    energy = 0; efill.style.width = '0%'; epct.textContent = '0%';
}

function triggerDestruction() {
    resetEnergy();
    const card = document.getElementById('card');

    /* 1 — White flash */
    const bf = document.getElementById('big-flash');
    bf.classList.remove('boom'); void bf.offsetWidth; bf.classList.add('boom');

    /* 2 — Shockwave rings */
    ['r1', 'r2', 'r3', 'r4'].forEach(cls => {
        const r = document.createElement('div');
        r.className = 'shockwave ' + cls;
        r.style.left = '50%'; r.style.top = '50%';
        document.body.appendChild(r);
        r.addEventListener('animationend', () => r.remove());
    });

    /* 3 — Capture card snapshot as shard (CSS visual trick) */
    const shards = [
        { tx: '-300px', ty: '-200px', r: '-40deg' },
        { tx: '350px', ty: '-150px', r: '35deg' },
        { tx: '-250px', ty: '250px', r: '-55deg' },
        { tx: '300px', ty: '280px', r: '60deg' },
        { tx: '0px', ty: '-350px', r: '15deg' },
        { tx: '0px', ty: '350px', r: '-20deg' },
        { tx: '-400px', ty: '50px', r: '-70deg' },
        { tx: '400px', ty: '80px', r: '75deg' },
    ];

    /* Hide card contents temporarily, erupt shards */
    card.style.opacity = '0';

    shards.forEach((s, i) => {
        const shard = document.createElement('div');
        shard.className = 'shard';
        shard.style.cssText = `
      --tx:${s.tx}; --ty:${s.ty}; --r:${s.r};
      background: linear-gradient(${135 + i * 20}deg, #040d20, #1565c0, #c62828);
      border: 1px solid rgba(66,165,245,.4);
      border-radius: ${6 + i * 3}px;
      clip-path: polygon(${10 + i * 5}% 0%, 100% ${5 + i * 8}%, ${85 - i * 4}% 100%, 0% ${90 - i * 6}%);
      animation-delay: ${i * 0.04}s;
    `;
        document.body.appendChild(shard);
        shard.addEventListener('animationend', () => shard.remove());
    });

    /* 4 — Massive particle burst */
    spawnBurst(400);

    /* 5 — 0.7s screen quake */
    const app = document.querySelector('.app');
    app.classList.remove('quaking'); void app.offsetWidth; app.classList.add('quaking');
    app.addEventListener('animationend', () => app.classList.remove('quaking'), { once: true });

    /* 6 — Rebuild card after 1.2s */
    setTimeout(() => {
        card.style.transition = 'none';
        card.style.transform = 'scale(0.05) rotate(-8deg)';
        card.style.opacity = '1';
        void card.offsetWidth;
        card.style.transition = '';
        card.classList.add('rebuilding');
        card.addEventListener('animationend', () => {
            card.classList.remove('rebuilding');
            card.style.transform = '';
        }, { once: true });
    }, 1200);
}

/* ─── TABS ─── */
function switchTab(id) {
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('p-' + id).classList.add('active');
    event.currentTarget.classList.add('active');
    addEnergy(3);
}

/* ─── RIPPLE ─── */
document.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const r = document.createElement('span');
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    r.className = 'ripple';
    r.style.cssText = `width:${size}px;height:${size}px;
    left:${e.clientX - rect.left - size / 2}px;
    top:${e.clientY - rect.top - size / 2}px;
    background:rgba(66,165,245,.3)`;
    btn.appendChild(r);
    r.addEventListener('animationend', () => r.remove());
});

/* ─── BASIC CALCULATOR ─── */
let cur = '0', stored = null, op = null, waiting = false, exprStr = '';
const dispEl = document.getElementById('disp');
const exprEl = document.getElementById('expr');
const history = [];

function setDisp(v, err = false) {
    dispEl.textContent = v;
    dispEl.className = 'result' + (err ? ' err' : '');
    if (!err) { dispEl.classList.remove('flash'); void dispEl.offsetWidth; dispEl.classList.add('flash'); }
}
function setExpr(v) { exprEl.textContent = v; }

function fmt(n) {
    const x = parseFloat(n);
    if (isNaN(x)) return n;
    if (Math.abs(x) >= 1e13) return x.toExponential(4);
    if (String(n).includes('.')) {
        const dec = String(n).split('.')[1];
        if (dec && dec.length > 8) return parseFloat(x.toFixed(8)).toString();
    }
    return String(n);
}

function calcCore(a, b, oper) {
    if (oper === '+') return a + b;
    if (oper === '-') return a - b;
    if (oper === '*') return a * b;
    if (oper === '/') { if (b === 0) return null; return a / b; }
    if (oper === '^') return Math.pow(a, b);
}

function pushHistory(expr, result) {
    history.unshift({ expr, result });
    if (history.length > 20) history.pop();
    renderHistory();
}

function ca(val) {
    addEnergy(val === '=' ? 15 : val.match(/\d/) ? 2 : 6);

    if (val === 'AC') { cur = '0'; stored = null; op = null; waiting = false; exprStr = ''; setDisp('0'); setExpr(''); return; }
    if (val === '+/-') { cur = String(-parseFloat(cur)); setDisp(fmt(cur)); return; }
    if (val === '%') { cur = String(parseFloat(cur) / 100); setDisp(fmt(cur)); return; }

    if (['+', '-', '*', '/'].includes(val)) {
        if (op && !waiting) {
            const res = calcCore(parseFloat(stored), parseFloat(cur), op);
            if (res === null) { showErr(); return; }
            stored = String(res); cur = stored; setDisp(fmt(stored));
        } else { stored = cur; }
        op = val; waiting = true;
        const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[val];
        exprStr = fmt(stored) + ' ' + sym;
        setExpr(exprStr); return;
    }

    if (val === '=') {
        if (op && stored !== null) {
            const sym = { '+': '+', '-': '−', '*': '×', '/': '÷' }[op];
            const full = fmt(stored) + ' ' + sym + ' ' + fmt(cur) + ' =';
            const res = calcCore(parseFloat(stored), parseFloat(cur), op);
            if (res === null) { showErr(); return; }
            pushHistory(full, fmt(res));
            setExpr(full); cur = String(res); setDisp(fmt(cur));
            stored = null; op = null; waiting = false;
        }
        return;
    }
    if (val === '.') {
        if (waiting) { cur = '0.'; waiting = false; setDisp('0.'); return; }
        if (!cur.includes('.')) cur += '.';
        setDisp(cur); return;
    }
    if (waiting) { cur = val; waiting = false; }
    else { cur = cur === '0' ? val : cur + val; if (cur.length > 12) cur = cur.slice(0, 12); }
    setDisp(fmt(cur));
}

function showErr() {
    setDisp('⚡ SHIELD DOWN', true);
    setExpr('⚠ DIVISION BY ZERO');
    cur = '0'; stored = null; op = null; waiting = false;
    setTimeout(() => { setDisp('0'); setExpr(''); }, 1800);
}

/* ─── SCIENTIFIC CALCULATOR ─── */
let snum = '0', sstored = null, sop = null, swaiting = false;
const sdisp = document.getElementById('sci-disp');
const sexpr = document.getElementById('sci-expr');

function setSDisp(v, err = false) {
    sdisp.textContent = v;
    sdisp.className = 'result' + (err ? ' err' : '');
    if (!err) { sdisp.classList.remove('flash'); void sdisp.offsetWidth; sdisp.classList.add('flash'); }
}

function sciOp(fn) {
    const n = parseFloat(snum);
    let res;
    try {
        if (fn === 'sin') res = Math.sin(n * Math.PI / 180);
        else if (fn === 'cos') res = Math.cos(n * Math.PI / 180);
        else if (fn === 'tan') res = Math.tan(n * Math.PI / 180);
        else if (fn === 'log') res = Math.log10(n);
        else if (fn === 'ln') res = Math.log(n);
        else if (fn === 'sqrt') { if (n < 0) { setSDisp('ERROR', true); return; } res = Math.sqrt(n); }
        else if (fn === 'sq') res = n * n;
        else if (fn === 'inv') { if (n === 0) { setSDisp('ERROR', true); return; } res = 1 / n; }
        else if (fn === 'pi') { snum = String(Math.PI); setSDisp(fmt(snum)); return; }
        else if (fn === 'e') { snum = String(Math.E); setSDisp(fmt(snum)); return; }
        if (!isFinite(res) || isNaN(res)) { setSDisp('ERROR', true); return; }
        sexpr.textContent = fn + '(' + fmt(snum) + ')';
        snum = String(parseFloat(res.toFixed(10)));
        setSDisp(fmt(snum));
        addEnergy(5);
    } catch (e) { setSDisp('ERROR', true); }
}

function sca(val) {
    addEnergy(val === '=' ? 15 : val.match(/\d/) ? 2 : 6);
    if (val === 'AC') { snum = '0'; sstored = null; sop = null; swaiting = false; setSDisp('0'); sexpr.textContent = ''; return; }
    if (val === 'BS') { snum = snum.length > 1 ? snum.slice(0, -1) : '0'; setSDisp(fmt(snum)); return; }
    if (val === '+/-') { snum = String(-parseFloat(snum)); setSDisp(fmt(snum)); return; }
    if (val === '%') { snum = String(parseFloat(snum) / 100); setSDisp(fmt(snum)); return; }

    if (['+', '-', '*', '/', '^'].includes(val)) {
        if (sop && !swaiting) {
            const r = calcCore(parseFloat(sstored), parseFloat(snum), sop);
            if (r === null) { setSDisp('ERROR', true); return; }
            sstored = String(r); snum = sstored; setSDisp(fmt(sstored));
        } else { sstored = snum; }
        sop = val; swaiting = true;
        const sym = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': 'ˆ' }[val];
        sexpr.textContent = fmt(sstored) + ' ' + sym; return;
    }

    if (val === '=') {
        if (sop && sstored !== null) {
            const sym = { '+': '+', '-': '−', '*': '×', '/': '÷', '^': 'ˆ' }[sop];
            const r = calcCore(parseFloat(sstored), parseFloat(snum), sop);
            if (r === null) { setSDisp('ERROR', true); return; }
            pushHistory(fmt(sstored) + ' ' + sym + ' ' + fmt(snum) + ' =', fmt(r));
            sexpr.textContent = fmt(sstored) + ' ' + sym + ' ' + fmt(snum) + ' =';
            snum = String(r); setSDisp(fmt(snum)); sstored = null; sop = null; swaiting = false;
        }
        return;
    }
    if (val === '.') {
        if (swaiting) { snum = '0.'; swaiting = false; setSDisp('0.'); return; }
        if (!snum.includes('.')) snum += '.';
        setSDisp(snum); return;
    }
    if (swaiting) { snum = val; swaiting = false; }
    else { snum = snum === '0' ? val : snum + val; if (snum.length > 12) snum = snum.slice(0, 12); }
    setSDisp(fmt(snum));
}

/* ─── CURRENCY CONVERTER ─── */
// Rates relative to USD (approximate)
const RATES = {
    USD: 1, EUR: 0.92, GBP: 0.79, INR: 83.1, JPY: 149.5,
    CAD: 1.36, AUD: 1.54, CNY: 7.24, AED: 3.67, SGD: 1.34,
    CHF: 0.90, MXN: 17.1, BRL: 4.97
};
const SYM = {
    USD: '$', EUR: '€', GBP: '£', INR: '₹', JPY: '¥', CAD: 'C$',
    AUD: 'A$', CNY: '¥', AED: 'د.إ', SGD: 'S$', CHF: 'Fr', MXN: '$', BRL: 'R$'
};

function convertCurr() {
    const amt = parseFloat(document.getElementById('curr-amount').value) || 0;
    const from = document.getElementById('curr-from').value;
    const to = document.getElementById('curr-to').value;
    const usd = amt / RATES[from];
    const res = usd * RATES[to];
    const rDiv = document.getElementById('curr-result');
    document.getElementById('curr-rval').textContent = SYM[to] + res.toFixed(2);
    document.getElementById('curr-rlbl').textContent =
        amt.toFixed(2) + ' ' + from + ' → ' + res.toFixed(4) + ' ' + to;
    rDiv.style.display = 'block';
    addEnergy(10);
    pushHistory(amt + ' ' + from + ' → ' + to, SYM[to] + res.toFixed(2));
}

/* ─── MEASUREMENT CONVERTER ─── */
const MEAS = {
    length: {
        units: ['mm', 'cm', 'm', 'km', 'inch', 'ft', 'yd', 'mile'],
        toBase: { mm: 1, cm: 10, m: 1000, km: 1e6, inch: 25.4, ft: 304.8, yd: 914.4, mile: 1609344 },
    },
    weight: {
        units: ['mg', 'g', 'kg', 'tonne', 'oz', 'lb', 'stone'],
        toBase: { mg: 1, g: 1000, kg: 1e6, tonne: 1e9, oz: 28349.5, lb: 453592, stone: 6350293 },
    },
    temp: {
        units: ['°C', '°F', 'K'],
        toBase: null, // special
    },
    speed: {
        units: ['m/s', 'km/h', 'mph', 'knot', 'ft/s'],
        toBase: { 'm/s': 1, 'km/h': 0.27778, 'mph': 0.44704, 'knot': 0.51444, 'ft/s': 0.3048 },
    },
    volume: {
        units: ['mL', 'L', 'm³', 'tsp', 'tbsp', 'cup', 'pint', 'quart', 'gallon'],
        toBase: { mL: 1, L: 1000, 'm³': 1e6, tsp: 4.929, tbsp: 14.787, cup: 236.588, pint: 473.176, quart: 946.353, gallon: 3785.41 },
    }
};

let measType = 'length';

function setMeasType(t, btn) {
    measType = t;
    document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const info = MEAS[t];
    const fSel = document.getElementById('meas-from');
    const tSel = document.getElementById('meas-to');
    fSel.innerHTML = tSel.innerHTML = info.units.map(u => `<option>${u}</option>`).join('');
    if (info.units.length > 1) tSel.selectedIndex = 1;
    document.getElementById('meas-result').style.display = 'none';
}

function convertMeas() {
    const v = parseFloat(document.getElementById('meas-val').value) || 0;
    const from = document.getElementById('meas-from').value;
    const to = document.getElementById('meas-to').value;
    let res;

    if (measType === 'temp') {
        let c;
        if (from === '°C') c = v;
        else if (from === '°F') c = (v - 32) * 5 / 9;
        else c = v - 273.15;
        if (to === '°C') res = c;
        else if (to === '°F') res = c * 9 / 5 + 32;
        else res = c + 273.15;
    } else {
        const tb = MEAS[measType].toBase;
        const base = v * tb[from];
        res = base / tb[to];
    }

    document.getElementById('meas-rval').textContent = parseFloat(res.toFixed(6)).toString();
    document.getElementById('meas-rlbl').textContent = v + ' ' + from + ' = ' + parseFloat(res.toFixed(6)) + ' ' + to;
    document.getElementById('meas-result').style.display = 'block';
    addEnergy(10);
    pushHistory(v + ' ' + from + ' → ' + to, parseFloat(res.toFixed(6)).toString());
}

/* ─── BMI ─── */
function calcBMI() {
    const h = parseFloat(document.getElementById('bmi-h').value) || 170;
    const w = parseFloat(document.getElementById('bmi-w').value) || 70;
    const a = parseFloat(document.getElementById('bmi-a').value) || 25;
    const g = document.getElementById('bmi-g').value;
    const hm = h / 100;
    const bmi = w / (hm * hm);

    let rating, color;
    if (bmi < 18.5) { rating = 'UNDERWEIGHT ❄️'; color = '#42a5f5'; }
    else if (bmi < 25) { rating = 'HEALTHY 💪'; color = '#66bb6a'; }
    else if (bmi < 30) { rating = 'OVERWEIGHT ⚠️'; color = '#ffa726'; }
    else { rating = 'OBESE 🚨'; color = '#ef5350'; }

    document.getElementById('bmi-num').textContent = bmi.toFixed(1);
    document.getElementById('bmi-num').style.color = color;
    document.getElementById('bmi-rat').textContent = rating;
    document.getElementById('bmi-rat').style.color = color;

    // Arrow position (BMI 10–45 range mapped to 0–100%)
    const pct = Math.min(100, Math.max(0, (bmi - 10) / 35 * 100));
    document.getElementById('bmi-arrow').style.left = pct + '%';

    // Ideal weight
    const idealLow = (18.5 * hm * hm).toFixed(1);
    const idealHigh = (24.9 * hm * hm).toFixed(1);
    document.getElementById('bmi-ideal').textContent = idealLow + '–' + idealHigh + ' kg';

    // BMR → maintenance calories (Mifflin-St Jeor)
    let bmr;
    if (g === 'M') bmr = 10 * w + 6.25 * h - 5 * a + 5;
    else bmr = 10 * w + 6.25 * h - 5 * a - 161;
    document.getElementById('bmi-cal').textContent = Math.round(bmr * 1.55) + ' kcal';

    document.getElementById('bmi-result').style.display = 'block';
    addEnergy(12);
    pushHistory('BMI (' + h + 'cm,' + w + 'kg)', bmi.toFixed(1));
}

/* ─── HISTORY ─── */
function renderHistory() {
    const el = document.getElementById('hist-list');
    if (history.length === 0) {
        el.innerHTML = '<div class="h-empty">NO HISTORY YET</div>'; return;
    }
    el.innerHTML = history.map((h, i) =>
        `<div class="h-item" onclick="useHistory(${i})">
      <span class="h-expr">${h.expr}</span>
      <span class="h-val">${h.result}</span>
    </div>`
    ).join('');
}
function clearHistory() {
    history.length = 0; renderHistory(); addEnergy(4);
}
function useHistory(i) {
    const val = history[i].result;
    cur = val; setDisp(fmt(val));
    switchTab('calc');
    document.querySelectorAll('.tab-btn')[0].click();
}

/* ─── KEYBOARD ─── */
document.addEventListener('keydown', e => {
    const active = document.querySelector('.panel.active');
    if (!active) return;
    if (active.id === 'p-calc') {
        const map = {
            'Enter': '=', '=': '=', 'Escape': 'AC', 'Backspace': 'AC',
            '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
            '.': '.', '+': '+', '-': '-', '*': '*', '/': '/', '%': '%'
        };
        if (map[e.key]) { ca(map[e.key]); e.preventDefault(); }
    } else if (active.id === 'p-sci') {
        const map = {
            'Enter': '=', '=': '=', 'Escape': 'AC', 'Backspace': 'BS',
            '0': '0', '1': '1', '2': '2', '3': '3', '4': '4', '5': '5', '6': '6', '7': '7', '8': '8', '9': '9',
            '.': '.', '+': '+', '-': '-', '*': '*', '/': '/', '%': '%', '^': '^'
        };
        if (map[e.key]) { sca(map[e.key]); e.preventDefault(); }
    }
});

/* ─── CANVAS PARTICLE ENGINE ─── */
const cvs = document.getElementById('fx');
const ctx = cvs.getContext('2d');
let W, H;
function resize() { W = cvs.width = innerWidth; H = cvs.height = innerHeight; }
resize(); window.addEventListener('resize', resize);

class Particle {
    constructor(burst = false) {
        this.x = burst ? W / 2 : Math.random() * W;
        this.y = burst ? H / 2 : Math.random() * H;
        const ang = Math.random() * Math.PI * 2;
        const spd = burst ? Math.random() * 22 + 5 : Math.random() * .5;
        this.vx = burst ? Math.cos(ang) * spd : (Math.random() - .5) * .5;
        this.vy = burst ? Math.sin(ang) * spd : (Math.random() - .5) * .5;
        this.life = 1;
        this.decay = burst ? .007 + Math.random() * .013 : .003 + Math.random() * .004;
        this.size = burst ? Math.random() * 5 + 1.5 : Math.random() * 1.8 + .3;
        this.star = Math.random() > .5;
        const hues = burst ? [0, 40, 50, 210, 220] : [210, 220];
        const hue = hues[Math.floor(Math.random() * hues.length)] + Math.random() * 20;
        this.color = `hsl(${hue},100%,${65 + Math.random() * 25}%)`;
        this.trail = [];
    }
    update() {
        this.trail.push({ x: this.x, y: this.y });
        if (this.trail.length > 7) this.trail.shift();
        this.x += this.vx; this.y += this.vy;
        this.vx *= .97; this.vy = this.vy * .97 + .045;
        this.life -= this.decay; this.size *= .993;
    }
    draw() {
        if (this.trail.length > 1) {
            ctx.save();
            ctx.beginPath();
            ctx.moveTo(this.trail[0].x, this.trail[0].y);
            for (let i = 1; i < this.trail.length; i++) ctx.lineTo(this.trail[i].x, this.trail[i].y);
            ctx.strokeStyle = this.color;
            ctx.lineWidth = this.size * .45;
            ctx.globalAlpha = Math.max(0, this.life * .3);
            ctx.shadowColor = this.color; ctx.shadowBlur = 8;
            ctx.stroke(); ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, this.life);
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color; ctx.shadowBlur = this.size > 3 ? 18 : 8;
        ctx.beginPath();
        if (this.star) drawStar(ctx, this.x, this.y, this.size * .5, this.size);
        else ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill(); ctx.restore();
    }
}

function drawStar(ctx, cx, cy, r, R) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
        const a = i * Math.PI / 5 - Math.PI / 2;
        const l = i % 2 === 0 ? R : r;
        ctx.lineTo(cx + l * Math.cos(a), cy + l * Math.sin(a));
    }
    ctx.closePath();
}

let particles = [];

function spawnBurst(count = 300) {
    for (let i = 0; i < count; i++) particles.push(new Particle(true));
    // Gold ring burst
    for (let i = 0; i < 50; i++) {
        const p = new Particle(true);
        const ang = (i / 50) * Math.PI * 2;
        const spd = 20 + Math.random() * 12;
        p.vx = Math.cos(ang) * spd; p.vy = Math.sin(ang) * spd;
        p.size = Math.random() * 6 + 3;
        p.color = `hsl(${40 + Math.random() * 20},100%,${70 + Math.random() * 20}%)`;
        p.decay = .01 + Math.random() * .01;
        particles.push(p);
    }
    // Blue streaks
    for (let i = 0; i < 40; i++) {
        const p = new Particle(true);
        const ang = Math.random() * Math.PI * 2;
        const spd = 25 + Math.random() * 18;
        p.vx = Math.cos(ang) * spd; p.vy = Math.sin(ang) * spd;
        p.size = Math.random() * 3 + 1; p.color = `hsl(210,100%,70%)`; p.star = false;
        p.decay = .006; particles.push(p);
    }
}

function animLoop() {
    ctx.clearRect(0, 0, W, H);
    if (Math.random() < .25) particles.push(new Particle());
    particles = particles.filter(p => p.life > 0);
    particles.forEach(p => { p.update(); p.draw(); });
    requestAnimationFrame(animLoop);
}
animLoop();

/* ─── INIT ─── */
setMeasType('length', document.querySelector('.type-btn'));
