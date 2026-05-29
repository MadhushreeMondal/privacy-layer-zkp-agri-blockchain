pragma circom 2.1.6;
include "../../node_modules/circomlib/circuits/comparators.circom";

template InventoryProof() {
    signal input inventory;
    signal input required_quantity;
    signal output out;

    component gte = GreaterEqThan(32);
    gte.in[0] <== inventory;
    gte.in[1] <== required_quantity;

    out <== gte.out;
    out === 1;
}

component main { public [required_quantity] } = InventoryProof();
