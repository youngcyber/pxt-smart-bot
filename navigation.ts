// Line following loop, junctions, turns and gap recovery.

namespace smartCore {
    /** Counts each physical junction once. No hardware access. */
    export class JunctionDetector {
        confirm: number
        lockMs: number
        count: number
        inside: boolean
        /** How long both sensors have been black without a break. */
        blackMs: number
        private streak: number
        private lockStart: number
        private blackStart: number
        private wasBlack: boolean

        constructor() {
            this.confirm = 2
            this.lockMs = 200
            this.reset()
        }

        reset() {
            this.count = 0
            this.inside = false
            this.blackMs = 0
            this.streak = 0
            this.lockStart = 0
            this.blackStart = 0
            this.wasBlack = false
        }

        /** Returns 1 on entry, -1 on exit, otherwise 0. */
        update(bothBlack: boolean, now: number): number {
            if (bothBlack && !this.wasBlack) this.blackStart = now
            this.wasBlack = bothBlack
            this.blackMs = bothBlack ? now - this.blackStart : 0

            if (bothBlack == this.inside) {
                this.streak = 0
                return 0
            }
            this.streak++
            if (this.streak < this.confirm) return 0
            if (this.inside && now - this.lockStart < this.lockMs) return 0
            this.streak = 0
            this.inside = bothBlack
            if (!bothBlack) return -1
            this.lockStart = now
            this.count++
            return 1
        }

        /** After a turn: whatever is under the sensors now is already counted. */
        holdAsCounted(now: number) {
            this.inside = true
            this.streak = 0
            this.lockStart = now
            this.wasBlack = false
            this.blackMs = 0
        }
    }

    export const junction = new JunctionDetector()
    export let junctionThreshold = 500
    /** One-shot flag for the "junction detected" block. */
    let junctionFlag = false

    /**
     * Finds a 90 degree corner or side branch: the sensor on that side is fully
     * on black while the other one is not. With sensors close to the line, one
     * sensor often touches the line it follows, so "black" alone is not enough,
     * and the outer sensor may touch the old line while the robot swings in.
     * No hardware access.
     */
    export class CornerDetector {
        confirm: number
        /** The inner sensor must read more than this. */
        level: number
        /** The outer sensor must read less than this. */
        outerMax: number
        private streak: number

        constructor() {
            this.confirm = 2
            this.level = 900
            this.outerMax = 750
            this.streak = 0
        }

        reset() { this.streak = 0 }

        update(inner: number, outer: number, threshold: number): boolean {
            this.streak = inner > Math.max(threshold, this.level) && outer < Math.max(threshold, this.outerMax) ? this.streak + 1 : 0
            return this.streak >= this.confirm
        }
    }

    export const corner = new CornerDetector()
    /** Corners are ignored for this long, while the robot settles on the line. */
    export let cornerDelayMs = 150

    // Follower settings
    export let mode = 2
    export let baseSpeed = 40
    export let correctionSpeed = 25
    export let whitePolicy = 0
    export let blackPolicy = 0
    /** Steering strength for the "last side" policies, in % of full error. */
    export let memoryPercent = 100
    export let steeringSign = 1
    export let allowReverse = true
    export let intervalMs = 10

    // Navigation settings
    export let keepRolling = false
    export let turnSpeed = 35
    export let advanceMs = 250
    export let turn90Ms = 350
    /** Inner wheel in % of the outer one while turning: -100 spins on the spot, 0 pivots on the inner wheel. */
    export let turnInner = -100
    export let finishMs = 300
    export let recoveryEnabled = false
    export let maxGapMs = 600
    export let recoverySpeed = 30
    export let lastNavOk = true

    // History
    /** +1 the line was last seen on the left, -1 on the right. */
    export let lastSide = 0
    let whiteStart = -1
    let lastStepUs = -1
    let lastTickUs = -1
    export let loopLastMs = 0
    export let loopAvgMs = 0
    export let loopMaxMs = 0

