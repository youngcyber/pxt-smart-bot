// Measures how fast this car is, so the competition program can be set for it.
// Put the car on the floor with a full battery and press A: it drives for 2 seconds.
// Measure the distance in cm. In your race program set: power = 4500 / distance.
// Press B to check a setting: the car should now drive about 45 cm.
let power = 100
smartBot.initialize()
input.onButtonPressed(Button.A, function () {
    smartBot.forwardFor(50, 2000)
})
input.onButtonPressed(Button.B, function () {
    smartBot.forwardFor(50 * power / 100, 2000)
})
