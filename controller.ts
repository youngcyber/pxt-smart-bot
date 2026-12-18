// Line controllers. This file has no hardware access.
// Convention: error = left - right, and a positive correction steers left.

namespace smartCore {
    /** A gap between updates longer than this restarts the derivative. */
    const MAX_DT = 0.2

    export class PdController {
        kp: number
        kd: number
        /** Weight in % of the previous derivative. */
        derivativeFilter: number
        maxCorrection: number
        error: number
        derivative: number
        correction: number
        private hasPrevious: boolean

        constructor() {
            this.kp = 0.05
            this.kd = 0
            this.derivativeFilter = 30
            this.maxCorrection = 100
            this.reset()
        }

        reset() {
            this.error = 0
            this.derivative = 0
            this.correction = 0
            this.hasPrevious = false
        }

        /** dt is in seconds, so Kd is in % per (error unit / second). */
        update(error: number, dt: number, useD: boolean): number {
            if (this.hasPrevious && dt > 0 && dt <= MAX_DT) {
                const rawD = (error - this.error) / dt
                const k = this.derivativeFilter / 100
                this.derivative = this.derivative * k + rawD * (1 - k)
            } else {
                this.derivative = 0
            }
            this.error = error
            this.hasPrevious = true
            const c = this.kp * error + (useD ? this.kd * this.derivative : 0)
            this.correction = clamp(c, -this.maxCorrection, this.maxCorrection)
            return this.correction
        }
    }

    /** Slows down at once when steering is busy, speeds up gradually when calm. */
    export class AdaptiveSpeed {
        enabled: boolean
        min: number
        max: number
        /** 0..200 % */
        sensitivity: number
        /** % per second */
        accel: number
        speed: number

        constructor() {
            this.enabled = false
            this.min = 35
            this.max = 70
            this.sensitivity = 100
            this.accel = 60
            this.speed = 35
        }

        reset() {
            this.speed = this.min
        }

        update(error: number, derivative: number, dt: number): number {
            // A full-scale error, or a full swing within 50 ms, is 100% busy.
            const busy = Math.abs(error) / 1000 + Math.abs(derivative) / 20000
            const severity = clamp(busy * this.sensitivity / 100, 0, 1)
            const target = this.max - (this.max - this.min) * severity
            if (target <= this.speed) this.speed = target
            else this.speed = Math.min(target, this.speed + this.accel * clamp(dt, 0, 0.05))
            this.speed = clamp(this.speed, this.min, this.max)
            return this.speed
        }
    }

    /** If-Else steering: +1 steer left, -1 steer right, 0 straight. */
    export function ifElseSteer(pattern: number): number {
        if (pattern == 1) return 1
        if (pattern == 2) return -1
        return 0
    }

    export const pd = new PdController()
    export const adaptive = new AdaptiveSpeed()
}
