// Open the serial console to see the graph. Slide the robot over the line by hand.
basic.forever(function () {
    serial.writeValue("left", smartBot.rawSensor(smartBot.Side.Left))
    serial.writeValue("right", smartBot.rawSensor(smartBot.Side.Right))
    basic.pause(100)
})
