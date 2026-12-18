/**
 * Competition line-following blocks for the Yahboom micro:bit smart car.
 */
//% color=#087E8B icon="\uf1b9" block="Smart Bot" weight=90
//% groups='["Setup", "Motors", "Sensors", "Calibration", "If–Else Control", "P Control", "PD Control", "Navigation", "Mission", "Car", "Diagnostics"]'
namespace smartBot {

    // ---------------------------------------------------------------- Setup

    /**
     * Stop the motors and clear all counters. Settings and calibration are kept.
     */
    //% blockId=smartbot_init block="initialize robot"
    //% group="Setup" weight=100
    export function initialize(): void {
        smartCore.missionReset()
        smartCore.resetTiming()
    }

    /**
     * Turn this on if the left command moves the right wheel.
     * @param on true when the two motor plugs are exchanged
     */
    //% blockId=smartbot_set_swapped block="swap left and right motors %on"
    //% on.shadow=toggleOnOff on.defl=false
    //% group="Setup" weight=95
    export function setMotorsSwapped(on: boolean): void {
        smartCore.setSwapped(on)
    }

    /**
     * Reverse one motor if it turns the wrong way.
     * @param side which motor
     * @param direction normal or reversed
     */
    //% blockId=smartbot_set_direction block="set %side motor direction %direction"
    //% group="Setup" weight=90
    export function setMotorDirection(side: Side, direction: MotorDirection): void {
        smartCore.setDirection(side, direction)
    }

    /**
     * Choose the analog pins of the two sensors.
     * @param left pin of the left sensor, eg: AnalogPin.P2
     * @param right pin of the right sensor, eg: AnalogPin.P1
     */
    //% blockId=smartbot_set_pins block="set sensors left %left right %right"
    //% left.defl=AnalogPin.P2 right.defl=AnalogPin.P1
    //% group="Setup" weight=85 advanced=true
    export function setSensorPins(left: AnalogPin, right: AnalogPin): void {
        smartCore.setPins(left, right)
    }

    /**
     * Correct a robot that does not drive straight.
     * @param trim raise it if the robot drifts right, lower it if it drifts left, eg: 0
     */
    //% blockId=smartbot_set_trim block="set motor trim %trim"
    //% trim.min=-30 trim.max=30 trim.defl=0
    //% group="Setup" weight=80
    export function setTrim(trim: number): void {
        smartCore.setTrim(trim)
    }

    /**
     * Set the wheel size and top speed used to estimate distances.
     * @param diameter wheel diameter in mm, eg: 42
     * @param rpm wheel speed at 100 percent, eg: 200
     */
    //% blockId=smartbot_set_wheel block="set wheel diameter %diameter mm top speed %rpm RPM"
    //% diameter.min=10 diameter.max=200 diameter.defl=42
    //% rpm.min=10 rpm.max=2000 rpm.defl=200
    //% group="Setup" weight=75 advanced=true
    export function setWheel(diameter: number, rpm: number): void {
        smartCore.setWheel(diameter, rpm)
    }

    /**
     * Set the requested time between control updates. The real time is measured.
     * @param ms time in ms, eg: 10
     */
    //% blockId=smartbot_set_interval block="set control interval %ms ms"
    //% ms.min=5 ms.max=100 ms.defl=10
    //% group="Setup" weight=70 advanced=true
    export function setLoopInterval(ms: number): void {
        smartCore.setIntervalMs(ms)
    }

    /**
     * Limit how fast the motors may speed up. 0 turns the limit off.
     * @param limit percent per second, eg: 0
     */
    //% blockId=smartbot_set_accel block="set motor acceleration limit %limit \\%/s"
    //% limit.min=0 limit.max=2000 limit.defl=0
    //% group="Setup" weight=65 advanced=true
    export function setAccelerationLimit(limit: number): void {
        smartCore.setAccelLimit(limit)
    }

    /**
     * Set the lowest speed at which the wheels really turn.
     * @param speed speed in percent, eg: 0
     */
    //% blockId=smartbot_set_min_speed block="set minimum motor speed %speed \\%"
    //% speed.min=0 speed.max=50 speed.defl=0
    //% group="Setup" weight=60 advanced=true
    export function setMinimumSpeed(speed: number): void {
        smartCore.setMinSpeed(speed)
    }

    /**
     * Change the motor PWM frequency. The car's own software uses 50 Hz.
     * A higher value reacts sooner, but servos stop working and the wheels may
     * need a higher minimum speed.
     * @param hz frequency in Hz, eg: 50
     */
    //% blockId=smartbot_set_pwm block="set motor PWM frequency %hz Hz"
    //% hz.min=40 hz.max=1000 hz.defl=50
    //% group="Setup" weight=55 advanced=true
    export function setMotorFrequency(hz: number): void {
        smartCore.setPwmHz(hz)
    }

    // --------------------------------------------------------------- Motors

    /**
     * Drive both motors. Positive is forward, negative is backward.
     * @param left left speed, eg: 50
     * @param right right speed, eg: 50
     */
    //% blockId=smartbot_drive block="drive left %left right %right"
    //% left.min=-100 left.max=100 left.defl=50
    //% right.min=-100 right.max=100 right.defl=50
    //% group="Motors" weight=100
    export function drive(left: number, right: number): void {
        smartCore.drive(left, right)
    }

