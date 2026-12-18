// A: both sensors on white. B: both sensors on black. A+B: automatic, line between the sensors.
input.onButtonPressed(Button.A, function () {
    smartBot.captureWhite()
    basic.showString("W")
})
input.onButtonPressed(Button.B, function () {
    smartBot.captureBlack()
    basic.showString("B")
})
input.onButtonPressed(Button.AB, function () {
    smartBot.autoCalibrate(30, 1000)
    if (smartBot.isCalibrationValid()) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.showIcon(IconNames.No)
    }
    // Write these numbers down for the "calibrate left sensor white black" block.
    serial.writeValue("whiteL", smartBot.storedWhite(smartBot.Side.Left))
    serial.writeValue("blackL", smartBot.storedBlack(smartBot.Side.Left))
    serial.writeValue("whiteR", smartBot.storedWhite(smartBot.Side.Right))
    serial.writeValue("blackR", smartBot.storedBlack(smartBot.Side.Right))
})
