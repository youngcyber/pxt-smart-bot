// Compiled only when this repository is opened as a project.
// The automated tests are in tests/ (npm test); this is the on-robot self check.
// A: auto calibrate. B: follow the line for 3 seconds. A+B: spin the wheels.
smartBot.initialize()
smartBot.setGains(0.05, 0.001)
input.onButtonPressed(Button.A, function () {
    smartBot.autoCalibrate(30, 1000)
    if (smartBot.isCalibrationValid()) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.showIcon(IconNames.No)
    }
})
input.onButtonPressed(Button.B, function () {
    smartBot.followFor(3000)
    basic.showNumber(Math.round(smartBot.loopTime(smartBot.LoopStat.Longest)))
})
input.onButtonPressed(Button.AB, function () {
    smartBot.forwardFor(40, 1000)
})