    /**
     * Drive one motor and leave the other as it is.
     * @param side which motor
     * @param speed speed, eg: 50
     */
    //% blockId=smartbot_drive_one block="drive %side motor %speed"
    //% speed.min=-100 speed.max=100 speed.defl=50
    //% group="Motors" weight=95
    export function driveMotor(side: Side, speed: number): void {
        if (side == Side.Left) smartCore.drive(speed, smartCore.rightWheel.percent)
        else smartCore.drive(smartCore.leftWheel.percent, speed)
    }

    /**
     * Drive forward until another command.
     * @param speed speed, eg: 50
     */
    //% blockId=smartbot_forward block="forward at %speed"
    //% speed.min=0 speed.max=100 speed.defl=50
    //% group="Motors" weight=90
    export function forward(speed: number): void {
        smartCore.drive(speed, speed)
    }

    /**
     * Drive backward until another command.
     * @param speed speed, eg: 50
     */
    //% blockId=smartbot_backward block="backward at %speed"
    //% speed.min=0 speed.max=100 speed.defl=50
    //% group="Motors" weight=85
    export function backward(speed: number): void {
        smartCore.drive(-speed, -speed)
    }

    /**
     * Spin on the spot until another command.
     * @param side direction
     * @param speed speed, eg: 40
     */
    //% blockId=smartbot_spin block="spin %side at %speed"
    //% speed.min=0 speed.max=100 speed.defl=40
    //% group="Motors" weight=80
    export function spin(side: Side, speed: number): void {
        if (side == Side.Left) smartCore.drive(-speed, speed)
        else smartCore.drive(speed, -speed)
    }

    /**
     * Stop both motors and cancel any running navigation.
     */
    //% blockId=smartbot_stop block="stop robot"
    //% group="Motors" weight=75
    export function stop(): void {
        smartCore.stopMotors()
    }

    /**
     * Drive forward for a time, then stop.
     * @param speed speed, eg: 50
     * @param ms time in ms, eg: 1000
     */
    //% blockId=smartbot_forward_for block="forward at %speed for %ms ms"
    //% speed.min=0 speed.max=100 speed.defl=50
    //% ms.shadow=timePicker ms.defl=1000
    //% group="Motors" weight=70
    export function forwardFor(speed: number, ms: number): void {
        smartCore.driveFor(speed, speed, ms)
    }

    /**
     * Drive backward for a time, then stop.
     * @param speed speed, eg: 50
     * @param ms time in ms, eg: 1000
     */
    //% blockId=smartbot_backward_for block="backward at %speed for %ms ms"
    //% speed.min=0 speed.max=100 speed.defl=50
    //% ms.shadow=timePicker ms.defl=1000
    //% group="Motors" weight=65
    export function backwardFor(speed: number, ms: number): void {
        smartCore.driveFor(-speed, -speed, ms)
    }

    /**
     * Drive about this far, then stop. Estimated from time: there are no encoders.
     * @param mm distance in mm, negative for backward, eg: 100
     * @param speed speed, eg: 40
     */
    //% blockId=smartbot_drive_mm block="drive about %mm mm at %speed"
    //% mm.defl=100
    //% speed.min=10 speed.max=100 speed.defl=40
    //% group="Motors" weight=60 advanced=true
    export function driveDistance(mm: number, speed: number): void {
        const s = mm < 0 ? -Math.abs(speed) : Math.abs(speed)
        smartCore.driveFor(s, s, smartCore.distanceToMs(mm, s))
    }

    // -------------------------------------------------------------- Sensors

    /**
     * Sensor value straight from the pin, 0 to 1023.
     * @param side which sensor
     */
    //% blockId=smartbot_raw block="%side sensor raw"
    //% group="Sensors" weight=100
    export function rawSensor(side: Side): number {
        smartCore.sample()
        return Math.round(side == Side.Left ? smartCore.rawLeft : smartCore.rawRight)
    }

    /**
     * Calibrated sensor value: 0 is white, 1000 is black.
     * @param side which sensor
     */
    //% blockId=smartbot_normalized block="%side sensor (0 white - 1000 black)"
    //% group="Sensors" weight=95
    export function normalizedSensor(side: Side): number {
        smartCore.sample()
        return side == Side.Left ? smartCore.normLeft : smartCore.normRight
    }

    /**
     * True if this sensor sees black.
     * @param side which sensor
     */
    //% blockId=smartbot_is_black block="%side sensor sees black"
    //% group="Sensors" weight=90
    export function isBlack(side: Side): boolean {
        return normalizedSensor(side) > smartCore.blackThreshold
    }

    /**
     * Compare what both sensors see with a pattern.
     * @param pattern the pattern to look for
     */
    //% blockId=smartbot_pattern_is block="sensors see %pattern"
    //% group="Sensors" weight=85
    export function sensorsSee(pattern: SensorPattern): boolean {
        return sensorPattern() == pattern
    }

