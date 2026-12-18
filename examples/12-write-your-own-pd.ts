// The same PD algorithm built from basic blocks. Change it and compare.
let running = false
let error = 0
let previousError = 0
let derivative = 0
let correction = 0
let now = 0
let previousTime = 0
let seconds = 0
let Kp = 0.05
let Kd = 0.001
let baseSpeed = 40
smartBot.initialize()
input.onButtonPressed(Button.A, function () {
    running = false
    smartBot.autoCalibrate(30, 1000)
})
input.onButtonPressed(Button.B, function () {
    running = !(running)
    if (!(running)) {
        smartBot.stop()
    }
})
while (true) {
    now = input.runningTimeMicros()
    seconds = (now - previousTime) / 1000000
    previousTime = now
    if (running) {
        error = smartBot.lineError()
        derivative = 0
        if (seconds > 0 && seconds < 0.2) {
            derivative = (error - previousError) / seconds
        }
        previousError = error
        correction = Kp * error + Kd * derivative
        smartBot.drive(baseSpeed - correction, baseSpeed + correction)
    }
    smartBot.waitForNextUpdate()
}
