// Adaptive PD: fast when calm, slow when steering hard.
// A: calibrate (line between the sensors). B: start or stop.
let running = false
smartBot.initialize()
smartBot.setGains(0.05, 0.001)
smartBot.setAdaptiveSpeed(35, 70)
smartBot.tuneAdaptive(100, 60)
input.onButtonPressed(Button.A, function () {
    running = false
    smartBot.autoCalibrate(30, 1000)
    if (smartBot.isCalibrationValid()) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.showIcon(IconNames.No)
    }
})
input.onButtonPressed(Button.B, function () {
    running = !(running)
    if (running) {
        smartBot.resetPD()
    } else {
        smartBot.stop()
    }
})
while (true) {
    if (running) {
        smartBot.followAdaptivePD()
    }
    smartBot.waitForNextUpdate()
}
