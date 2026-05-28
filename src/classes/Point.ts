export default class Point {
    x: number;
    y: number;

    constructor(x?: number, y?: number) {
        //FR-3A: system shall keep track of the positon of each crew
        //FR-3B: system shall keep track of the position of each storm
        this.x = x ?? 0.0;
        this.y = y ?? 0.0;
    }

    //supports FR-3A/3B: positions of storm/crew can be updated 
    setX(x: number) {
        this.x = x;
    }
    //supports FR-3A/3B: positions of storm/crew can be updated
    setY(y: number) {
        this.y = y;
    }
}
