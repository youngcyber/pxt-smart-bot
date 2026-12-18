// Motor output for the Yahboom micro:bit smart car.
// The car has a PCA9685 PWM chip at I2C address 0x41. Its outputs 12-15 drive
// two AM1016A motor drivers (schematic mbit_SCH_V1.2):
//   left motor  INA = 12 (forward), INB = 13 (backward)
//   right motor INB = 15 (forward), INA = 14 (backward)
// All motor output in this extension goes through this file.

namespace smartCore {
    /** A sign change larger than this (in % points) passes through zero first. */
    const REVERSAL_LIMIT = 100
    const PWM_MAX = 4095
    const PCA = 0x41
    const MODE1 = 0x00
    const PRESCALE = 0xFE
    const LED0_ON_L = 0x06
    let pcaReady = false
    /** PWM frequency of all 16 outputs. Servos need 50 Hz. */
    export let pwmHz = 50

    function pcaReg(reg: number, value: number) {
        const b = pins.createBuffer(2)
        b[0] = reg
        b[1] = value
        pins.i2cWriteBuffer(PCA, b)
    }

    function pcaInit() {
        // 25 MHz clock, 4096 steps per period
        const prescale = clamp(Math.round(25000000 / 4096 / pwmHz) - 1, 3, 255)
        pcaReg(MODE1, 0x10)          // sleep: the prescaler can only change now
        pcaReg(PRESCALE, prescale)
        pcaReg(MODE1, 0x00)
        control.waitMicros(5000)
        pcaReg(MODE1, 0xa1)          // restart, auto-increment, all-call
        pcaReady = true
    }

    /** Set consecutive outputs, each 0..4095, in a single I2C transfer. */
    export function pcaWrite(first: number, duty: number[]) {
        if (!pcaReady) pcaInit()
        const b = pins.createBuffer(1 + 4 * duty.length)
        b[0] = LED0_ON_L + 4 * first
        for (let i = 0; i < duty.length; i++) {
            const d = clamp(Math.round(duty[i]), 0, PWM_MAX)
            b[1 + 4 * i] = 0
            b[2 + 4 * i] = 0
            b[3 + 4 * i] = d & 0xff
            b[4 + 4 * i] = d >> 8
        }
        pins.i2cWriteBuffer(PCA, b)
    }

    export function setPwmHz(hz: number) {
        stopNow()
        pwmHz = clamp(Math.round(hz), 40, 1000)
        pcaReady = false
        stopNow()
    }

    export function clamp(v: number, lo: number, hi: number): number {
        return v < lo ? lo : (v > hi ? hi : v)
    }

    /** Signed percent to the 0..4095 duty of the PWM chip. */
    export function percentToPwm(percent: number): number {
        return Math.round(Math.abs(clamp(percent, -100, 100)) * PWM_MAX / 100)
    }

    /** Lift small non-zero commands over the motor dead band. */
    export function applyMinimum(percent: number, min: number): number {
        const a = Math.abs(percent)
        if (min <= 0 || a >= min) return percent
        if (a < min / 2) return 0
        return percent > 0 ? min : -min
    }

    /**
     * Next output on the way from `last` to `target`.
     * Slowing down is immediate; speeding up is limited to maxDelta (0 = unlimited).
     */
    export function limitStep(last: number, target: number, maxDelta: number): number {
        const signChange = last * target < 0
        if (signChange && Math.abs(target - last) > REVERSAL_LIMIT) return 0
        if (maxDelta <= 0) return target
        if (!signChange && Math.abs(target) <= Math.abs(last)) return target
        const from = signChange ? 0 : last
        return from + clamp(target - from, -maxDelta, maxDelta)
    }

    /** Keep the steering difference when one wheel would exceed 100%. */
    export function mix(base: number, correction: number, allowReverse: boolean): number[] {
        let l = base - correction
        let r = base + correction
        const over = Math.max(l, r) - 100
        if (over > 0) {
            l -= over
            r -= over
        }
        const lo = allowReverse ? -100 : 0
        return [clamp(l, lo, 100), clamp(r, lo, 100)]
    }

    export class Wheel {
        direction: number
        /** Last commanded percent, before trim. */
        percent: number
        /** Signed duty for the motor: positive is forward. */
        duty: number

        constructor() {
            this.direction = 1
            this.percent = 0
            this.duty = 0
        }

        set(percent: number, scale: number) {
            this.percent = percent
            const pwm = percentToPwm(percent * scale)
            this.duty = (percent < 0 ? -pwm : pwm) * this.direction
        }
    }

    export const leftWheel = new Wheel()
    export const rightWheel = new Wheel()
    /** True when the motor plugs are in each other's sockets. */
    export let swapped = false
    // Last duties sent; -9999 = unknown, forces a write.
    let sentLeft = -9999
    let sentRight = -9999

