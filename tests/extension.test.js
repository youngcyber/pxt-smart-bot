const test = require("node:test"), assert = require("node:assert/strict")
const { Robot, line, arc } = require("./robot")

const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ""} expected ${b} +-${tol}, got ${a}`)
const straight = line(-200, 0, 3000, 0)
const cross = (x, w = 20) => line(x, -150, x, 150, w)
const nav = (o) => { const r = new Robot(o).calibrate(); r.bot.setGains(0.05, 0.001); return r }
const black = r => { r.raw = [...r.black] }, white = r => { r.raw = [...r.white] }

// ---- motors, through the simulated PCA9685 ----

test("positive speed drives outputs 12 and 15, negative drives 13 and 14", () => {
    const r = new Robot()
    r.bot.drive(50, 50)
    near(r.reg[12], 2048, 2); near(r.reg[15], 2048, 2); assert.equal(r.reg[13], 0); assert.equal(r.reg[14], 0)
    r.bot.drive(-40, 40)
    near(r.reg[13], 1638, 2); assert.equal(r.reg[12], 0); near(r.reg[15], 1638, 2)
    r.bot.stop()
    assert.deepEqual(r.reg.slice(12), [0, 0, 0, 0])
    assert.equal(r.strangers, undefined)
})

test("the chip is set to 50 Hz before the first motor command, and the frequency can change", () => {
    const r = new Robot()
    r.bot.drive(10, 10)
    near(r.periodUs, 20000, 100)
    r.bot.setMotorFrequency(500)
    assert.ok(r.stopped); near(r.periodUs, 2000, 40)
    r.bot.drive(30, 30); near(r.cmd[1], 0.3, 0.01)
})

test("motors can be swapped and each direction reversed independently", () => {
    const r = new Robot()
    r.bot.setMotorsSwapped(true); r.bot.setMotorDirection(0, -1)
    r.bot.drive(60, 30)
    near(r.cmd[2], -0.6, 0.01); near(r.cmd[1], 0.3, 0.01)
})

test("initialize stops motors that a reset left running", () => {
    const r = new Robot()
    r.bot.drive(50, 50)
    r.core.leftWheel.duty = 0; r.core.rightWheel.duty = 0   // the program forgot, the chip did not
    r.bot.initialize()
    assert.ok(r.stopped)
})

test("sensor lamps follow the sensors and are written only on a change", () => {
    const r = new Robot().calibrate()
    r.raw = [r.black[0], r.white[1]]; r.core.sample()
    assert.deepEqual([r.reg[7], r.reg[6]], [0, 4095])
    const w = r.writes
    r.core.sample(); r.core.sample()
    assert.equal(r.writes, w)
    r.raw = [r.white[0], r.black[1]]; r.core.sample()
    assert.deepEqual([r.reg[7], r.reg[6]], [4095, 0])
    r.bot.setSensorLights(false); r.raw = [...r.black]; r.core.sample()
    assert.deepEqual([r.reg[7], r.reg[6]], [4095, 4095])
})

test("headlights and ultrasonic distance", () => {
    const r = new Robot()
    r.bot.setHeadlights(3)
    assert.deepEqual(r.reg.slice(0, 3), [4080, 4080, 0])
    r.echoUs = 1160; assert.equal(r.bot.obstacleDistance(), 20)
    r.echoUs = 0; assert.equal(r.bot.obstacleDistance(), 0)
})

test("speeds are clamped, and identical commands are not sent again", () => {
    const r = new Robot()
    r.bot.drive(500, -500)
    near(r.cmd[1], 1, 0.01); near(r.cmd[2], -1, 0.01)
    const w = r.writes
    r.bot.drive(100, -100); r.bot.drive(300, -300)
    assert.equal(r.writes, w)
})

test("trim slows only the stronger wheel", () => {
    const r = new Robot()
    r.bot.setTrim(10); r.bot.drive(50, 50)
    near(r.cmd[1], 0.45, 0.01); near(r.cmd[2], 0.5, 0.01)
    r.bot.setTrim(-10); r.bot.drive(60, 60)
    near(r.cmd[1], 0.6, 0.01); near(r.cmd[2], 0.54, 0.01)
})

test("a fast reversal passes through zero; acceleration is limited, slowing is not", () => {
    const { core } = new Robot()
    assert.equal(core.limitStep(80, -80, 0), 0)
    assert.equal(core.limitStep(0, -80, 0), -80)
    assert.equal(core.limitStep(40, -10, 0), -10)
    assert.equal(core.limitStep(20, 80, 8), 28)
    assert.equal(core.limitStep(80, 20, 8), 20)
    assert.equal(core.limitStep(30, -30, 8), -8)
})

test("minimum speed lifts weak commands and drops tiny ones", () => {
    const { core } = new Robot()
    assert.deepEqual([core.applyMinimum(12, 20), core.applyMinimum(-12, 20), core.applyMinimum(5, 20), core.applyMinimum(50, 20)], [20, -20, 0, 50])
})

test("timed drive stops by itself", () => {
    const r = new Robot()
    r.bot.forwardFor(50, 500)
    assert.ok(r.stopped); near(r.ms, 500, 40)
})

// ---- calibration and sensors ----

test("normalization works for both polarities and clamps", () => {
    const { core } = new Robot(), c = new core.SensorCalibration()
    c.setWhite(100); c.setBlack(900)
    assert.deepEqual([c.normalize(0), c.normalize(100), c.normalize(500), c.normalize(900), c.normalize(1023)], [0, 0, 500, 1000, 1000])
    c.setWhite(900); c.setBlack(100)
    assert.deepEqual([c.normalize(1023), c.normalize(500), c.normalize(0)], [0, 500, 1000])
})

test("missing, equal or low contrast calibration is invalid and never divides by zero", () => {
    const { core } = new Robot(), c = new core.SensorCalibration()
    assert.ok(!c.isValid()); assert.equal(c.normalize(500), 0)
    c.setWhite(400); assert.ok(!c.isValid())
    c.setBlack(400); assert.ok(!c.isValid()); assert.equal(c.normalize(400), 0)
    c.setBlack(499); assert.ok(!c.isValid())
    c.setBlack(500); assert.ok(c.isValid())
})

test("capture white and black calibrates each sensor separately", () => {
    const r = new Robot()
    white(r); r.bot.captureWhite(); assert.ok(!r.bot.isCalibrationValid())
    black(r); r.bot.captureBlack(); assert.ok(r.bot.isCalibrationValid())
    assert.deepEqual([r.bot.storedWhite(0), r.bot.storedWhite(1), r.bot.storedBlack(0), r.bot.storedBlack(1)], [120, 160, 820, 760])
})

for (const inverted of [false, true]) test(`auto calibration finds the line, ${inverted ? "reversed" : "normal"} polarity`, () => {
    const o = inverted ? { white: [820, 760], black: [120, 160] } : {}
    const r = new Robot({ track: [straight], ...o })
    r.bot.autoCalibrate(30, 1000)
    assert.ok(r.bot.isCalibrationValid()); assert.ok(r.stopped)
    near(r.bot.storedWhite(0), r.white[0], 20); near(r.bot.storedBlack(0), r.black[0], 20)
    near(r.bot.storedWhite(1), r.white[1], 20); near(r.bot.storedBlack(1), r.black[1], 20)
})

test("followers stop the motors when calibration is invalid", () => {
    const r = new Robot({ track: [straight] })
    r.bot.drive(50, 50); r.bot.followPD()
    assert.ok(r.stopped)
    r.bot.followToJunction(1, 1000)
    assert.ok(r.stopped); assert.ok(!r.bot.navigationSucceeded())
})

// ---- controllers ----

test("P: left black slows the left wheel", () => {
    const r = new Robot().calibrate()
    r.raw = [r.black[0], r.white[1]]
    r.bot.setBaseSpeed(40); r.bot.setKp(0.02); r.bot.followP()
    assert.equal(r.bot.controlError(), 1000); assert.equal(r.bot.controlCorrection(), 20)
    assert.equal(r.bot.motorSpeed(0), 20); assert.equal(r.bot.motorSpeed(1), 60)
    r.bot.setSteeringDirection(-1); r.bot.followP()
    assert.equal(r.bot.motorSpeed(0), 60)
})

test("PD: derivative uses seconds, starts at zero and survives bad dt", () => {
    const { core } = new Robot(), c = new core.PdController()
    c.kp = 0.05; c.kd = 0.001; c.derivativeFilter = 0
    assert.equal(c.update(500, 0.01, true), 25)
    assert.equal(c.derivative, 0)
    near(c.update(600, 0.01, true), 30 + 10, 1e-9); near(c.derivative, 10000, 1e-6)
    near(c.update(700, 0.02, true), 35 + 5, 1e-9)
    for (const dt of [0, -1, 5]) { c.update(0, dt, true); assert.equal(c.derivative, 0) }
    c.maxCorrection = 10; assert.equal(c.update(1000, 0.01, true), 10)
    c.reset(); c.update(1000, 0.01, true); assert.equal(c.derivative, 0)
})

test("derivative filter smooths a step", () => {
    const { core } = new Robot(), c = new core.PdController()
    c.derivativeFilter = 50; c.update(0, 0.01, true); c.update(100, 0.01, true)
    near(c.derivative, 5000, 1e-6)
})

test("the microsecond clock may wrap", () => {
    const { core } = new Robot()
    assert.equal(core.elapsedUs(0x3fffffff - 4999, 5000), 10000)
})

test("mix keeps the steering difference at full speed and can forbid reverse", () => {
    const { core } = new Robot()
    assert.deepEqual([...core.mix(80, 40, true)], [20, 100])
    assert.deepEqual([...core.mix(20, 40, true)], [-20, 60])
    assert.deepEqual([...core.mix(20, 40, false)], [0, 60])
})

test("adaptive speed slows at once and recovers gradually", () => {
    const { core } = new Robot(), a = new core.AdaptiveSpeed()
    a.reset(); assert.equal(a.speed, 35)
    for (let i = 0; i < 10; i++) a.update(0, 0, 0.01)
    near(a.speed, 41, 1e-6)
    for (let i = 0; i < 200; i++) a.update(0, 0, 0.01)
    assert.equal(a.speed, 70)
    assert.equal(a.update(1000, 0, 0.01), 35)
})

test("If-Else and its policies", () => {
    const r = new Robot().calibrate(), b = r.bot, speeds = () => [b.motorSpeed(0), b.motorSpeed(1)]
    b.setIfElse(40, 25)
    r.raw = [r.black[0], r.white[1]]; b.followIfElse(); assert.deepEqual(speeds(), [15, 65])
    r.raw = [r.white[0], r.black[1]]; b.followIfElse(); assert.deepEqual(speeds(), [65, 15])
    white(r); b.followIfElse(); assert.deepEqual(speeds(), [40, 40])
    b.setPolicies(1, 2); b.followIfElse(); assert.deepEqual(speeds(), [65, 15])
    black(r); b.followIfElse(); assert.ok(r.stopped)
})

for (const [name, mode] of [["If-Else", 0], ["P", 1], ["PD", 2], ["adaptive PD", 3]])
    test(`${name} follows an S-curve with 150 mm radius`, () => {
        const track = [line(-100, 0, 500, 0), arc(500, 150, 150, -Math.PI / 2, 0), arc(800, 150, 150, Math.PI / 2, Math.PI), line(800, 300, 5000, 300)]
        const r = nav({ track })
        r.bot.setNavigationMode(mode); r.bot.followFor(9000)
        assert.ok(r.bot.navigationSucceeded()); assert.ok(r.x > 1200, `x=${r.x}`)
        const off = Math.max(...r.path.filter(p => p[0] > 0).map(p => 10 - Math.max(...track.map(t => t.d(...p)))))
        assert.ok(off < 25, `axle left the line by ${off} mm`)
    })

// ---- junctions ----

test("one junction counts once, despite flicker and the lock", () => {
    const { core } = new Robot(), j = new core.JunctionDetector()
    let t = 0
    const feed = s => [...s].map(c => j.update(c == "B", t += 10))
    feed("..B..B.."); assert.equal(j.count, 0)                 // single samples are noise
    assert.deepEqual(feed("BB"), [0, 1]); assert.equal(j.count, 1)
    feed("B.BB..BB"); assert.equal(j.count, 1)                 // bounce inside the lock
    feed(".".repeat(30)); assert.ok(!j.inside)
    feed("BBB"); assert.equal(j.count, 2)
    feed("B".repeat(200)); assert.equal(j.count, 2)            // standing on black
})

test("black under the sensors right after a turn is not a new junction", () => {
    const { core } = new Robot(), j = new core.JunctionDetector()
    j.holdAsCounted(0)
    for (let t = 10; t < 400; t += 10) j.update(true, t)
    assert.equal(j.count, 0)
    for (let t = 400; t < 500; t += 10) j.update(false, t)
    j.update(true, 500); j.update(true, 510)
    assert.equal(j.count, 1)
})

for (const base of [40, 70]) test(`stops at junction number 3, base speed ${base}`, () => {
    const r = nav({ track: [straight, cross(300), cross(600), cross(900), cross(1200)] })
    r.bot.setBaseSpeed(base); r.bot.followToJunction(3, 10000)
    assert.ok(r.bot.navigationSucceeded()); assert.equal(r.bot.junctionCount(), 3)
    assert.ok(r.x + 60 > 880 && r.x < 960, `x=${r.x}`); assert.ok(r.stopped)
    assert.equal(r.bot.junctionDetected(), true); assert.equal(r.bot.junctionDetected(), false)
})

test("pass junctions ends beyond the last one", () => {
    const r = nav({ track: [straight, cross(300), cross(600), cross(900)] })
    r.bot.passJunctions(2, 8000)
    assert.equal(r.bot.junctionCount(), 2); assert.ok(r.x + 60 > 610 && r.x < 800, `x=${r.x}`)
})

// ---- turns ----

for (const [side, name, sign] of [[0, "left", 1], [1, "right", -1]]) {
    for (const forwardLine of [true, false]) test(`turn ${name} at a ${forwardLine ? "crossing" : "T-junction"} and follow the new line`, () => {
        const main = forwardLine ? straight : line(-200, 0, 410, 0)
        const r = nav({ track: [main, line(400, -1500, 400, 1500)] })
        r.bot.followToJunction(1, 5000); r.bot.turnUntilLine(side, 2500)
        assert.ok(r.bot.navigationSucceeded())
        near(r.heading, sign * Math.PI / 2, 0.45, "heading")
        r.bot.followFor(2000)
        near(r.x, 400, 20, "x"); assert.ok(sign * r.y > 200, `y=${r.y}`)
        assert.equal(r.bot.junctionCount(), 1)
    })
}

test("turn around finds the same line backwards", () => {
    const r = nav({ track: [straight], x: 500 })
    r.bot.turnAround(4000)
    assert.ok(r.bot.navigationSucceeded()); near(r.heading, Math.PI, 0.5)
    r.bot.followFor(1500); assert.ok(r.x < 400); near(r.y, 0, 20)
})

// ---- gaps ----

test("cross gap reaches the line after the gap", () => {
    const r = nav({ track: [line(-200, 0, 300, 0), line(380, 0, 2000, 0)], x: 200, y: 6, heading: -0.05 })
    r.bot.crossGap(2000)
    assert.ok(r.bot.navigationSucceeded())
})

test("search finds a line on the last known side first", () => {
    const r = nav({ track: [line(0, 60, 3000, 60)], heading: 0.2 })
    r.core.lastSide = 1
    r.bot.searchLine(3000)
    assert.ok(r.bot.navigationSucceeded()); assert.ok(r.heading > 0.2)
})

test("gap recovery gives up and stops when the line is gone", () => {
    const r = nav({ track: [line(-200, 0, 300, 0)] })
    r.bot.setGapRecovery(true, 600, 30); r.bot.startMission(0); r.bot.followToJunction(1, 20000)
    assert.ok(!r.bot.navigationSucceeded()); assert.ok(r.stopped); assert.ok(r.ms < 6000)
    assert.ok(r.bot.missionStateIs(9))
})

// ---- safety ----

const endless = { // none of these can ever succeed on plain white
    followToJunction: b => b.followToJunction(1, 800), passJunctions: b => b.passJunctions(1, 800),
    finishArea: b => b.followUntil(1, 800), turnUntilLine: b => b.turnUntilLine(0, 800),
    turnAround: b => b.turnAround(800), crossGap: b => b.crossGap(800), searchLine: b => b.searchLine(800),
}
for (const [name, run] of Object.entries(endless)) test(`${name} times out and stops`, () => {
    const r = nav({ track: [] })
    const t0 = r.ms; run(r.bot)
    near(r.ms - t0, 800, 60); assert.ok(r.stopped); assert.ok(!r.bot.navigationSucceeded())
})

test("stop from another event cancels navigation", () => {
    const r = nav({ track: [straight] })
    r.at(500, () => r.bot.stop()); r.bot.followToJunction(1, 5000)
    near(r.ms, 500, 60); assert.ok(r.stopped); assert.ok(!r.bot.navigationSucceeded())
})

test("a new drive command takes over and is not stopped by the old navigation", () => {
    const r = nav({ track: [straight] })
    r.at(500, () => r.bot.drive(20, 20)); r.bot.followToJunction(1, 5000)
    assert.equal(r.bot.motorSpeed(0), 20); near(r.cmd[1], 0.2, 0.01)
})

test("emergency stop latches until the mission is reset", () => {
    const r = nav({ track: [straight] })
    r.bot.startMission(0); r.at(500, () => r.bot.emergencyStop()); r.bot.followToJunction(1, 5000)
    assert.ok(r.stopped); assert.ok(r.bot.missionStateIs(9))
    r.bot.drive(50, 50); r.bot.followPD(); r.bot.forwardFor(50, 100); r.bot.turnAbout90(0)
    assert.ok(r.stopped)
    r.bot.resetMission(); r.bot.drive(50, 50); assert.ok(!r.stopped)
})

test("the mission time limit stops the robot", () => {
    const r = nav({ track: [straight] })
    r.bot.startMission(1000); r.bot.followToJunction(1, 60000)
    near(r.ms, 1000, 60); assert.ok(r.stopped); assert.ok(r.bot.missionStateIs(9))
})

test("one-step followers leave the motors to a running navigation", () => {
    const r = nav({ track: [] })
    r.at(300, () => r.bot.followPD()); r.bot.turnAbout90(0)
    assert.ok(r.bot.navigationSucceeded()); near(r.ms, 350, 60)
})

test("keep rolling is stopped by the watchdog if nothing follows", () => {
    const r = nav({ track: [straight, cross(300)] })
    r.bot.setAfterNavigation(1); r.bot.followToJunction(1, 5000)
    assert.ok(!r.stopped)
    r.pause(400); assert.ok(r.stopped)
})

test("keep rolling continues into the next navigation", () => {
    const r = nav({ track: [straight, cross(300), cross(600)] })
    r.bot.setAfterNavigation(1); r.bot.followToJunction(1, 5000); r.bot.followToJunction(1, 5000)
    assert.ok(r.bot.navigationSucceeded()); assert.equal(r.bot.junctionCount(), 2)
})

// ---- mission and diagnostics ----

test("full mission: curve, pass a crossing, turn left, gap, finish area", () => {
    const track = [
        line(-100, 0, 1200, 0), cross(400), line(1200, -300, 1200, 800),
        line(1200, 860, 1200, 1500), line(1100, 1580, 1300, 1580, 160),
    ]
    const r = nav({ track }), b = r.bot
    b.setFinishArea(300)
    b.startMission(30000); assert.ok(b.missionStateIs(1))
    b.passJunctions(1, 5000); b.followToJunction(1, 8000); assert.ok(b.missionStateIs(2))
    b.turnUntilLine(0, 2500); assert.ok(b.missionStateIs(1))
    b.followUntil(1, 15000)
    assert.ok(b.navigationSucceeded(), `state ${b.missionState()} at ${r.x},${r.y}`)
    b.finishMission()
    assert.ok(b.missionFinished()); assert.ok(r.stopped); near(r.x, 1200, 40)
    const t = b.missionTime(); r.pause(500); assert.equal(b.missionTime(), t)
})

test("serial debug prints selected items at a limited rate", () => {
    const r = nav({ track: [straight] })
    r.bot.followFor(500); assert.equal(r.serial.length, 0)
    r.bot.setDebug(true); r.bot.debugShow(2, true); r.bot.setDebugInterval(100); r.bot.followFor(1000)
    assert.ok(r.serial.length >= 8 && r.serial.length <= 11, String(r.serial.length))
    assert.ok(r.serial.every(s => s[1] == "error"))
})

test("loop time is measured, not assumed", () => {
    const r = nav({ track: [straight] })
    r.bot.followFor(1000)
    near(r.bot.loopTime(1), 12, 1)     // 10 ms requested, 4 ms scheduler ticks
})

// ---- the example files, driven by their buttons ----

for (const f of ["04-if-else.ts", "05-p-control.ts", "06-pd-control.ts", "07-adaptive-pd.ts", "12-write-your-own-pd.ts"])
    test(`example ${f} calibrates and follows the line`, () => {
        const r = new Robot({ track: [line(-200, 0, 600, 0), arc(600, 200, 200, -Math.PI / 2, 0), line(800, 200, 800, 9000)], limitMs: 10000 })
        r.example(f, [[100, "A"], [2500, "B"]])
        near(r.x, 800, 25, "x"); assert.ok(r.y > 400, `y=${r.y}`)
    })

test("example 08 stops at the third junction", () => {
    const r = new Robot({ track: [straight, cross(300), cross(600), cross(900), cross(1200)], limitMs: 15000 })
    r.example("08-junction-counting.ts", [[100, "A"], [2500, "B"]])
    assert.deepEqual(r.shown, [3]); assert.ok(r.stopped)
})

test("example 09 turns left, right and around", () => {
    const r = new Robot({ track: [line(-200, 0, 700, 0), line(500, -300, 500, 700), line(200, 500, 2500, 500)], limitMs: 30000 })
    r.example("09-turns.ts", [[100, "A"], [2500, "B"]])
    assert.deepEqual(r.shown, ["yes"], `at ${r.x},${r.y}`); near(r.y, 500, 40)
})

test("example 11 completes its course", () => {
    const track = [line(-200, 0, 900, 0), cross(300), line(800, -200, 800, 705), line(500, 700, 1900, 700), line(1860, 600, 1860, 800, 170)]
    const r = new Robot({ track, limitMs: 40000 })
    r.example("11-full-mission.ts", [[100, "A"], [2500, "B"]])
    assert.ok(r.bot.missionFinished(), `state ${r.bot.missionState()} at ${r.x},${r.y}`)
    near(r.x, 1800, 120); near(r.y, 700, 40); assert.ok(r.stopped)
})

test("auto calibration works when a sensor starts on the edge of the line", () => {
    const r = new Robot({ track: [straight], y: 3, heading: 0.06, topSpeed: 430, tauMs: 95 })
    r.bot.autoCalibrate(30, 1000)
    assert.ok(r.bot.isCalibrationValid())
    for (const s of [0, 1]) { near(r.bot.storedWhite(s), r.white[s], 25); near(r.bot.storedBlack(s), r.black[s], 25) }
})

test("auto calibration without a line is rejected", () => {
    const r = new Robot({ track: [] })
    r.bot.autoCalibrate(30, 500)
    assert.ok(!r.bot.isCalibrationValid()); assert.ok(r.stopped)
})

test("the full mission survives 100 different robots", () => {
    let s = 42, ok = 0
    const rnd = (a, b) => { s = (s * 1103515245 + 12345) & 0x7fffffff; return a + (b - a) * s / 0x7fffffff }
    const track = [line(-200, 0, 900, 0), cross(300), line(800, -200, 800, 705), line(500, 700, 1900, 700), line(1860, 600, 1860, 800, 170)]
    for (let i = 0; i < 100; i++) {
        const r = new Robot({ track, limitMs: 45000, topSpeed: rnd(400, 620), tauMs: rnd(40, 100), offset: rnd(16, 20), ahead: rnd(45, 80), wheelBase: rnd(85, 120), noise: rnd(3, 25), y: rnd(-4, 4), heading: rnd(-0.08, 0.08) })
        r.core.setTrim(rnd(-8, 8))
        r.example("11-full-mission.ts", [[100, "A"], [2500, "B"]])
        if (r.bot.missionFinished() && Math.abs(r.x - 1800) < 200 && Math.abs(r.y - 700) < 60) ok++
    }
    assert.ok(ok >= 98, `${ok} of 100 finished`)
})