    export function setMode(v: number) { mode = v }
    export function setBaseSpeed(v: number) { baseSpeed = clamp(v, 0, 100) }
    export function setCorrectionSpeed(v: number) { correctionSpeed = clamp(v, 0, 100) }
    export function setPolicies(white: number, black: number) { whitePolicy = white; blackPolicy = black }
    export function setMemoryPercent(v: number) { memoryPercent = clamp(v, 0, 100) }
    export function setSteeringSign(v: number) { steeringSign = v < 0 ? -1 : 1 }
    export function setAllowReverse(v: boolean) { allowReverse = v }
    export function setIntervalMs(v: number) { intervalMs = clamp(v, 5, 100) }
    export function setKeepRolling(v: boolean) { keepRolling = v }
    export function setTurn(speed: number, advance: number) {
        learnedQuarterMs = 0
        turnSpeed = clamp(speed, 10, 100)
        advanceMs = clamp(advance, 0, 2000)
    }
    export function setTurnInner(percent: number) {
        turnInner = clamp(percent, -100, 80)
        learnedQuarterMs = 0
    }
    /** Wheel speeds for a turn. dir: +1 left, -1 right. */
    function turnDrive(dir: number, speed: number) {
        const inner = speed * turnInner / 100
        if (dir > 0) writeDrive(inner, speed, intervalMs)
        else writeDrive(speed, inner, intervalMs)
    }
    export function setTurn90(ms: number) {
        turn90Ms = clamp(ms, 50, 3000)
        learnedQuarterMs = 0
    }
    export function setFinishMs(ms: number) { finishMs = clamp(ms, 50, 5000) }
    export function setRecovery(on: boolean, gapMs: number, speed: number) {
        recoveryEnabled = on
        maxGapMs = clamp(gapMs, 50, 5000)
        recoverySpeed = clamp(speed, 10, 100)
    }
    export function setJunction(threshold: number, confirm: number, lockMs: number) {
        junctionThreshold = clamp(threshold, 50, 950)
        junction.confirm = clamp(Math.round(confirm), 1, 10)
        junction.lockMs = clamp(lockMs, 0, 3000)
    }
    export function setCornerLevels(inner: number, outer: number) {
        corner.level = clamp(inner, 0, 1000)
        corner.outerMax = clamp(outer, 0, 1000)
    }
    export function setCorner(confirm: number, delayMs: number) {
        corner.confirm = clamp(Math.round(confirm), 1, 20)
        cornerDelayMs = clamp(delayMs, 0, 5000)
    }
    export function resetJunctions() {
        junction.reset()
        junctionFlag = false
    }
    export function takeJunctionFlag(): boolean {
        const f = junctionFlag
        junctionFlag = false
        return f
    }

    export function resetFollower() {
        pd.reset()
        adaptive.reset()
        lastStepUs = -1
        whiteStart = -1
    }

    export function resetTiming() {
        loopLastMs = 0
        loopAvgMs = 0
        loopMaxMs = 0
        lastStepUs = -1
    }

    /** Microseconds between two clock readings; the clock wraps at 2^30. */
    export function elapsedUs(from: number, to: number): number {
        return (to - from) & 0x3fffffff
    }

    /** Sleep until the next control tick. Always yields to other code. */
    export function waitTick() {
        let remaining = intervalMs
        if (lastTickUs >= 0) {
            remaining = intervalMs - elapsedUs(lastTickUs, input.runningTimeMicros()) / 1000
        }
        basic.pause(clamp(Math.round(remaining), 1, intervalMs))
        lastTickUs = input.runningTimeMicros()
    }

    /** Measured seconds since the previous control step; 0 for the first one. */
    function measureDt(): number {
        const now = input.runningTimeMicros()
        const us = lastStepUs < 0 ? 0 : elapsedUs(lastStepUs, now)
        lastStepUs = now
        if (us > 0 && us < 1000000) {
            loopLastMs = us / 1000
            loopAvgMs = loopAvgMs == 0 ? loopLastMs : loopAvgMs * 0.95 + loopLastMs * 0.05
            loopMaxMs = Math.max(loopMaxMs, loopLastMs)
        }
        return us / 1000000
    }

