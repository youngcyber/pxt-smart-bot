// Per-sensor calibration: raw ADC to 0 (white) .. 1000 (black).

namespace smartCore {
    /** Smallest |black - white| in ADC counts that is accepted. */
    export const MIN_CONTRAST = 100

    export class SensorCalibration {
        white: number
        black: number
        hasWhite: boolean
        hasBlack: boolean

        constructor() {
            this.reset()
        }

        reset() {
            this.white = 0
            this.black = 0
            this.hasWhite = false
            this.hasBlack = false
        }

        setWhite(raw: number) {
            this.white = raw
            this.hasWhite = true
        }

        setBlack(raw: number) {
            this.black = raw
            this.hasBlack = true
        }

        isValid(): boolean {
            return this.hasWhite && this.hasBlack
                && Math.abs(this.black - this.white) >= MIN_CONTRAST
        }

        /** Works for either polarity. An invalid calibration reads as 0. */
        normalize(raw: number): number {
            if (!this.isValid()) return 0
            return Math.round(clamp((raw - this.white) * 1000 / (this.black - this.white), 0, 1000))
        }
    }

    export const leftCal = new SensorCalibration()
    export const rightCal = new SensorCalibration()

    export function calibrationValid(): boolean {
        return leftCal.isValid() && rightCal.isValid()
    }

    const STORE_KEY = "smartBotCal"

    /** Keep the calibration in flash memory, also while the power is off. */
    export function saveCalibration(): boolean {
        if (!calibrationValid()) return false
        settings.writeNumberArray(STORE_KEY, [leftCal.white, leftCal.black, rightCal.white, rightCal.black])
        return true
    }

    export function loadCalibration(): boolean {
        const v = settings.readNumberArray(STORE_KEY)
        if (!v || v.length != 4) return false
        leftCal.setWhite(v[0])
        leftCal.setBlack(v[1])
        rightCal.setWhite(v[2])
        rightCal.setBlack(v[3])
        return calibrationValid()
    }

    /** Average of 20 readings per sensor, taken over about 100 ms. */
    export function capture(black: boolean) {
        let l = 0
        let r = 0
        for (let i = 0; i < 20; i++) {
            l += readPin(0)
            r += readPin(1)
            basic.pause(5)
        }
        l = Math.round(l / 20)
        r = Math.round(r / 20)
        if (black) {
            leftCal.setBlack(l)
            rightCal.setBlack(r)
        } else {
            leftCal.setWhite(l)
            rightCal.setWhite(r)
        }
    }

    /** Range of one sensor during a sweep. sign: +1 black reads higher, -1 lower. */
    export class SweepRange {
        lo: number
        hi: number

        constructor(raw: number) {
            this.restart(raw)
        }

        restart(raw: number) {
            this.lo = raw
            this.hi = raw
        }

        add(raw: number) {
            this.lo = Math.min(this.lo, raw)
            this.hi = Math.max(this.hi, raw)
        }

        seen(): boolean {
            return this.hi - this.lo >= MIN_CONTRAST
        }

        white(sign: number): number { return sign > 0 ? this.lo : this.hi }
        black(sign: number): number { return sign > 0 ? this.hi : this.lo }

        /** 0 = whitest reading so far, 1 = blackest. */
        level(raw: number, sign: number): number {
            return this.hi == this.lo ? 0 : (raw - this.white(sign)) / (this.black(sign) - this.white(sign))
        }
    }

    /**
     * Swing over the line until each sensor has crossed it completely, then
     * return to the line. Start with the line between the sensors; a sensor may
     * touch the line. Each swing ends after maxMs at the latest.
     */
    export function autoCalibrate(speed: number, maxMs: number): boolean {
        const token = beginNav()
        if (token == 0) return false
        leftCal.reset()
        rightCal.reset()
        let l = readPin(0)
        let r = readPin(1)
        const left = new SweepRange(l)
        const right = new SweepRange(r)
        // Swinging left takes the left sensor to white, so the right sensor's
        // extreme that is furthest from it must be black.
        let sign = 0
        // 0: swing left until the right sensor has crossed
        // 1: swing right until the left sensor has crossed
        // 2: swing left until the left sensor is on the line again
        for (let phase = 0; phase < 3; phase++) {
            const dir = phase == 1 ? 1 : -1
            const limit = phase == 0 ? maxMs : maxMs * 2
            const t0 = input.runningTime()
            // The left sensor is on white now; forget an edge seen at the start.
            if (phase == 1) left.restart(l)
            while (input.runningTime() - t0 < limit) {
                if (!ownsNav(token)) return false
                writeDrive(dir * speed, -dir * speed, 5)
                l = readPin(0)
                r = readPin(1)
                left.add(l)
                right.add(r)
                if (phase == 0 && right.seen()) sign = right.hi - l > l - right.lo ? 1 : -1
                if (phase == 0 && right.seen() && right.level(r, sign) < 0.3) break
                if (phase == 1 && left.seen() && left.level(l, sign) < 0.3) break
                if (phase == 2 && left.seen() && left.level(l, sign) > 0.6) break
                basic.pause(5)
            }
            if (sign == 0) break
        }
        endNav(token, false)
        if (sign == 0) return false
        leftCal.setWhite(left.white(sign))
        leftCal.setBlack(left.black(sign))
        rightCal.setWhite(right.white(sign))
        rightCal.setBlack(right.black(sign))
        return calibrationValid()
    }
}