    /**
     * Sensor pattern: 0 both white, 1 left black, 2 right black, 3 both black.
     */
    //% blockId=smartbot_pattern block="sensor pattern"
    //% group="Sensors" weight=80 advanced=true
    export function sensorPattern(): number {
        smartCore.sample()
        return smartCore.patternOf(smartCore.normLeft, smartCore.normRight, smartCore.blackThreshold)
    }

    /**
     * Line error: left sensor minus right sensor, -1000 to 1000.
     */
    //% blockId=smartbot_line_error block="line error (left - right)"
    //% group="Sensors" weight=75
    export function lineError(): number {
        smartCore.sample()
        return smartCore.normLeft - smartCore.normRight
    }

    /**
     * Set the calibrated value above which a sensor sees black.
     * @param threshold threshold, eg: 500
     */
    //% blockId=smartbot_set_threshold block="set black threshold %threshold"
    //% threshold.min=50 threshold.max=950 threshold.defl=500
    //% group="Sensors" weight=70
    export function setBlackThreshold(threshold: number): void {
        smartCore.setThreshold(threshold)
    }

    /**
     * Smooth noisy sensors. More smoothing reacts later. 0 is off.
     * @param percent weight of the previous value, eg: 0
     */
    //% blockId=smartbot_set_filter block="set sensor smoothing %percent \\%"
    //% percent.min=0 percent.max=90 percent.defl=0
    //% group="Sensors" weight=65 advanced=true
    export function setSensorFilter(percent: number): void {
        smartCore.setFilter(percent)
    }

    // ---------------------------------------------------------- Calibration

    /**
     * Store the current surface as white. Put both sensors on white first.
     */
    //% blockId=smartbot_cal_white block="capture white"
    //% group="Calibration" weight=100
    export function captureWhite(): void {
        smartCore.capture(false)
    }

    /**
     * Store the current surface as black. Put both sensors on black first.
     */
    //% blockId=smartbot_cal_black block="capture black"
    //% group="Calibration" weight=95
    export function captureBlack(): void {
        smartCore.capture(true)
    }

    /**
     * Swing over the line and calibrate. Start with the line between the sensors.
     * @param speed spin speed, eg: 30
     * @param ms longest time of one swing in ms, eg: 1000
     */
    //% blockId=smartbot_cal_auto block="auto calibrate at %speed longest swing %ms ms"
    //% speed.min=10 speed.max=60 speed.defl=30
    //% ms.min=100 ms.max=3000 ms.defl=1000
    //% group="Calibration" weight=90
    export function autoCalibrate(speed: number, ms: number): void {
        smartCore.autoCalibrate(speed, ms)
    }

    /**
     * Enter raw values that were measured earlier.
     * @param side which sensor
     * @param white raw value on white, eg: 100
     * @param black raw value on black, eg: 800
     */
    //% blockId=smartbot_cal_manual block="calibrate %side sensor white %white black %black"
    //% white.min=0 white.max=1023 white.defl=100
    //% black.min=0 black.max=1023 black.defl=800
    //% group="Calibration" weight=85
    export function calibrateManually(side: Side, white: number, black: number): void {
        const c = side == Side.Left ? smartCore.leftCal : smartCore.rightCal
        c.setWhite(white)
        c.setBlack(black)
    }

    /**
     * Keep the calibration while the power is off. An invalid one is not saved.
     */
    //% blockId=smartbot_cal_save block="save calibration"
    //% group="Calibration" weight=83
    export function saveCalibration(): void {
        smartCore.saveCalibration()
    }

    /**
     * Use the saved calibration. Afterwards, check that the calibration is valid.
     */
    //% blockId=smartbot_cal_load block="load saved calibration"
    //% group="Calibration" weight=82
    export function loadCalibration(): void {
        smartCore.loadCalibration()
    }

    /**
     * True if both sensors are calibrated with enough contrast.
     */
    //% blockId=smartbot_cal_valid block="calibration is valid"
    //% group="Calibration" weight=80
    export function isCalibrationValid(): boolean {
        return smartCore.calibrationValid()
    }

    /**
     * The stored raw white value.
     * @param side which sensor
     */
    //% blockId=smartbot_cal_get_white block="%side sensor stored white"
    //% group="Calibration" weight=75 advanced=true
    export function storedWhite(side: Side): number {
        return side == Side.Left ? smartCore.leftCal.white : smartCore.rightCal.white
    }

    /**
     * The stored raw black value.
     * @param side which sensor
     */
    //% blockId=smartbot_cal_get_black block="%side sensor stored black"
    //% group="Calibration" weight=74 advanced=true
    export function storedBlack(side: Side): number {
        return side == Side.Left ? smartCore.leftCal.black : smartCore.rightCal.black
    }

    /**
     * Forget the calibration of both sensors.
     */
    //% blockId=smartbot_cal_reset block="reset calibration"
    //% group="Calibration" weight=70
    export function resetCalibration(): void {
        smartCore.leftCal.reset()
        smartCore.rightCal.reset()
    }

    // ------------------------------------------------------ If–Else control