    /** How long neither sensor has seen any line. */
    export function whiteMs(): number {
        return whiteStart < 0 ? 0 : input.runningTime() - whiteStart
    }

    /** Sample, then update the line history. Returns the junction event. */
    function senseAndTrack(): number {
        sample()
        const now = input.runningTime()
        const faint = blackThreshold * 0.4
        if (normLeft < faint && normRight < faint) {
            if (whiteStart < 0) whiteStart = now
        } else {
            whiteStart = -1
        }
        const e = normLeft - normRight
        if (e > 300) lastSide = 1
        else if (e < -300) lastSide = -1
        const ev = junction.update(normLeft > junctionThreshold && normRight > junctionThreshold, now)
        if (ev == 1) junctionFlag = true
        return ev
    }

    /** One control update with the given mode. Returns the junction event. */
    function controlStep(stepMode: number, speed: number): number {
        const dt = measureDt()
        const ev = senseAndTrack()
        const pattern = patternOf(normLeft, normRight, blackThreshold)
        const noLine = whiteStart >= 0

        let policy = -1
        if (pattern == 3) policy = blackPolicy
        else if (stepMode == 0 ? pattern == 0 : noLine) policy = whitePolicy

        let error = normLeft - normRight
        if (policy == 0) error = 0
        else if (policy == 1) error = lastSide * 10 * memoryPercent

        if (policy == 2) {
            pd.reset()
            writeDrive(0, 0, dt * 1000)
            return ev
        }

        let correction = 0
        if (stepMode == 0) {
            pd.error = error
            const steer = policy == 1 ? lastSide * memoryPercent / 100 : ifElseSteer(pattern)
            correction = steer * correctionSpeed
            pd.correction = correction
        } else {
            correction = pd.update(error, dt, stepMode >= 2)
            if (stepMode == 3) speed = Math.min(speed, adaptive.update(error, pd.derivative, dt))
        }
        const out = mix(speed, correction * steeringSign, allowReverse)
        writeDrive(out[0], out[1], dt * 1000)
        return ev
    }

    /** One non-blocking update, for use in the student's own loop. */
    export function followStep(stepMode: number, speed: number) {
        if (navActive || emergency) return
        if (!calibrationValid()) {
            failSafe()
            return
        }
        owner++
        controlStep(stepMode, speed)
        debugTick()
    }

    function modeSpeed(): number {
        return mode == 3 ? adaptive.max : baseSpeed
    }

    /** Stop after a failure. During a mission this also latches the ERROR state. */
    export function failSafe() {
        lastNavOk = false
        stopMotors()
        missionFailed()
    }

    function finish(token: number, ok: boolean): boolean {
        if (!ownsNav(token)) {
            // Someone else took the motors; leave them alone.
            lastNavOk = false
            return false
        }
        lastNavOk = ok
        if (ok) endNav(token, keepRolling)
        else failSafe()
        return ok
    }

    /** Common start for navigation that needs working sensors. */
    function start(): number {
        if (!calibrationValid()) {
            failSafe()
            return 0
        }
        const token = beginNav()
        if (token == 0) lastNavOk = false
        return token
    }

    /** One pass of a blocking loop: false when it must end. */
    function alive(token: number, startMs: number, timeoutMs: number): boolean {
        return ownsNav(token) && !missionTimedOut()
            && input.runningTime() - startMs < timeoutMs
    }

