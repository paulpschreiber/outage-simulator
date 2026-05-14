import {describe, test, expect} from "@jest/globals";

import GameManager from "../classes/GameManager";
import Storm from "../classes/Storm";

describe ("GameManager", () => {

test("calcoutage works", () => {//99% sure this is wrong but i havent slept
        const gm = new GameManager();


        const x1 = new Storm()
        const x2 = new Storm()
        const x3 = new Storm()

        x1.populationAffected = 1000
        x2.populationAffected = 1000
        x3.populationAffected = 2000

        x1.damage = 0.5
        x2.damage = 0.5
        x3.damage = 1.0

        gm.stormStates = [x1,x2,x3]


        expect(gm.calcTotalPercent).toBe(1000);
    });
})