    /**
     * Set the speeds for If-Else following.
     * @param base speed when going straight, eg: 40
     * @param correction speed difference when steering, eg: 25
     */
    //% blockId=smartbot_if_speeds block="set If-Else base speed %base correction %correction"
    //% base.min=0 base.max=100 base.defl=40
    //% correction.min=0 correction.max=100 correction.defl=25
    //% group="If–Else Control" weight=100
    export function setIfElse(base: number, correction: number): void {
        smartCore.setBaseSpeed(base)
        smartCore.setCorrectionSpeed(correction)
    }

    /**
     * One If-Else update. Repeat it in a loop.
     */
    //% blockId=smartbot_if_step block="follow line once with If-Else"
    //% group="If–Else Control" weight=95
    export function followIfElse(): void {
        smartCore.followStep(FollowMode.IfElse, smartCore.baseSpeed)
    }

    /**
     * Choose what every follower does when both sensors see the same colour.
     * @param white when both are white
     * @param black when both are black
     */
    //% blockId=smartbot_policies block="when both white %white when both black %black"
    //% group="If–Else Control" weight=90
    export function setPolicies(white: BothWhitePolicy, black: BothBlackPolicy): void {
        smartCore.setPolicies(white, black)
    }

    /**
     * Set how hard "steer to last side" steers.
     * @param percent percent of full steering, eg: 100
     */
    //% blockId=smartbot_memory block="set last side steering %percent \\%"
    //% percent.min=0 percent.max=100 percent.defl=100
    //% group="If–Else Control" weight=85 advanced=true
    export function setLastSideStrength(percent: number): void {
        smartCore.setMemoryPercent(percent)
    }

    // ------------------------------------------------------------ P control

    /**
     * Set the base speed of P and PD following.
     * @param speed speed, eg: 40
     */
    //% blockId=smartbot_base_speed block="set base speed %speed"
    //% speed.min=0 speed.max=100 speed.defl=40
    //% group="P Control" weight=100
    export function setBaseSpeed(speed: number): void {
        smartCore.setBaseSpeed(speed)
    }

    /**
     * Set the proportional gain. Larger steers harder.
     * @param kp gain, eg: 0.05
     */
    //% blockId=smartbot_set_kp block="set Kp %kp"
    //% kp.defl=0.05
    //% group="P Control" weight=95
    export function setKp(kp: number): void {
        smartCore.pd.kp = kp
    }

    /**
     * One P update. Repeat it in a loop.
     */
    //% blockId=smartbot_p_step block="follow line once with P"
    //% group="P Control" weight=90
    export function followP(): void {
        smartCore.followStep(FollowMode.P, smartCore.baseSpeed)
    }

    /**
     * Error used by the last update.
     */
    //% blockId=smartbot_error block="control error"
    //% group="P Control" weight=85
    export function controlError(): number {
        return smartCore.pd.error
    }

    /**
     * Correction used by the last update. Positive steers left.
     */
    //% blockId=smartbot_correction block="control correction"
    //% group="P Control" weight=80
    export function controlCorrection(): number {
        return smartCore.pd.correction
    }

    /**
     * Reverse the steering if the robot turns away from the line.
     * @param direction normal or reversed
     */
    //% blockId=smartbot_steering block="set steering direction %direction"
    //% group="P Control" weight=75 advanced=true
    export function setSteeringDirection(direction: SteeringDirection): void {
        smartCore.setSteeringSign(direction)
    }

    /**
     * Limit the correction, and choose if the inner wheel may run backward.
     * @param limit largest correction, eg: 100
     * @param reverse allow the inner wheel to reverse, eg: true
     */
    //% blockId=smartbot_correction_limit block="limit correction to %limit inner wheel may reverse %reverse"
    //% limit.min=0 limit.max=200 limit.defl=100
    //% reverse.shadow=toggleOnOff reverse.defl=true
    //% group="P Control" weight=70 advanced=true
    export function setCorrectionLimit(limit: number, reverse: boolean): void {
        smartCore.pd.maxCorrection = smartCore.clamp(limit, 0, 200)
        smartCore.setAllowReverse(reverse)
    }

    // ----------------------------------------------------------- PD control

    /**
     * Set the derivative gain. Time is measured in seconds, so values are small.
     * @param kd gain, eg: 0
     */
    //% blockId=smartbot_set_kd block="set Kd %kd"
    //% kd.defl=0
    //% group="PD Control" weight=100
    export function setKd(kd: number): void {
        smartCore.pd.kd = kd
    }

    /**
     * Set both gains.
     * @param kp proportional gain, eg: 0.05
     * @param kd derivative gain, eg: 0
     */
    //% blockId=smartbot_set_gains block="set gains Kp %kp Kd %kd"
    //% kp.defl=0.05 kd.defl=0
    //% group="PD Control" weight=95
    export function setGains(kp: number, kd: number): void {
        smartCore.pd.kp = kp
        smartCore.pd.kd = kd
    }

    /**
     * One PD update. Repeat it in a loop.
     */
    //% blockId=smartbot_pd_step block="follow line once with PD"
    //% group="PD Control" weight=90
    export function followPD(): void {
        smartCore.followStep(FollowMode.PD, smartCore.baseSpeed)
    }

