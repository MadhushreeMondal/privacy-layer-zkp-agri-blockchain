pragma circom 2.1.6;
include "../../node_modules/circomlib/circuits/comparators.circom";

template YieldVerification() {
    signal input yield;
    signal input minimum_threshold;
    signal output out;

    component gte = GreaterEqThan(32);
    gte.in[0] <== yield;
    gte.in[1] <== minimum_threshold;

    out <== gte.out;
    out === 1;
}

component main { public [minimum_threshold] } = YieldVerification();
