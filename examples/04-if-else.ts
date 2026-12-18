// If-Else: three fixed actions, so the robot zigzags.
// A: calibrate (line between the sensors). B: start or stop.
let running = false
smartBot.initialize()
smartBot.setIfElse(40, 25)
smartBot.setPolicies(smartBot.BothWhitePolicy.Straight, smartBot.BothBlackPolicy.Straight)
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
        smartBot.followIfElse()
    }
    smartBot.waitForNextUpdate()
}