    /**
     * Set the speeds for adaptive PD: fast when calm, slow when steering hard.
     * @param min lowest speed, eg: 35
     * @param max highest speed, eg: 70
     */
    //% blockId=smartbot_adaptive_speed block="set adaptive speed min %min max %max"
    //% min.min=0 min.max=100 min.defl=35
    //% max.min=0 max.max=100 max.defl=70
    //% group="PD Control" weight=85
    export function setAdaptiveSpeed(min: number, max: number): void {
        const lo = smartCore.clamp(Math.min(min, max), 0, 100)
        const hi = smartCore.clamp(Math.max(min, max), 0, 100)
        smartCore.adaptive.min = lo
        smartCore.adaptive.max = hi
        smartCore.adaptive.reset()
    }

    /**
     * One adaptive PD update. Repeat it in a loop.
     */
    //% blockId=smartbot_adaptive_step block="follow line once with adaptive PD"
    //% group="PD Control" weight=80
    export function followAdaptivePD(): void {
        smartCore.followStep(FollowMode.AdaptivePD, smartCore.adaptive.max)
    }

    /**
     * Tune adaptive speed.
     * @param sensitivity how strongly steering slows the robot, eg: 100
     * @param accel speed gained per second, eg: 60
     */
    //% blockId=smartbot_adaptive_tune block="set adaptive slowdown %sensitivity \\% speed up %accel \\%/s"
    //% sensitivity.min=0 sensitivity.max=300 sensitivity.defl=100
    //% accel.min=5 accel.max=500 accel.defl=60
    //% group="PD Control" weight=75 advanced=true
    export function tuneAdaptive(sensitivity: number, accel: number): void {
        smartCore.adaptive.sensitivity = smartCore.clamp(sensitivity, 0, 300)
        smartCore.adaptive.accel = smartCore.clamp(accel, 5, 500)
    }

    /**
     * Change in error per second, smoothed.
     */
    //% blockId=smartbot_derivative block="control derivative"
    //% group="PD Control" weight=70
    export function controlDerivative(): number {
        return smartCore.pd.derivative
    }

    /**
     * Forget the previous error. Use it after moving the robot by hand.
     */
    //% blockId=smartbot_pd_reset block="reset PD"
    //% group="PD Control" weight=65
    export function resetPD(): void {
        smartCore.resetFollower()
    }

    /**
     * Smooth the derivative. 0 is off.
     * @param percent weight of the previous value, eg: 30
     */
    //% blockId=smartbot_d_filter block="set derivative smoothing %percent \\%"
    //% percent.min=0 percent.max=95 percent.defl=30
    //% group="PD Control" weight=60 advanced=true
    export function setDerivativeFilter(percent: number): void {
        smartCore.pd.derivativeFilter = smartCore.clamp(percent, 0, 95)
    }

    /**
     * Wait for the next control update. Put it at the end of your own loop.
     */
    //% blockId=smartbot_wait_tick block="wait for next control update"
    //% group="PD Control" weight=55
    export function waitForNextUpdate(): void {
        smartCore.waitTick()
    }

    // ----------------------------------------------------------- Navigation

    /**
     * Choose how the navigation blocks follow the line.
     * @param mode control method, eg: smartBot.FollowMode.PD
     */
    //% blockId=smartbot_nav_mode block="navigate with %mode"
    //% mode.defl=smartBot.FollowMode.PD
    //% group="Navigation" weight=100
    export function setNavigationMode(mode: FollowMode): void {
        smartCore.setMode(mode)
    }

    /**
     * Follow the line up to a junction. The first junction met is number 1.
     * @param count how many junctions, eg: 1
     * @param timeout give up after this many ms, eg: 5000
     */
    //% blockId=smartbot_follow_junctions block="follow line to junction number %count timeout %timeout ms"
    //% count.min=1 count.max=50 count.defl=1
    //% timeout.defl=5000
    //% group="Navigation" weight=95
    export function followToJunction(count: number, timeout: number): void {
        smartCore.follow(0, Math.max(1, count), timeout)
    }

    /**
     * Follow the line straight across a number of junctions.
     * @param count how many junctions, eg: 1
     * @param timeout give up after this many ms, eg: 5000
     */
    //% blockId=smartbot_pass_junctions block="pass %count junctions timeout %timeout ms"
    //% count.min=1 count.max=50 count.defl=1
    //% timeout.defl=5000
    //% group="Navigation" weight=90
    export function passJunctions(count: number, timeout: number): void {
        smartCore.follow(3, Math.max(1, count), timeout)
    }

    /**
     * Follow the line until something happens.
     * @param event what to wait for
     * @param timeout give up after this many ms, eg: 5000
     */
    //% blockId=smartbot_follow_until block="follow line until %event timeout %timeout ms"
    //% timeout.defl=5000
    //% group="Navigation" weight=85
    export function followUntil(event: NavEvent, timeout: number): void {
        smartCore.follow(event, 1, timeout)
    }

