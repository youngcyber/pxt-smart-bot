// Analog reflectance sensors. The micro:bit ADC returns 0..1023.

namespace smartCore {
    // Yahboom board: left RPR220 on P2, right on P1, each with a 10 k pull-up
    // to 3.3 V, so black reads high and white reads low.
    export let leftPin: AnalogPin = AnalogPin.P2
    export let rightPin: AnalogPin = AnalogPin.P1
    /** Normalized value above this counts as black. */
    export let blackThreshold = 500
    /** 0 = no filter; otherwise the weight in % of the previous value. */
    export let filterPercent = 0

    // Latest sample pair, refreshed by sample().
    export let rawLeft = 0
    export let rawRight = 0
    export let normLeft = 0
    export let normRight = 0
    let primed = false

    export function setPins(left: AnalogPin, right: AnalogPin) {
        leftPin = left
        rightPin = right
        primed = false
    }

    export function setThreshold(v: number) { blackThreshold = clamp(v, 50, 950) }

    export function setFilter(v: number) {
        filterPercent = clamp(v, 0, 90)
        primed = false
    }

    export function readPin(side: number): number {
        return pins.analogReadPin(side == 0 ? leftPin : rightPin)
    }

    /** Read both sensors once so every calculation uses the same pair. */
    export function sample() {
        const l = readPin(0)
        const r = readPin(1)
        const k = primed ? filterPercent / 100 : 0
        rawLeft = rawLeft * k + l * (1 - k)
        rawRight = rawRight * k + r * (1 - k)
        primed = true
        normLeft = leftCal.normalize(rawLeft)
        normRight = rightCal.normalize(rawRight)
        if (lightsOn) showLights()
    }

    // The two small LEDs beside the sensors hang on PWM outputs 7 (left) and
    // 6 (right), lit when the output is low. They show what each sensor sees.
    export let lightsOn = true
    let lightsShown = -1

    function showLights() {
        const p = calibrationValid() ? patternOf(normLeft, normRight, blackThreshold)
            : patternOf(rawLeft, rawRight, 500)
        if (p == lightsShown) return
        lightsShown = p
        pcaWrite(6, [p & 2 ? 0 : 4095, p & 1 ? 0 : 4095])
    }

    export function setLights(on: boolean) {
        lightsOn = on
        lightsShown = -1
        if (!on) pcaWrite(6, [4095, 4095])
    }

    /** The two large RGB lamps: outputs 0 red, 1 green, 2 blue. Each 0..255. */
    export function headlights(r: number, g: number, b: number) {
        pcaWrite(0, [clamp(r, 0, 255) * 16, clamp(g, 0, 255) * 16, clamp(b, 0, 255) * 16])
    }

    /** Distance in cm from the ultrasonic module (trigger P14, echo P15); 0 = nothing seen. */
    export function sonarCm(): number {
        pins.setPull(DigitalPin.P14, PinPullMode.PullNone)
        pins.digitalWritePin(DigitalPin.P14, 0)
        control.waitMicros(2)
        pins.digitalWritePin(DigitalPin.P14, 1)
        control.waitMicros(15)
        pins.digitalWritePin(DigitalPin.P14, 0)
        // 12 ms is about 2 m there and back
        const us = pins.pulseIn(DigitalPin.P15, PulseValue.High, 12000)
        return Math.round(us / 58)
    }

    /** 0 both white, 1 left black, 2 right black, 3 both black. */
    export function patternOf(left: number, right: number, threshold: number): number {
        return (left > threshold ? 1 : 0) + (right > threshold ? 2 : 0)
    }
}
