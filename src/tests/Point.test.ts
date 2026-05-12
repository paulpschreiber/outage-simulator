import {describe, test, expect} from "@jest/globals";
import Point from "../classes/Point";

describe("Point", () => {
    test("starts at zero zero", () => {
        const point = new Point();

        expect(point.x).toBe(0.0);
        expect(point.y).toBe(0.0);
    });

    test("setX changes x", () => {
        const point = new Point();

        point.setX(2.2);
        expect(point.x).toBe(2.2);
    });

    test("setY changes y", () => {
        const point = new Point();

        point.setY(4.4);
        expect(point.y).toBe(4.4);

    });

    test("setx, sety changes both x,y", () => {
        const point = new Point();

        point.setX(1.2);
        point.setY(2.5);

        expect(point.x).toBe(1.2);
        expect(point.y).toBe(2.5)
    });
});