// Stop at the third junction and show the count.
smartBot.initialize()
smartBot.setNavigationMode(smartBot.FollowMode.PD)
smartBot.setBaseSpeed(40)
smartBot.setGains(0.05, 0.001)
smartBot.configureJunction(500, 2, 200)
input.onButtonPressed(Button.A, function () {
    smartBot.autoCalibrate(30, 1000)
})
input.onButtonPressed(Button.B, function () {
    smartBot.resetJunctionCount()
    smartBot.followToJunction(3, 15000)
    if (smartBot.navigationSucceeded()) {
        basic.showNumber(smartBot.junctionCount())
    } else {
        basic.showIcon(IconNames.No)
    }
})