    /**
     * Follow the line until something happens.
     * goal: 0 = n junction entries, 1 = finish area, 2 = line lost,
     *       3 = past n junctions, 4 = time elapsed,
     *       5 = corner on one side (n: +1 left, -1 right)
     */
    export function follow(goal: number, n: number, timeoutMs: number): boolean {
        const token = start()
        if (token == 0) return false
        resetFollower()
        missionAuto(goal == 0 || goal == 5 ? 2 : 1)
        const t0 = input.runningTime()
        let entered = 0
        // A corner counts only after its sensor has been off the line.
        let offLine = 0
        corner.reset()
        while (alive(token, t0, timeoutMs)) {
            let speed = modeSpeed()
            const white = whiteMs()
            if (recoveryEnabled && goal != 2 && white > 100) {
                missionAuto(6)
                speed = Math.min(speed, recoverySpeed)
                if (white > maxGapMs) {
                    missionAuto(7)
                    if (!searchLoop(token, 1500)) break
                    missionAuto(goal == 0 || goal == 5 ? 2 : 1)
                    resetFollower()
                }
            } else if (missionStateIs(6)) {
                missionAuto(goal == 0 || goal == 5 ? 2 : 1)
            }

            const ev = controlStep(mode, speed)
            if (ev == 1) {
                entered++
                if (goal == 0 && entered >= n) return finish(token, true)
                if (goal == 3) missionAuto(3)
            } else if (ev == -1) {
                if (goal == 3 && entered >= n) {
                    missionAuto(1)
                    return finish(token, true)
                }
                if (goal == 3) missionAuto(1)
            }
            if (goal == 5) {
                const inner = n > 0 ? normLeft : normRight
                const outer = n > 0 ? normRight : normLeft
                if (offLine < 2) offLine = inner < blackThreshold ? offLine + 1 : 0
                else if (input.runningTime() - t0 >= cornerWait()
                    && corner.update(inner, outer, blackThreshold)) return finish(token, true)
            }
            if (goal == 1 && junction.blackMs >= finishMs) return finish(token, true)
            if (goal == 2 && whiteMs() >= maxGapMs) return finish(token, true)
            debugTick()
            waitTick()
        }
        return finish(token, goal == 4 && ownsNav(token) && !missionTimedOut()
            && input.runningTime() - t0 >= timeoutMs)
    }

    /**
     * Rotate until the sensor on the turning side finds a line.
     * dir: +1 left, -1 right. Lines seen before blindMs are ignored.
     */
    function rotateToLine(token: number, dir: number, blindMs: number, t0: number, timeoutMs: number): boolean {
        const rotateStart = input.runningTime()
        // 0 = leave the old line, 1 = look for the target, 2 = centre on it
        let phase = 0
        let streak = 0
        let alignStart = 0
        while (alive(token, t0, timeoutMs)) {
            const s = phase == 2 ? Math.max(20, turnSpeed * 0.7) : turnSpeed
            turnDrive(dir, s)
            waitTick()
            senseForTurn()
            const inner = (dir > 0 ? normLeft : normRight) > blackThreshold
            const outer = (dir > 0 ? normRight : normLeft) > blackThreshold
            const now = input.runningTime()
            if (phase == 0) {
                streak = inner ? 0 : streak + 1
                if (streak >= 2 && now - rotateStart >= blindMs) {
                    phase = 1
                    streak = 0
                }
            } else if (phase == 1) {
                // A pivot swings the outer sensor onto the new line first.
                streak = inner || (outer && turnInner > -50) ? streak + 1 : 0
                if (streak >= 2) {
                    phase = 2
                    alignStart = now
                }
            } else if (!inner || outer || now - alignStart > 400) {
                lastSide = 0
                return true
            }
            debugTick()
        }
        return false
    }

    function senseForTurn() {
        sample()
    }

    function settleAfterTurn() {
        junction.holdAsCounted(input.runningTime())
        resetFollower()
    }

