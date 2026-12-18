// Example course: pass 1 junction, left at the next, right at a T-junction, stop in the finish area.
// Change the order of the blocks to match your own course.
smartBot.initialize()
smartBot.setNavigationMode(smartBot.FollowMode.AdaptivePD)
smartBot.setGains(0.05, 0.001)
smartBot.setAdaptiveSpeed(35, 70)
smartBot.setTurn(35, 250)
smartBot.setFinishArea(300)
smartBot.setAfterNavigation(smartBot.AfterNavigation.KeepRolling)
input.onButtonPressed(Button.A, function () {
    smartBot.autoCalibrate(30, 1000)
    if (smartBot.isCalibrationValid()) {
        basic.showIcon(IconNames.Yes)
    } else {
        basic.showIcon(IconNames.No)
    }
})
input.onButtonPressed(Button.B, function () {
    basic.clearScreen()
    smartBot.startMission(60000)
    smartBot.passJunctions(1, 10000)
    smartBot.followToJunction(1, 10000)
    smartBot.turnUntilLine(smartBot.Side.Left, 2000)
    smartBot.followToJunction(1, 10000)
    smartBot.turnUntilLine(smartBot.Side.Right, 2000)
    smartBot.followUntil(smartBot.NavEvent.FinishArea, 20000)
    if (smartBot.navigationSucceeded()) {
        smartBot.finishMission()
        basic.showNumber(Math.round(smartBot.missionTime() / 1000))
    } else {
        basic.showIcon(IconNames.No)
    }
})
input.onGesture(Gesture.LogoDown, function () {
    smartBot.emergencyStop()
})