    /** Both motors change together, in one I2C transfer, and only when needed. */
    function flush(force: boolean) {
        const l = swapped ? rightWheel.duty : leftWheel.duty
        const r = swapped ? leftWheel.duty : rightWheel.duty
        if (!force && l == sentLeft && r == sentRight) return
        sentLeft = l
        sentRight = r
        pcaWrite(12, [Math.max(l, 0), Math.max(-l, 0), Math.max(-r, 0), Math.max(r, 0)])
    }

    /** Positive trim slows the left wheel, negative trim slows the right wheel. */
    export let trim = 0
    /** Percent per second; 0 = off. */
    export let accelLimit = 0
    export let minSpeed = 0

    // Motor ownership. Every new command gets a new token; a running
    // navigation stops as soon as it no longer holds the current one.
    export let owner = 0
    export let navActive = false
    export let emergency = false

    export let wheelDiameterMm = 42
    /** Estimated wheel speed at 100%. Measure it: it depends on the battery. */
    export let maxRpm = 200

    export function setWheel(diameterMm: number, rpm: number) {
        wheelDiameterMm = clamp(diameterMm, 10, 200)
        maxRpm = clamp(rpm, 10, 2000)
    }

    /** Open-loop estimate only: there are no encoders. */
    export function distanceToMs(mm: number, percent: number): number {
        const mmPerSec = Math.PI * wheelDiameterMm * maxRpm / 60 * Math.abs(percent) / 100
        return mmPerSec > 0 ? Math.round(Math.abs(mm) * 1000 / mmPerSec) : 0
    }

    export function setTrim(v: number) { trim = clamp(v, -30, 30) }
    export function setAccelLimit(v: number) { accelLimit = Math.max(0, v) }
    export function setMinSpeed(v: number) { minSpeed = clamp(v, 0, 50) }

    export function setSwapped(v: boolean) {
        stopNow()
        swapped = v
    }

    export function setDirection(side: number, direction: number) {
        stopNow()
        const w = side == 0 ? leftWheel : rightWheel
        w.direction = direction < 0 ? -1 : 1
    }

    /** Send one update. Returns true once both wheels are at their targets. */
    export function writeDrive(left: number, right: number, dtMs: number): boolean {
        if (emergency) return true
        const l = applyMinimum(clamp(left, -100, 100), minSpeed)
        const r = applyMinimum(clamp(right, -100, 100), minSpeed)
        const maxDelta = accelLimit > 0 ? Math.max(1, accelLimit * clamp(dtMs, 1, 50) / 1000) : 0
        const nl = limitStep(leftWheel.percent, l, maxDelta)
        const nr = limitStep(rightWheel.percent, r, maxDelta)
        leftWheel.set(nl, 1 - Math.max(0, trim) / 100)
        rightWheel.set(nr, 1 - Math.max(0, -trim) / 100)
        flush(false)
        return nl == l && nr == r
    }

    /** Always written, even when the motors are believed to be stopped. */
    function stopNow() {
        leftWheel.set(0, 1)
        rightWheel.set(0, 1)
        flush(true)
    }

    /** Take the motors from whatever is running, and stop them. */
    export function stopMotors() {
        owner++
        navActive = false
        stopNow()
    }

    export function emergencyStop() {
        emergency = true
        stopMotors()
    }

    export function clearEmergency() {
        emergency = false
    }

    /** Direct drive command: takes over from any running navigation. */
    export function drive(left: number, right: number) {
        if (emergency) return
        owner++
        navActive = false
        const token = owner
        while (!writeDrive(left, right, 10)) {
            basic.pause(10)
            if (owner != token) return
        }
    }

    /** Start a blocking movement. Returns 0 when the robot is emergency-stopped. */
    export function beginNav(): number {
        if (emergency) return 0
        owner++
        navActive = true
        return owner
    }

    export function ownsNav(token: number): boolean {
        return !emergency && token != 0 && owner == token
    }

    /** Finish a blocking movement that still owns the motors. */
    export function endNav(token: number, keepRolling: boolean) {
        if (!ownsNav(token)) return
        navActive = false
        if (!keepRolling) {
            stopNow()
            return
        }
        // Rolling with nobody steering is only allowed briefly.
        control.inBackground(function () {
            basic.pause(250)
            if (owner == token) stopMotors()
        })
    }

    export function driveFor(left: number, right: number, ms: number) {
        const token = beginNav()
        const start = input.runningTime()
        while (ownsNav(token) && input.runningTime() - start < ms) {
            writeDrive(left, right, 10)
            basic.pause(clamp(ms - (input.runningTime() - start), 1, 10))
        }
        endNav(token, false)
    }
}