    /** kind: 0 = side branch, 1 = turn around. */
    export function turnToLine(dir: number, kind: number, timeoutMs: number): boolean {
        const token = start()
        if (token == 0) return false
        missionAuto(dir > 0 ? 4 : 5)
        const t0 = input.runningTime()
        while (kind == 0 && alive(token, t0, timeoutMs) && input.runningTime() - t0 < advanceMs) {
            writeDrive(turnSpeed, turnSpeed, intervalMs)
            waitTick()
        }
        // A pivot at a T sweeps the outer sensor over the line that goes straight
        // on. Half a quarter turn must pass before a line can be the new one.
        const pivot = kind == 0 && turnInner > -50
        const blind = pivot ? quarterMs() * 0.5 : (kind == 0 ? turn90Ms * 0.3 : turn90Ms * 1.3)
        const turnStart = input.runningTime()
        const ok = rotateToLine(token, dir, blind, t0, timeoutMs)
        if (ok && pivot) {
            const took = input.runningTime() - turnStart - advanceMs
            learnedQuarterMs = learnedQuarterMs > 0 ? (learnedQuarterMs + took) / 2 : took
        }
        if (ok) {
            settleAfterTurn()
            missionAuto(1)
        }
        return finish(token, ok)
    }

    /**
     * Corners are ignored for a while after a block starts. Once a pivot turn
     * has been timed, that while is a share of it: the robot then covers the
     * same distance whatever the battery gives.
     */
    function cornerWait(): number {
        return learnedQuarterMs > 0 && turnInner > -50 ? learnedQuarterMs * cornerShare : cornerDelayMs
    }
    export let cornerShare = 0.35

    /** Time the last corner turns really took; 0 = none yet. */
    export let learnedQuarterMs = 0

    /** Expected time for a quarter turn with the current settings. */
    export function quarterMs(): number {
        return learnedQuarterMs > 0 ? learnedQuarterMs : turn90Ms * 2 / (1 - turnInner / 100)
    }

    /** Follow the line to the next corner on one side, then take it. */
    export function followAndTurn(dir: number, timeoutMs: number): boolean {
        // Roll from the corner into the turn without stopping in between.
        const keep = keepRolling
        keepRolling = true
        const found = follow(5, dir, timeoutMs)
        keepRolling = keep
        return found && turnToLine(dir, 0, 2000)
    }

    /** Open-loop turn by time only. Needs no line and no calibration. */
    export function turnTimed(dir: number, quarterTurns: number) {
        const token = beginNav()
        missionAuto(dir > 0 ? 4 : 5)
        const t0 = input.runningTime()
        const ms = turn90Ms * quarterTurns
        while (alive(token, t0, ms)) {
            writeDrive(-dir * turnSpeed, dir * turnSpeed, intervalMs)
            waitTick()
        }
        settleAfterTurn()
        finish(token, !missionTimedOut())
    }

    /** Go straight until either sensor sees the line again. */
    export function crossGap(timeoutMs: number): boolean {
        const token = start()
        if (token == 0) return false
        missionAuto(6)
        const t0 = input.runningTime()
        let leftLine = false
        while (alive(token, t0, timeoutMs)) {
            sample()
            const seen = patternOf(normLeft, normRight, blackThreshold) != 0
            if (!seen) leftLine = true
            if (seen && leftLine) {
                resetFollower()
                missionAuto(1)
                return finish(token, true)
            }
            writeDrive(recoverySpeed, recoverySpeed, intervalMs)
            debugTick()
            waitTick()
        }
        return finish(token, false)
    }

    /** Sweep towards the last known side first, then wider to each side. */
    function searchLoop(token: number, timeoutMs: number): boolean {
        const t0 = input.runningTime()
        let dir = lastSide == 0 ? 1 : lastSide
        let sweepMs = turn90Ms * 0.7
        let sweepStart = t0
        while (alive(token, t0, timeoutMs)) {
            sample()
            if (patternOf(normLeft, normRight, blackThreshold) != 0) return true
            const now = input.runningTime()
            if (now - sweepStart >= sweepMs) {
                dir = -dir
                sweepMs = sweepMs * 2
                sweepStart = now
            }
            writeDrive(-dir * recoverySpeed, dir * recoverySpeed, intervalMs)
            debugTick()
            waitTick()
        }
        return false
    }

    export function searchLine(timeoutMs: number): boolean {
        const token = start()
        if (token == 0) return false
        missionAuto(7)
        const ok = searchLoop(token, timeoutMs)
        if (ok) {
            resetFollower()
            missionAuto(1)
        }
        return finish(token, ok)
    }
}