    /**
     * Follow the line for a time.
     * @param ms time in ms, eg: 2000
     */
    //% blockId=smartbot_follow_for block="follow line for %ms ms"
    //% ms.shadow=timePicker ms.defl=2000
    //% group="Navigation" weight=80
    export function followFor(ms: number): void {
        smartCore.follow(4, 1, ms)
    }

    /**
     * Roll into the junction, then turn until the next line is found.
     * @param side direction
     * @param timeout give up after this many ms, eg: 2000
     */
    //% blockId=smartbot_turn_line block="turn %side until line timeout %timeout ms"
    //% timeout.defl=2000
    //% group="Navigation" weight=75
    export function turnUntilLine(side: Side, timeout: number): void {
        smartCore.turnToLine(side == Side.Left ? 1 : -1, 0, timeout)
    }

    /**
     * Follow the line to the next 90 degree corner or branch on this side, and take it.
     * Lines that cross both sensors are ignored.
     * @param side direction of the corner
     * @param timeout give up after this many ms without a corner, eg: 5000
     */
    //% blockId=smartbot_corner block="follow line and turn %side at next corner timeout %timeout ms"
    //% timeout.defl=5000
    //% group="Navigation" weight=73
    export function turnAtCorner(side: Side, timeout: number): void {
        smartCore.followAndTurn(side == Side.Left ? 1 : -1, timeout)
    }

    /**
     * Tune corner detection.
     * @param samples readings in a row with only one sensor on black, eg: 2
     * @param delay ignore corners for this many ms at first, eg: 150
     */
    //% blockId=smartbot_corner_config block="set corner samples %samples ignore first %delay ms"
    //% samples.min=1 samples.max=20 samples.defl=2
    //% delay.min=0 delay.max=5000 delay.defl=150
    //% group="Navigation" weight=41 advanced=true
    export function configureCorner(samples: number, delay: number): void {
        smartCore.setCorner(samples, delay)
    }

    /**
     * Set what a corner looks like: the sensor on the corner's side reads more
     * than the first value while the other sensor reads less than the second.
     * @param inner calibrated value of the sensor on the corner's side, eg: 900
     * @param outer calibrated value of the other sensor, eg: 750
     */
    //% blockId=smartbot_corner_levels block="set corner levels inner above %inner outer below %outer"
    //% inner.min=0 inner.max=1000 inner.defl=900
    //% outer.min=0 outer.max=1000 outer.defl=750
    //% group="Navigation" weight=40 advanced=true
    export function configureCornerLevels(inner: number, outer: number): void {
        smartCore.setCornerLevels(inner, outer)
    }

    /**
     * Turn around on the line until the line is found again.
     * @param timeout give up after this many ms, eg: 3000
     */
    //% blockId=smartbot_turn_around block="turn around until line timeout %timeout ms"
    //% timeout.defl=3000
    //% group="Navigation" weight=70
    export function turnAround(timeout: number): void {
        smartCore.turnToLine(1, 1, timeout)
    }

    /**
     * Turn about 90 degrees by time only. Set the 90 degree time first.
     * @param side direction
     */
    //% blockId=smartbot_turn_90 block="turn %side about 90°"
    //% group="Navigation" weight=65
    export function turnAbout90(side: Side): void {
        smartCore.turnTimed(side == Side.Left ? 1 : -1, 1)
    }

    /**
     * Set the turning speed, and how long to roll into a junction before turning.
     * @param speed speed, eg: 35
     * @param advance time in ms, eg: 250
     */
    //% blockId=smartbot_set_turn block="set turn speed %speed roll in %advance ms"
    //% speed.min=10 speed.max=100 speed.defl=35
    //% advance.min=0 advance.max=2000 advance.defl=250
    //% group="Navigation" weight=60
    export function setTurn(speed: number, advance: number): void {
        smartCore.setTurn(speed, advance)
    }

    /**
     * Choose how the robot turns. -100 spins on the spot. 0 pivots on the inner
     * wheel: with roll in 0 the sensors swing straight onto the new line, and
     * the result does not depend on the battery.
     * @param percent inner wheel speed in percent of the outer wheel, eg: -100
     */
    //% blockId=smartbot_set_turn_inner block="set inner wheel while turning %percent \\%"
    //% percent.min=-100 percent.max=80 percent.defl=-100
    //% group="Navigation" weight=59
    export function setTurnInnerWheel(percent: number): void {
        smartCore.setTurnInner(percent)
    }

    /**
     * Set the time your robot needs to turn 90 degrees at the turn speed.
     * @param ms time in ms, eg: 350
     */
    //% blockId=smartbot_set_turn90 block="set 90° turn time %ms ms"
    //% ms.min=50 ms.max=3000 ms.defl=350
    //% group="Navigation" weight=55
    export function setTurn90Time(ms: number): void {
        smartCore.setTurn90(ms)
    }

    /**
     * Choose what happens between two navigation blocks.
     * @param action stop, or keep rolling for up to 250 ms
     */
    //% blockId=smartbot_after_nav block="after each navigation %action"
    //% group="Navigation" weight=50
    export function setAfterNavigation(action: AfterNavigation): void {
        smartCore.setKeepRolling(action == AfterNavigation.KeepRolling)
    }

