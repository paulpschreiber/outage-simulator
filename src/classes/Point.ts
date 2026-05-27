export default class Point {
    x: number;
    y: number;

    constructor(x?: number, y?: number) {
        this.x = x ?? 0.0;
        this.y = y ?? 0.0;
    }


    setX(x: number) {
        this.x = x;
    }

    setY(y: number) {
        this.y = y;
    }
}