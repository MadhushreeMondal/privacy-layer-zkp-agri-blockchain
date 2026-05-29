pragma circom 2.1.6;
include "../../node_modules/circomlib/circuits/comparators.circom";

template PriceVerification() {
    signal input selling_price;
    signal input min_price;
    signal input max_price;
    signal output out;

    component gteMin = GreaterEqThan(32);
    component lteMax = LessEqThan(32);

    gteMin.in[0] <== selling_price;
    gteMin.in[1] <== min_price;
    lteMax.in[0] <== selling_price;
    lteMax.in[1] <== max_price;

    out <== gteMin.out * lteMax.out;
    out === 1;
}

component main { public [min_price, max_price] } = PriceVerification();
