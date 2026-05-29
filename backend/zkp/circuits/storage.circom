pragma circom 2.1.6;
include "../../node_modules/circomlib/circuits/comparators.circom";

template StorageCompliance() {
    signal input min_temp;
    signal input max_temp;
    signal input lower_limit;
    signal input upper_limit;
    signal output out;

    component gteLower = GreaterEqThan(32);
    component lteUpper = LessEqThan(32);

    gteLower.in[0] <== min_temp;
    gteLower.in[1] <== lower_limit;
    lteUpper.in[0] <== max_temp;
    lteUpper.in[1] <== upper_limit;

    out <== gteLower.out * lteUpper.out;
    out === 1;
}

component main { public [lower_limit, upper_limit] } = StorageCompliance();
