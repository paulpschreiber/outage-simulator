import Crew from "./Crew";
import Leaderboard from "./Leaderboard";
import type Storm from "./Storm";

export default class Scenario {//this entire class is filled with things we never wrote down which is crazy for a glorified data class

    leaderboard: Leaderboard;
    stormUsed: Storm;
    initalCrews: Array<Crew>;
    //initialState: State;

    constructor(leaderboard:Leaderboard, initalcrews: Array<Crew>, storm: Storm) {

        this.leaderboard = leaderboard
        this.initalCrews = initalcrews
        this.stormUsed = storm


    }
}