    /**
     * True if the last navigation block reached its goal.
     */
    //% blockId=smartbot_nav_ok block="last navigation succeeded"
    //% group="Navigation" weight=48
    export function navigationSucceeded(): boolean {
        return smartCore.lastNavOk
    }

    /**
     * True once for each new junction.
     */
    //% blockId=smartbot_junction_detected block="junction detected"
    //% group="Navigation" weight=45
    export function junctionDetected(): boolean {
        return smartCore.takeJunctionFlag()
    }

    /**
     * Number of junctions counted while following.
     */
    //% blockId=smartbot_junction_count block="junction count"
    //% group="Navigation" weight=44
    export function junctionCount(): number {
        return smartCore.junction.count
    }

    /**
     * Set the junction count to zero.
     */
    //% blockId=smartbot_junction_reset block="reset junction count"
    //% group="Navigation" weight=43
    export function resetJunctionCount(): void {
        smartCore.resetJunctions()
    }

    /**
     * Tune junction detection.
     * @param threshold both sensors must be above this, eg: 500
     * @param samples readings in a row that must agree, eg: 2
     * @param lock shortest time between two junctions in ms, eg: 200
     */
    //% blockId=smartbot_junction_config block="set junction threshold %threshold samples %samples lock %lock ms"
    //% threshold.min=50 threshold.max=950 threshold.defl=500
    //% samples.min=1 samples.max=10 samples.defl=2
    //% lock.min=0 lock.max=3000 lock.defl=200
    //% inlineInputMode=inline
    //% group="Navigation" weight=42 advanced=true
    export function configureJunction(threshold: number, samples: number, lock: number): void {
        smartCore.setJunction(threshold, samples, lock)
    }

    /**
     * Cross a gap in the line: drive straight until the line is seen again.
     * @param timeout give up after this many ms, eg: 1000
     */
    //% blockId=smartbot_cross_gap block="cross gap timeout %timeout ms"
    //% timeout.defl=1000
    //% group="Navigation" weight=40
    export function crossGap(timeout: number): void {
        smartCore.crossGap(timeout)
    }

    /**
     * Turn from side to side until the line is found, last known side first.
     * @param timeout give up after this many ms, eg: 1500
     */
    //% blockId=smartbot_search block="search lost line timeout %timeout ms"
    //% timeout.defl=1500
    //% group="Navigation" weight=39
    export function searchLine(timeout: number): void {
        smartCore.searchLine(timeout)
    }

    /**
     * Slow down on white while following, then search when white lasts too long.
     * @param on turn recovery on or off, eg: true
     * @param gap longest white time in ms, eg: 600
     * @param speed speed while on white, eg: 30
     */
    //% blockId=smartbot_recovery block="gap recovery %on longest white %gap ms speed %speed"
    //% on.shadow=toggleOnOff on.defl=true
    //% gap.min=50 gap.max=5000 gap.defl=600
    //% speed.min=10 speed.max=100 speed.defl=30
    //% inlineInputMode=inline
    //% group="Navigation" weight=38
    export function setGapRecovery(on: boolean, gap: number, speed: number): void {
        smartCore.setRecovery(on, gap, speed)
    }

    // -------------------------------------------------------------- Mission

    /**
     * Start a mission: clear errors and counters, and start the clock.
     * @param limit stop the robot after this many ms, 0 for no limit, eg: 60000
     */
    //% blockId=smartbot_mission_start block="start mission time limit %limit ms"
    //% limit.defl=60000
    //% group="Mission" weight=100
    export function startMission(limit: number): void {
        smartCore.missionStart(limit)
    }

    /**
     * Stop the robot and mark the mission as finished.
     */
    //% blockId=smartbot_mission_finish block="finish mission"
    //% group="Mission" weight=95
    export function finishMission(): void {
        smartCore.missionFinish()
    }

    /**
     * Stop now and ignore every motor command until a mission is started or reset.
     */
    //% blockId=smartbot_emergency block="emergency stop"
    //% group="Mission" weight=90
    export function emergencyStop(): void {
        smartCore.requestEmergencyStop()
    }

    /**
     * Stop the robot and return to IDLE. Also clears an emergency stop.
     */
    //% blockId=smartbot_mission_reset block="reset mission"
    //% group="Mission" weight=85
    export function resetMission(): void {
        smartCore.missionReset()
    }

    /**
     * The current mission state as a number.
     */
    //% blockId=smartbot_mission_state block="mission state"
    //% group="Mission" weight=80
    export function missionState(): number {
        return smartCore.state
    }

    /**
     * Compare the mission state.
     * @param state state to compare with
     */
    //% blockId=smartbot_mission_is block="mission state is %state"
    //% group="Mission" weight=75
    export function missionStateIs(state: MissionState): boolean {
        return smartCore.state == state
    }

    /**
     * Change the mission state. FINISHED and ERROR also stop the robot.
     * @param state new state
     */
    //% blockId=smartbot_mission_set block="set mission state %state"
    //% group="Mission" weight=70 advanced=true
    export function setMissionState(state: MissionState): void {
        smartCore.missionSetState(state)
    }

