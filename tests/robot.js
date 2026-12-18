// Runs the real extension sources on a simulated micro:bit, PCA9685, motors,
// robot and track. It checks logic, not hardware.
const fs = require("fs"), path = require("path"), vm = require("vm"), ts = require("typescript")

const root = path.join(__dirname, "..")
const own = JSON.parse(fs.readFileSync(path.join(root, "pxt.json"), "utf8")).files.filter(f => /\.ts$/.test(f))
// One source text, so names shared between namespace blocks resolve as in PXT.
const source = own.map(f => path.join(root, f)).map(f => fs.readFileSync(f, "utf8")).join("\n")
const code = ts.transpile(source, { target: ts.ScriptTarget.ES2020 })
const script = new vm.Script(code + "\n;globalThis.api = { smartBot, smartCore }")

const line = (x1, y1, x2, y2, w = 20) => ({ d: (x, y) => {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy)
    const along = ((x - x1) * dx + (y - y1) * dy) / len, across = Math.abs((x - x1) * dy - (y - y1) * dx) / len
    return Math.min(w / 2 - across, along, len - along)          // >0 inside
} })
const arc = (cx, cy, r, a0, a1, w = 20) => ({ d: (x, y) => {
    let a = Math.atan2(y - cy, x - cx)
    while (a < a0) a += 2 * Math.PI
    return a <= a1 ? w / 2 - Math.abs(Math.hypot(x - cx, y - cy) - r) : -1e3
} })

/** A line through many points, given as [x, y]. */
const path2d = (pts, w = 20) => ({ d: (x, y) => {
    let best = Infinity
    for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], dx = pts[i][0] - ax, dy = pts[i][1] - ay
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
        best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy))
    }
    return w / 2 - best
} })

