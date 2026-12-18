# Smart Bot

Competition line-following blocks for the **Yahboom micro:bit smart car** ([YahboomTechnology/Microbit-Smart-Car](https://github.com/YahboomTechnology/Microbit-Smart-Car)). Yahboom's own blocks can only switch the motors on a sensor being "black" or "white". These blocks read both sensors as numbers and add calibration, P and PD control, adaptive speed, cross lines, 90 degree corners, gaps and a mission with timeouts.

This is an independent project. It is not made or supported by Yahboom.

**สรุปภาษาไทยอยู่ที่ [เริ่มต้นใช้งานภาษาไทย](#เริ่มต้นใช้งานภาษาไทย)**

> Status: the code compiles and passes simulated tests. It has **not yet been tested on a real car**. See [Hardware tests still to do](#hardware-tests-still-to-do).

## Install

1. Put this folder in a GitHub repository.
2. Open [makecode.microbit.org](https://makecode.microbit.org), create a project, choose **Extensions** and paste the repository address.
3. The **Smart Bot** category appears. Do not add Yahboom's extension to the same project: both would drive the same motor chip.

The blocks include Thai texts, but the micro:bit editor does not offer Thai as a language yet, so they appear in English.

## The car

Nothing needs wiring. The extension uses what is on the car's board, read from Yahboom's schematic (`mbit_SCH_V1.2`) and source code:

| Part | Connection |
| --- | --- |
| Motor chip | PCA9685 at I2C address 0x41 |
| Left motor | outputs 12 (forward) and 13 (backward) |
| Right motor | outputs 15 (forward) and 14 (backward) |
| Left line sensor (RPR220) | **P2**, analog. Black reads high. |
| Right line sensor | **P1**, analog |
| Small lamps beside the sensors | outputs 7 (left) and 6 (right) |
| Headlights | outputs 0, 1, 2 (red, green, blue) |
| Ultrasonic module | trigger P14, echo P15 |
| Buzzer | P0, so the normal Music blocks work |

The motors run straight from the 3.7 V battery, so **the car is slower when the battery is low**. Charge it before tuning and before every race.

The line must fit **between** the two sensors. On this car the sensors are fixed and close together, so the extension treats a corner as "one sensor *fully* on black", not just "black".

## First run

1. Lift the wheels and run [examples/01-motor-test.ts](examples/01-motor-test.ts). Each wheel must turn **forward**. If not, use `set left motor direction reversed`, or `swap left and right motors`.
2. Put the car down with the line between the sensors, and run `auto calibrate`. The car swings across the line and returns to it.
3. Check `calibration is valid`. The small lamp beside each sensor should now light up exactly when that sensor is over black.
4. Run [examples/06-pd-control.ts](examples/06-pd-control.ts).

```blocks
smartBot.initialize()
smartBot.setBaseSpeed(40)
smartBot.setGains(0.05, 0.001)
input.onButtonPressed(Button.A, function () {
    smartBot.autoCalibrate(30, 1000)
})
input.onButtonPressed(Button.B, function () {
    smartBot.followFor(10000)
})
```

**Use `while true` with `wait for next control update`, not `forever`.** `forever` adds 20 ms to every round, which halves the control rate.

Calibration is lost when the power goes off, unless you use `save calibration` and `load saved calibration`. Flashing a new program can erase it, so calibrate again after flashing.

## If-Else, P and PD

| | If-Else | P | PD |
| --- | --- | --- | --- |
| Steering | three fixed actions | grows with the error | also reacts to how fast the error changes |
| Movement | zigzags all the time | smoother, but swings when Kp is high | swings are damped |
| Overshoot | large | medium | small |
| Response | all or nothing | in proportion | earliest, but sensitive to noise |
| Tuning | 2 speeds | Kp | Kp and Kd |

```
error      = left - right                 (-1000 to 1000)
derivative = change in error / seconds    (measured time)
correction = Kp * error + Kd * derivative
left  = base - correction
right = base + correction
```

A positive correction steers left. If a wheel would go above 100%, both wheels are lowered by the same amount, so the robot still turns as hard as asked.

[Example 12](examples/12-write-your-own-pd.ts) builds PD from basic blocks, so students can change the algorithm itself.

### Tuning

1. Set `Kd = 0`, base speed 40 and `Kp = 0.02`.
2. Raise Kp in steps of 0.01 until the robot follows curves but begins to swing.
3. Raise Kd in steps of 0.0005 until the swing fades. Kd is small because time is in seconds. If the robot shakes, lower Kd.
4. Raise the base speed by 5 and repeat.
5. When PD is reliable, switch to adaptive PD, starting with 35 to 70.

In simulation, Kp 0.05 with Kd 0.001-0.002 was the best starting area, and Kp 0.08 and above swung more and was slower. Your robot will differ.

| Section | Adaptive speed to try |
| --- | --- |
| Straight | 60-80% |
| Gentle curve | 45-60% |
| Sharp curve | 25-40% |

Two sensors cannot see a curve before they reach it. Adaptive speed reacts to the curve; it does not predict it.

## Junctions

A junction is counted when both sensors are black for several readings in a row (default 2). Thin cross lines need `samples 1`. It then stays locked for 200 ms, and until both sensors have left the black area, so one junction counts once.

```mermaid
flowchart LR
    A[Outside] -->|both black x 2| B[Inside: count + 1]
    B -->|not both black x 2, and lock time over| A
```

- `follow line to junction number 2` stops **at** the second junction from where the robot is now.
- `pass 2 junctions` ends **after** the second junction.
- Two sensors cannot tell a T-junction from a crossroads. Your program must know the course.
- An L-shaped corner blackens only one sensor, so it is not a junction. Use `follow line and turn left at next corner`.

## Corners and turns

`follow line and turn left at next corner` follows the line until the left sensor is fully on black while the right one is not, then turns onto the new line. Lines that cross both sensors are ignored.

There are two ways to turn, chosen with `set inner wheel while turning`:

| | Spin (-100, the default) | Pivot (0) |
| --- | --- | --- |
| Movement | both wheels turn, opposite ways | the inner wheel stands still |
| Before turning | rolls forward for the `roll in` time | nothing: use `roll in 0` |
| Depends on battery | yes, through the roll-in time | hardly: the sensors swing onto the new line by geometry |
| Ends when | the inner sensor finds the new line | either sensor finds the new line |

A pivot works because the sensors sit about as far in front of the axle as half the distance between the wheels. If the car ends a turn beside the new line, change the inner wheel a little: a higher value makes the turn wider, a negative value makes it tighter.

While pivoting, the car times its own turns. It uses that time to ignore the line that goes straight on at a T-junction, and to ignore corners for a short distance after each turn. `set 90° turn time` is only the first guess.

`turn left about 90°` uses time only. It changes with battery and floor.

## Gaps

With the line between the sensors, both sensors see white during normal straight driving too. White alone therefore does not prove there is a gap.

- **Short gap on a straight section:** no block needed, the robot drives straight across.
- **Known gap:** use `cross gap` at that point of the mission.
- **Unknown gap:** turn on `gap recovery`. The robot slows down on white, and searches from the last known side when white lasts too long. Set the time longer than the longest straight section the robot can drive without touching an edge.

## Missions and safety

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> FOLLOW_LINE: start mission
    FOLLOW_LINE --> APPROACH_JUNCTION: follow to junction
    FOLLOW_LINE --> CROSS_JUNCTION: pass junctions
    APPROACH_JUNCTION --> TURN_LEFT
    APPROACH_JUNCTION --> TURN_RIGHT
    CROSS_JUNCTION --> FOLLOW_LINE
    TURN_LEFT --> FOLLOW_LINE: line found
    TURN_RIGHT --> FOLLOW_LINE: line found
    FOLLOW_LINE --> CROSS_GAP: white
    CROSS_GAP --> FOLLOW_LINE: line found
    CROSS_GAP --> RECOVER_LINE: white too long
    RECOVER_LINE --> FOLLOW_LINE: line found
    FOLLOW_LINE --> FINISHED: finish mission
    FOLLOW_LINE --> ERROR: timeout or invalid calibration
    ERROR --> IDLE: reset mission
```

[Example 11](examples/11-full-mission.ts) is a complete course. Change the order of its blocks to match yours.

- Every navigation block has a timeout and stops the motors when it fails.
- During a mission, a failure changes the state to ERROR. All later motor commands are ignored until `start mission` or `reset mission`.
- Only one command controls the motors. A new `drive` or `stop` cancels running navigation. One-step `follow line once` blocks wait while navigation runs.
- `after each navigation: keep rolling` saves time between blocks. If no block follows within 250 ms, the robot stops.
- The finish area is black under both sensors for 300 ms by default. It also counts as one junction.
- The sensors measure brightness only. They cannot recognise coloured markers.

## Blocks

| Group | Blocks |
| --- | --- |
| Setup | initialize, swap motors, motor direction, trim, sensor pins, wheel, control interval, acceleration limit, minimum speed, PWM frequency |
| Motors | drive, drive one motor, forward, backward, spin, stop, forward or backward for a time, drive about a distance |
| Sensors | raw, calibrated, sees black, pattern, line error, threshold, smoothing |
| Calibration | capture white, capture black, auto, manual, save, load, valid, stored values, reset |
| If–Else Control | speeds, one step, both white and both black actions, last side strength |
| P Control | base speed, Kp, one step, error, correction, steering direction, correction limit |
| PD Control | Kd, gains, one step, adaptive speed, adaptive step, tuning, derivative, reset, smoothing, wait for next update |
| Navigation | method, to junction, pass junctions, until event, for a time, turns, turn at next corner, inner wheel, corner settings, junction count and settings, gap, search, recovery |
| Mission | start, finish, emergency stop, reset, state, time, finish area |
| Car | headlights, sensor lamps, obstacle distance |
| Diagnostics | serial debug, items, interval, print, control time, motor speed |

Missions: every navigation block has a timeout and stops the motors when it fails. During a mission a failure changes the state to ERROR, and all later motor commands are ignored until `start mission` or `reset mission`. [Example 11](examples/11-full-mission.ts) is a complete course.

## Troubleshooting

| Problem | Try |
| --- | --- |
| Car does not move at all | Is calibration valid? Is the mission in ERROR? Is the car's power switch on? |
| Car turns away from the line | Run the motor test first: the wheels may be swapped or reversed |
| Car drifts on a straight | Change `set motor trim` in steps of 2 |
| Wheels hum but do not turn | Raise `set minimum motor speed` until they just turn |
| A sensor lamp never changes | Calibrate again. Clean the sensor. Avoid sunlight. |
| Corners are missed | Lower the speed, or lower `corner levels inner` to 800 |
| Car turns where there is no corner | Raise `corner samples` to 3 |
| Car slower than yesterday | Charge the battery |
| Car stutters while debugging | Serial output takes time. Turn it off for races. |

## Technical notes

| | |
| --- | --- |
| Motor driver | written for this extension, about 40 lines in [motor.ts](motor.ts). No other extension is needed. |
| Motor update | both motors in one I2C transfer, and only when a speed changes |
| Stop | all four outputs off, so the car coasts |
| After a reset | the motor chip keeps its last speeds when the micro:bit restarts. `initialize robot` stops the motors, so call it first. |
| PWM | 50 Hz, as in Yahboom's code, so a new speed can take up to 20 ms to reach the motor. `set motor PWM frequency` can raise it; the servo outputs then stop working. Not tested on a car. |
| Control interval | 10 ms requested. The micro:bit wakes tasks in steps of about 4 ms, so about 12 ms is expected. PD uses the measured time. |
| micro:bit | built for V2 and V1. Only V2 is recommended: V1 has very little memory. |

### Development

```
npm install
npm run verify
```

This compiles the extension with the MakeCode compiler, checks the Thai texts, runs the tests, and compiles every example and converts it to blocks. The tests run the real extension source on a simulated micro:bit, motor chip, car and track ([tests/robot.js](tests/robot.js)).

The simulated car is a guess: sensors 23-34 mm apart and 45-65 mm in front of the axle, wheels 85-105 mm apart, 380-520 mm/s at full speed. Measure your car and change the values in [tests/robot.js](tests/robot.js) if it differs.

### Hardware tests still to do

- [ ] Motor direction, left and right
- [ ] Sensor raw values on white and black
- [ ] Distance between the sensors, and from the sensors to the axle
- [ ] Distance driven in 2 seconds at 50% ([example 14](examples/14-measure-speed.ts))
- [ ] Average and longest control time
- [ ] Auto calibration on the competition surface
- [ ] Kp, Kd and adaptive speeds
- [ ] Pivot turns at corners and at a T-junction, at least 20 runs
- [ ] Gap crossing
- [ ] Behaviour with a low battery

## เริ่มต้นใช้งานภาษาไทย

1. นำโฟลเดอร์นี้ขึ้น GitHub แล้วเปิด makecode.microbit.org สร้างโปรเจกต์ เลือก **ส่วนขยาย (Extensions)** แล้ววางที่อยู่ GitHub
   (เว็บ MakeCode ของ micro:bit ยังไม่มีภาษาไทยให้เลือก บล็อกจึงแสดงเป็นภาษาอังกฤษ)
2. ไม่ต้องต่อสายอะไรเพิ่ม และ**ไม่ต้องเพิ่มส่วนขยายของ Yahboom** ในโปรเจกต์เดียวกัน
3. ชาร์จแบตให้เต็ม เพราะมอเตอร์ใช้ไฟจากแบตโดยตรง แบตอ่อนรถจะช้าลง
4. ยกล้อลอย แล้วใช้ตัวอย่าง 01 ตรวจว่าล้อหมุนเดินหน้าทั้งสองข้าง ถ้าผิดให้ใช้บล็อก `ตั้งทิศมอเตอร์` หรือ `สลับมอเตอร์ซ้ายกับขวา`
5. วางรถคร่อมเส้น แล้วใช้บล็อก `คาลิเบรตอัตโนมัติ` หลังจากนั้นไฟดวงเล็กข้างเซนเซอร์จะติดเมื่อเซนเซอร์อยู่บนสีดำ
6. ใช้ตัวอย่าง 06 (PD) เริ่มที่ความเร็ว 40, Kp 0.05, Kd 0.001

**เลือกวิธีควบคุม**

- **If-Else** เลี้ยวแรงเท่ากันทุกครั้ง รถจึงส่ายตลอด เหมาะกับการเริ่มเรียน (บล็อกเดิมของ Yahboom ทำได้แค่แบบนี้)
- **P** เลี้ยวแรงตามระยะที่หลุดจากเส้น นุ่มกว่า แต่ถ้า Kp สูงเกินไปจะแกว่งและเลี้ยวเกิน
- **PD** ดูด้วยว่าหลุดเร็วแค่ไหน จึงช่วยหยุดการแกว่งและวิ่งได้เร็วขึ้น แต่ถ้า Kd สูงเกินไปรถจะสั่น

**วิธีจูน**

1. ตั้ง Kd = 0 แล้วเพิ่ม Kp ทีละ 0.01 จนรถเข้าโค้งได้และเริ่มแกว่ง
2. เพิ่ม Kd ทีละ 0.0005 จนหายแกว่ง
3. เพิ่มความเร็วทีละ 5 แล้วจูนซ้ำ
4. เมื่อวิ่งนิ่งแล้ว ค่อยเปลี่ยนเป็น PD ปรับความเร็ว

**ก่อนแข่ง**

- กด `บันทึกค่าคาลิเบรต` หลังคาลิเบรต แล้วให้โปรแกรมแข่งเริ่มด้วย `ใช้ค่าคาลิเบรตที่บันทึกไว้`
- คาลิเบรตใหม่บนสนามจริงทุกครั้ง เพราะแสงและพื้นต่างกัน
- ปิดบล็อก `ส่งค่าดีบักทางซีเรียล`
- ชาร์จแบตให้เต็มเหมือนตอนซ้อม
- ใช้ `while true` กับบล็อก `รอรอบควบคุมถัดไป` แทน `ตลอดไป (forever)`

## License

MIT, see [LICENSE](LICENSE). The pin and output numbers come from Yahboom's schematic and their MIT-licensed extension. None of their code is copied here.

## Supported targets

* for PXT/microbit

<script src="https://makecode.com/gh-pages-embed.js"></script><script>makeCodeRender("{{ site.makecode.home_url }}", "{{ site.github.owner_name }}/{{ site.github.repository_name }}");</script>
