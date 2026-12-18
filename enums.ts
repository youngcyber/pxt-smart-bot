// Public enums shown as dropdowns in the blocks.

namespace smartBot {
    export enum Side {
        //% block="left"
        Left = 0,
        //% block="right"
        Right = 1
    }

    export enum MotorDirection {
        //% block="normal"
        Normal = 1,
        //% block="reversed"
        Reversed = -1
    }

    export enum SteeringDirection {
        //% block="normal"
        Normal = 1,
        //% block="reversed"
        Reversed = -1
    }

    export enum SensorPattern {
        //% block="both white"
        BothWhite = 0,
        //% block="left black"
        LeftBlack = 1,
        //% block="right black"
        RightBlack = 2,
        //% block="both black"
        BothBlack = 3
    }

    /** What a follower does while neither sensor sees the line. */
    export enum BothWhitePolicy {
        //% block="go straight"
        Straight = 0,
        //% block="steer to last side"
        LastSide = 1,
        //% block="stop"
        Stop = 2
    }

    /** What a follower does while both sensors see black. */
    export enum BothBlackPolicy {
        //% block="go straight"
        Straight = 0,
        //% block="steer to last side"
        LastSide = 1,
        //% block="stop"
        Stop = 2
    }

    export enum FollowMode {
        //% block="If-Else"
        IfElse = 0,
        //% block="P"
        P = 1,
        //% block="PD"
        PD = 2,
        //% block="adaptive PD"
        AdaptivePD = 3
    }

    export enum AfterNavigation {
        //% block="stop"
        Stop = 0,
        //% block="keep rolling"
        KeepRolling = 1
    }

    export enum NavEvent {
        //% block="junction"
        Junction = 0,
        //% block="finish area (long black)"
        FinishArea = 1,
        //% block="line lost (long white)"
        LineLost = 2
    }

    export enum MissionState {
        //% block="IDLE"
        Idle = 0,
        //% block="FOLLOW_LINE"
        FollowLine = 1,
        //% block="APPROACH_JUNCTION"
        ApproachJunction = 2,
        //% block="CROSS_JUNCTION"
        CrossJunction = 3,
        //% block="TURN_LEFT"
        TurnLeft = 4,
        //% block="TURN_RIGHT"
        TurnRight = 5,
        //% block="CROSS_GAP"
        CrossGap = 6,
        //% block="RECOVER_LINE"
        RecoverLine = 7,
        //% block="FINISHED"
        Finished = 8,
        //% block="ERROR"
        Error = 9
    }

    export enum LampColor {
        //% block="off"
        Off = 0,
        //% block="red"
        Red = 1,
        //% block="green"
        Green = 2,
        //% block="yellow"
        Yellow = 3,
        //% block="blue"
        Blue = 4,
        //% block="magenta"
        Magenta = 5,
        //% block="cyan"
        Cyan = 6,
        //% block="white"
        White = 7
    }

    export enum LoopStat {
        //% block="last"
        Last = 0,
        //% block="average"
        Average = 1,
        //% block="longest"
        Longest = 2
    }

    export enum DebugItem {
        //% block="raw sensors"
        Raw = 0,
        //% block="normalized sensors"
        Normalized = 1,
        //% block="error"
        Error = 2,
        //% block="derivative"
        Derivative = 3,
        //% block="motor speeds"
        MotorSpeeds = 4,
        //% block="junction count"
        JunctionCount = 5,
        //% block="mission state"
        MissionState = 6,
        //% block="loop timing"
        LoopTiming = 7
    }
}
