// Lift the wheels first. Each wheel should turn FORWARD in turn.
// Wrong wheel: swap the motors. Wrong way: reverse that motor.
smartBot.initialize()
smartBot.setMotorsSwapped(false)
smartBot.setMotorDirection(smartBot.Side.Left, smartBot.MotorDirection.Normal)
smartBot.setMotorDirection(smartBot.Side.Right, smartBot.MotorDirection.Normal)
input.onButtonPressed(Button.A, function () {
    basic.showString("L")
    smartBot.drive(40, 0)
    basic.pause(1000)
    smartBot.stop()
    basic.showString("R")
    smartBot.drive(0, 40)
    basic.pause(1000)
    smartBot.stop()
    basic.clearScreen()
})
input.onButtonPressed(Button.B, function () {
    smartBot.forwardFor(50, 1000)
    smartBot.drive(-40, 40)
    basic.pause(500)
    smartBot.stop()
})
