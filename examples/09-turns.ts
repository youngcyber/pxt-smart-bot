// Turn left at the first junction, right at the next, then turn around.
smartBot.initialize()
smartBot.setBaseSpeed(40)
smartBot.setGains(0.05, 0.001)
smartBot.setTurn(35, 250)
smartBot.setTurn90Time(350)
input.onButtonPressed(Button.A, function () {
    smartBot.autoCalibrate(30, 1000)
})
input.onButtonPressed(Button.B, function () {
    smartBot.startMission(30000)
    smartBot.followToJunction(1, 8000)
    smartBot.turnUntilLine(smartBot.Side.Left, 2000)
    smartBot.followToJunction(1, 8000)
    smartBot.turnUntilLine(smartBot.Side.Right, 2000)
    smartBot.followFor(1000)
    smartBot.turnAround(3000)
    if (smartBot.navigationSucceeded()) {
        smartBot.finishMission()
        basic.showIcon(IconNames.Yes)
    } else {
        basic.showIcon(IconNames.No)
    }
})