    /**
     * True if the mission finished without an error.
     */
    //% blockId=smartbot_mission_done block="mission finished"
    //% group="Mission" weight=65
    export function missionFinished(): boolean {
        return smartCore.state == MissionState.Finished
    }

    /**
     * Mission time in ms. It stops when the mission ends.
     */
    //% blockId=smartbot_mission_time block="mission time (ms)"
    //% group="Mission" weight=60
    export function missionTime(): number {
        return smartCore.missionElapsed()
    }

    /**
     * Set how long both sensors must stay black to be a finish area.
     * @param ms time in ms, eg: 300
     */
    //% blockId=smartbot_finish_area block="finish area is black for %ms ms"
    //% ms.min=50 ms.max=5000 ms.defl=300
    //% group="Mission" weight=55
    export function setFinishArea(ms: number): void {
        smartCore.setFinishMs(ms)
    }

    // ------------------------------------------------------------------ Car

    /**
     * Set the colour of the two large lamps at the front.
     * @param color lamp colour
     */
    //% blockId=smartbot_lamps block="set headlights %color"
    //% group="Car" weight=100
    export function setHeadlights(color: LampColor): void {
        smartCore.headlights(color & 1 ? 255 : 0, color & 2 ? 255 : 0, color & 4 ? 255 : 0)
    }

    /**
     * Mix your own colour for the two large lamps at the front.
     * @param red 0 to 255, eg: 255
     * @param green 0 to 255, eg: 80
     * @param blue 0 to 255, eg: 0
     */
    //% blockId=smartbot_lamps_rgb block="set headlights red %red green %green blue %blue"
    //% red.min=0 red.max=255 green.min=0 green.max=255 blue.min=0 blue.max=255
    //% red.defl=255 green.defl=80 blue.defl=0
    //% group="Car" weight=95 advanced=true
    export function setHeadlightsRgb(red: number, green: number, blue: number): void {
        smartCore.headlights(red, green, blue)
    }

    /**
     * The small lamps beside the line sensors light up over black.
     * Turn them off to save a little time in every control update.
     * @param on true to show what the sensors see
     */
    //% blockId=smartbot_sensor_lights block="sensor lamps %on"
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Car" weight=90
    export function setSensorLights(on: boolean): void {
        smartCore.setLights(on)
    }

    /**
     * Distance to an obstacle in cm, from the ultrasonic module. 0 means nothing within 2 m.
     */
    //% blockId=smartbot_sonar block="obstacle distance (cm)"
    //% group="Car" weight=85
    export function obstacleDistance(): number {
        return smartCore.sonarCm()
    }

    // ---------------------------------------------------------- Diagnostics

    /**
     * Turn serial output from the control loop on or off. Turn it off for races.
     * @param on on or off, eg: true
     */
    //% blockId=smartbot_debug_on block="serial debug %on"
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Diagnostics" weight=100
    export function setDebug(on: boolean): void {
        smartCore.debugEnable(on)
    }

    /**
     * Choose what the control loop prints.
     * @param item value to print
     * @param on on or off, eg: true
     */
    //% blockId=smartbot_debug_select block="debug show %item %on"
    //% on.shadow=toggleOnOff on.defl=true
    //% group="Diagnostics" weight=95
    export function debugShow(item: DebugItem, on: boolean): void {
        smartCore.debugSelect(item, on)
    }

    /**
     * Set the shortest time between two prints.
     * @param ms time in ms, eg: 100
     */
    //% blockId=smartbot_debug_interval block="set debug interval %ms ms"
    //% ms.min=50 ms.max=5000 ms.defl=100
    //% group="Diagnostics" weight=90
    export function setDebugInterval(ms: number): void {
        smartCore.debugInterval(ms)
    }

    /**
     * Print one value to the serial port now.
     * @param item value to print
     */
    //% blockId=smartbot_debug_print block="print %item"
    //% group="Diagnostics" weight=85
    export function debugPrint(item: DebugItem): void {
        if (item == DebugItem.Raw || item == DebugItem.Normalized) smartCore.sample()
        smartCore.debugPrint(item)
    }

    /**
     * Measured time between control updates in ms.
     * @param stat last, average or longest
     */
    //% blockId=smartbot_loop_time block="%stat control time (ms)"
    //% group="Diagnostics" weight=80
    export function loopTime(stat: LoopStat): number {
        if (stat == LoopStat.Average) return smartCore.loopAvgMs
        if (stat == LoopStat.Longest) return smartCore.loopMaxMs
        return smartCore.loopLastMs
    }

    /**
     * Clear the measured control times.
     */
    //% blockId=smartbot_loop_reset block="reset control time"
    //% group="Diagnostics" weight=75 advanced=true
    export function resetLoopTime(): void {
        smartCore.resetTiming()
    }

    /**
     * The last speed sent to a motor, in percent.
     * @param side which motor
     */
    //% blockId=smartbot_motor_speed block="%side motor speed"
    //% group="Diagnostics" weight=70
    export function motorSpeed(side: Side): number {
        return side == Side.Left ? smartCore.leftWheel.percent : smartCore.rightWheel.percent
    }
}
