const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("AgriculturalRegistry", function () {
  it("registers and verifies a data hash", async function () {
    const Registry = await ethers.getContractFactory("AgriculturalRegistry");
    const registry = await Registry.deploy();
    const dataHash = ethers.id("potato-price-payload");

    await registry.registerDataHash(dataHash, "potato", "price");
    expect(await registry.recordCount()).to.equal(1n);

    await registry.verifyRecord(1, dataHash);
    const record = await registry.getRecord(1);
    expect(record.verified).to.equal(true);
  });
});
