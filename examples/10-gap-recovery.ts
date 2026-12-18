// The longest white time must be longer than the robot needs to cross a gap.
smartBot.initialize()
smartBot.setBaseSpeed(40)
smartBot.setGains(0.05, 0.001)
smartBot.setGapRecovery(true, 800, 30)
input.onButtonPressed(Button.A, function () {
    smartBot.autoCalibrate(30, 1000)
})
input.onButtonPressed(Button.B, function () {
    smartBot.followToJunction(1, 15000)
    if (smartBot.navigationSucceeded()) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.showIcon(IconNames.No)
    }
})
