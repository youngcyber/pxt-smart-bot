// Mission state, and rate-limited serial diagnostics.

namespace smartCore {
    const IDLE = 0
    const FOLLOW_LINE = 1
    const FINISHED = 8
    const ERROR = 9

    export let state = IDLE
    let running = false
    let startMs = 0
    let endMs = 0
    /** 0 = no limit */
    let limitMs = 0

    export function missionStart(timeLimitMs: number) {
        stopMotors()
        clearEmergency()
        resetJunctions()
        resetFollower()
        limitMs = Math.max(0, timeLimitMs)
        startMs = input.runningTime()
        endMs = 0
        running = true
        lastNavOk = true
        state = FOLLOW_LINE
        if (!calibrationValid()) failSafe()
    }

    function missionEnd(finalState: number) {
        if (running) endMs = input.runningTime()
        running = false
        state = finalState
    }

    export function missionFinish() {
        stopMotors()
        missionEnd(FINISHED)
    }

    /** Called by failSafe(): only a running mission latches the emergency stop. */
    export function missionFailed() {
        if (!running) return
        missionEnd(ERROR)
        emergencyStop()
    }

    export function missionReset() {
        stopMotors()
        clearEmergency()
        resetJunctions()
        resetFollower()
        running = false
        startMs = 0
        endMs = 0
        lastNavOk = true
        state = IDLE
    }

    export function missionSetState(s: number) {
        if (s == FINISHED) missionFinish()
        else if (s == ERROR) {
            if (running) failSafe()
            else {
                state = ERROR
                emergencyStop()
            }
        } else state = s
    }

    /** State changes made by the navigation blocks themselves. */
    export function missionAuto(s: number) {
        if (running) state = s
    }

    export function missionStateIs(s: number): boolean {
        return running && state == s
    }

    export function missionTimedOut(): boolean {
        return running && limitMs > 0 && input.runningTime() - startMs >= limitMs
    }

    export function missionElapsed(): number {
        if (running) return input.runningTime() - startMs
        return endMs > 0 ? endMs - startMs : 0
    }

    /** Emergency stop on request. A running mission becomes ERROR. */
    export function requestEmergencyStop() {
        emergencyStop()
        if (running) missionEnd(ERROR)
        lastNavOk = false
    }

    // ---- diagnostics ----

    let debugOn = false
    let debugIntervalMs = 100
    let debugMask = 0
    let lastDebugMs = 0

    export function debugEnable(on: boolean) { debugOn = on }
    export function debugInterval(ms: number) { debugIntervalMs = clamp(ms, 50, 5000) }
    export function debugSelect(item: number, on: boolean) {
        const bit = 1 << item
        debugMask = on ? (debugMask | bit) : (debugMask & ~bit)
    }

    export function debugPrint(item: number) {
        if (item == 0) {
            serial.writeValue("rawL", Math.round(rawLeft))
            serial.writeValue("rawR", Math.round(rawRight))
        } else if (item == 1) {
            serial.writeValue("normL", normLeft)
            serial.writeValue("normR", normRight)
        } else if (item == 2) serial.writeValue("error", Math.round(pd.error))
        else if (item == 3) serial.writeValue("deriv", Math.round(pd.derivative))
        else if (item == 4) {
            serial.writeValue("motorL", Math.round(leftWheel.percent))
            serial.writeValue("motorR", Math.round(rightWheel.percent))
        } else if (item == 5) serial.writeValue("junctions", junction.count)
        else if (item == 6) serial.writeValue("state", state)
        else if (item == 7) {
            serial.writeValue("loopMs", Math.round(loopLastMs * 10) / 10)
            serial.writeValue("loopMaxMs", Math.round(loopMaxMs * 10) / 10)
        }
    }

    /** Called from every control loop; prints at most once per interval. */
    export function debugTick() {
        if (!debugOn || debugMask == 0) return
        const now = input.runningTime()
        if (now - lastDebugMs < debugIntervalMs) return
        lastDebugMs = now
        for (let i = 0; i < 8; i++) {
            if (debugMask & (1 << i)) debugPrint(i)
        }
    }
}
