pragma circom 2.1.6;
include "../../node_modules/circomlib/circuits/comparators.circom";

template OrganicCompliance() {
    signal input pesticide_amount;
    signal input organic_limit;
    signal output out;

    component lte = LessEqThan(32);
    lte.in[0] <== pesticide_amount;
    lte.in[1] <== organic_limit;

    out <== lte.out;
    out === 1;
}

component main { public [organic_limit] } = OrganicCompliance();