class Robot {
    constructor(o = {}) {
        Object.assign(this, {
            track: [], x: 0, y: 0, heading: 0, us: 1000, tauMs: 60, topSpeed: 450, wheelBase: 95,
            ahead: 55, offset: 14, spot: 3, noise: 8, white: [120, 160], black: [820, 760], deadBand: 8,
            tickMs: 4, limitMs: 120000, flash: {}, held: "", echoUs: 0,
        }, o)
        this.v = { 1: 0, 2: 0 }; this.cmd = { 1: 0, 2: 0 }; this.reg = new Array(16).fill(0)
        this.serial = []; this.writes = 0; this.later = []; this.seed = 7; this.path = []; this.raw = null
        const self = this
        const ctx = {
            console, Math,
            AnalogPin: { P0: 100, P1: 101, P2: 102 },
            DigitalPin: { P14: 14, P15: 15 }, PinPullMode: { PullNone: 0 }, PulseValue: { High: 1 },
            pins: {
                // Yahboom board: left sensor on P2, right sensor on P1
                analogReadPin: p => { self.advance(60); return self.readSensor(p == 102 ? 0 : 1) },
                setPull: () => {}, digitalWritePin: () => {},
                pulseIn: (pin, v, max) => { self.advance(Math.min(self.echoUs || max, max)); return self.echoUs < max ? self.echoUs : 0 },
                createBuffer: n => new Uint8Array(n),
                i2cWriteBuffer: (a, b) => self.i2c(a, b),
            },
            input: { runningTime: () => Math.floor(self.us / 1000), runningTimeMicros: () => Math.floor(self.us) & 0x3fffffff },
            basic: { pause: ms => self.pause(ms) },
            control: { waitMicros: u => self.advance(u), inBackground: f => self.background(f) },
            settings: {
                writeNumberArray: (k, v) => { self.flash[k] = [...v] },
                readNumberArray: k => self.flash[k],
            },
            serial: { writeValue: (n, v) => self.serial.push([self.us / 1000, n, v]) },
        }
        this.shown = []; this.handlers = {}
        ctx.Button = { A: "A", B: "B", AB: "AB" }; ctx.Gesture = { LogoDown: "down" }; ctx.IconNames = { Yes: "yes", No: "no" }
        ctx.input.onButtonPressed = ctx.input.onGesture = (b, f) => { self.handlers[b] = f }
        ctx.input.buttonIsPressed = b => self.held == b
        for (const f of ["showString", "showNumber", "showIcon"]) ctx.basic[f] = v => { self.shown.push(v) }
        ctx.basic.clearScreen = () => {}
        vm.createContext(ctx); script.runInContext(ctx)
        vm.runInContext("var { smartBot, smartCore } = api", ctx); this.ctx = ctx
        this.bot = ctx.api.smartBot; this.core = ctx.api.smartCore
    }
    // A background fiber here is "pause, then act": its first pause defers the rest.
    background(f) { this.later.push({ at: -1, f }) }
    pause(ms) {
        if (this.replaying) return
        const fresh = this.later.filter(j => j.at < 0)
        fresh.forEach(j => {
            // learn the first pause of the fiber without running what follows
            const real = this.pause; let first = 0
            this.pause = m => { first = m; throw "defer" }
            try { j.f() } catch (e) { if (e !== "defer") throw e } finally { this.pause = real; delete this.pause }
            j.at = this.us + first * 1000
        })
        // CODAL wakes sleeping fibers on scheduler ticks
        const t = this.tickMs * 1000, until = Math.ceil((this.us + ms * 1000) / t) * t
        for (;;) {
            const j = this.later.filter(j => j.at <= until).sort((a, b) => a.at - b.at)[0]
            if (!j) break
            if (j.at > this.us) this.advance(j.at - this.us)
            this.later.splice(this.later.indexOf(j), 1)
            if (j.event) { j.f(); continue }
            this.replaying = true
            try { j.f() } finally { this.replaying = false }
        }
        if (until > this.us) this.advance(until - this.us)
    }
    /** Run a file from examples/ and press buttons at the given times (ms). */
    example(file, presses, edit = t => t) {
        for (const [ms, b] of presses) this.at(ms, () => this.handlers[b]())
        const js = ts.transpile(edit(fs.readFileSync(path.join(root, "examples", file), "utf8")), { target: ts.ScriptTarget.ES2020 })
        try {
            vm.runInContext(`(function () { ${js.replace(/^"use strict";$/m, "")} \n})()`, this.ctx)
            for (;;) this.pause(20)
        } catch (e) { if (!/time limit/.test(e.message)) throw e }
        return this
    }
    /** Run something at a later simulated time, like a button handler. */
    at(ms, f) { this.later.push({ at: ms * 1000, f, event: true }) }
    i2c(addr, b) {
        this.advance(90 * (b.length + 1))
        if (addr != 0x41) { this.strangers = (this.strangers || 0) + 1; return }
        if (b.length == 2) {
            if (b[0] == 0xFE) this.periodUs = (b[1] + 1) * 4096 / 25
            if (b[0] == 0x00) this.mode1 = b[1]
            return
        }
        if (b[0] < 6 || (b.length - 1) % 4) throw new Error("unexpected I2C write")
        if (!(this.mode1 & 0x20)) throw new Error("PWM written before auto-increment was enabled")
        this.writes++
        for (let i = 0; 1 + 4 * i < b.length; i++) this.reg[(b[0] - 6) / 4 + i] = b[3 + 4 * i] | b[4 + 4 * i] << 8
        // mbit_SCH_V1.2: left INA = 12, INB = 13; right INA = 14, INB = 15, and
        // Yahboom's own code drives 12 and 15 to go forward. 1 = left, 2 = right.
        this.cmd[1] = (this.reg[12] - this.reg[13]) / 4095; this.cmd[2] = (this.reg[15] - this.reg[14]) / 4095
    }
    advance(us) {
        while (us > 0) {
            const step = Math.min(us, 500), dt = step / 1e6
            // a new duty waits for the next PWM period (20 ms at 50 Hz)
            const period = Math.floor(this.us / (this.periodUs || 20000))
            if (period != this.period) { this.period = period; this.duty = { ...this.cmd } }
            for (const m of [1, 2]) {
                const c = Math.abs(this.duty[m]) * 100 < this.deadBand ? 0 : this.duty[m]
                this.v[m] += (c * this.topSpeed - this.v[m]) * dt * 1000 / this.tauMs
            }
            const l = this.v[1], r = this.v[2]
            this.heading += (r - l) / this.wheelBase * dt
            this.x += (l + r) / 2 * Math.cos(this.heading) * dt
            this.y += (l + r) / 2 * Math.sin(this.heading) * dt
            this.us += step; us -= step
        }
        if (this.us - (this.lastPath || 0) > 10000) { this.lastPath = this.us; this.path.push([this.x, this.y, this.ms, this.heading, this.core ? this.core.state : 0]) }
        if (this.us / 1000 > this.limitMs) throw new Error("simulated time limit reached")
    }
    readSensor(i) {
        if (this.raw) return this.raw[i]
        const c = Math.cos(this.heading), s = Math.sin(this.heading), o = i == 0 ? this.offset : -this.offset
        const px = this.x + c * this.ahead - s * o, py = this.y + s * this.ahead + c * o
        let cover = 0
        for (const t of this.track) cover = Math.max(cover, Math.min(1, Math.max(0, t.d(px, py) / this.spot / 2 + 0.5)))
        this.seed = (this.seed * 1103515245 + 12345) & 0x7fffffff
        return Math.round(this.white[i] + (this.black[i] - this.white[i]) * cover + (this.seed / 0x7fffffff - 0.5) * 2 * this.noise)
    }
    calibrate() {
        this.bot.calibrateManually(0, this.white[0], this.black[0])
        this.bot.calibrateManually(1, this.white[1], this.black[1])
        return this
    }
    get stopped() { return this.cmd[1] == 0 && this.cmd[2] == 0 }
    get ms() { return this.us / 1000 }
}
module.exports = { Robot, line, arc, path2d }
