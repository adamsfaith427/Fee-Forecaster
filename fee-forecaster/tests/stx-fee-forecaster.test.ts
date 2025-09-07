import { describe, expect, it, beforeEach } from "vitest";

const accounts = simnet.getAccounts();
const address1 = accounts.get("wallet_1")!;
const address2 = accounts.get("wallet_2")!;
const deployerAddress = accounts.get("deployer")!;

const contractName = "rpc-cost-calculator";

// Helper functions to create Clarity values without @stacks/transactions
// Note: These assume your testing framework provides these utilities
// or you have alternative methods to create Clarity values

const clarityHelpers = {
  uint: (value) => ({ type: 'uint', value: BigInt(value) }),
  bool: (value) => ({ type: 'bool', value }),
  stringAscii: (value) => ({ type: 'string-ascii', value }),
  principal: (value) => ({ type: 'principal', value }),
  some: (value) => ({ type: 'some', value }),
  none: () => ({ type: 'none' }),
  list: (items) => ({ type: 'list', value: items })
};

describe("RPC Cost Calculator Contract", () => {
  beforeEach(() => {
    // Initialize contract with default operations
    const initResponse = simnet.callPublicFn(
      contractName,
      "initialize-contract",
      [],
      deployerAddress
    );
    expect(initResponse.result).toBeOk(clarityHelpers.bool(true));
  });

  describe("Contract Initialization", () => {
    it("should initialize with default RPC operations", () => {
      const contractCall = simnet.callReadOnlyFn(
        contractName,
        "get-operation-info",
        [clarityHelpers.stringAscii("contract-call")],
        address1
      );

      expect(contractCall.result).toBeOk();
      const operationData = contractCall.result.expectOk().expectTuple();
      expect(operationData["base-cost"]).toBeUint(50);
      expect(operationData["storage-bytes"]).toBeUint(256);
      expect(operationData["is-read-only"]).toBeBool(false);
    });

    it("should have correct contract stats after initialization", () => {
      const stats = simnet.callReadOnlyFn(
        contractName,
        "get-contract-stats",
        [],
        address1
      );

      const statsData = stats.result.expectTuple();
      expect(statsData["total-calculations"]).toBeUint(0);
      expect(statsData["total-calculators"]).toBeUint(0);
      expect(statsData["total-estimates"]).toBeUint(0);
    });
  });

  describe("Developer Profile Management", () => {
    it("should create a developer profile successfully", () => {
      const createProfile = simnet.callPublicFn(
        contractName,
        "create-developer-profile",
        [
          clarityHelpers.stringAscii("testdev"),
          clarityHelpers.stringAscii("Test DApp Project"),
          clarityHelpers.uint(1000000), // 1 STX monthly budget
          clarityHelpers.stringAscii("stacks")
        ],
        address1
      );

      expect(createProfile.result).toBeOk(clarityHelpers.bool(true));
    });

    it("should not allow duplicate developer profiles", () => {
      // Create first profile
      simnet.callPublicFn(
        contractName,
        "create-developer-profile",
        [
          clarityHelpers.stringAscii("testdev"),
          clarityHelpers.stringAscii("Test Project"),
          clarityHelpers.uint(1000000),
          clarityHelpers.stringAscii("stacks")
        ],
        address1
      );

      // Try to create duplicate
      const duplicateProfile = simnet.callPublicFn(
        contractName,
        "create-developer-profile",
        [
          clarityHelpers.stringAscii("testdev2"),
          clarityHelpers.stringAscii("Another Project"),
          clarityHelpers.uint(500000),
          clarityHelpers.stringAscii("stacks")
        ],
        address1
      );

      expect(duplicateProfile.result).toBeErr(clarityHelpers.uint(103)); // ERR_ALREADY_EXISTS
    });

    it("should retrieve developer profile correctly", () => {
      // Create profile
      simnet.callPublicFn(
        contractName,
        "create-developer-profile",
        [
          clarityHelpers.stringAscii("devuser"),
          clarityHelpers.stringAscii("My DApp"),
          clarityHelpers.uint(2000000),
          clarityHelpers.stringAscii("stacks")
        ],
        address1
      );

      // Retrieve profile
      const profile = simnet.callReadOnlyFn(
        contractName,
        "get-developer-profile",
        [clarityHelpers.principal(address1)],
        address1
      );

      expect(profile.result).toBeSome();
      const profileData = profile.result.expectSome().expectTuple();
      expect(profileData["username"]).toBeStringAscii("devuser");
      expect(profileData["project-name"]).toBeStringAscii("My DApp");
      expect(profileData["target-budget-monthly"]).toBeUint(2000000);
      expect(profileData["is-verified"]).toBeBool(false);
    });

    it("should validate input parameters for profile creation", () => {
      const invalidProfile = simnet.callPublicFn(
        contractName,
        "create-developer-profile",
        [
          clarityHelpers.stringAscii("ab"), // Too short username
          clarityHelpers.stringAscii("Project"),
          clarityHelpers.uint(1000000),
          clarityHelpers.stringAscii("stacks")
        ],
        address1
      );

      expect(invalidProfile.result).toBeErr(clarityHelpers.uint(102)); // ERR_INVALID_INPUT
    });
  });

  describe("Cost Calculation Functions", () => {
    it("should calculate operation cost correctly", () => {
      const costCalculation = simnet.callPublicFn(
        contractName,
        "calculate-operation-cost",
        [
          clarityHelpers.stringAscii("contract-call"),
          clarityHelpers.uint(100), // 100 calls per day
          clarityHelpers.uint(5)    // Medium congestion level
        ],
        address1
      );

      expect(costCalculation.result).toBeOk();
      const costData = costCalculation.result.expectOk().expectTuple();
      expect(costData["single-call-cost"]).toBeUint();
      expect(costData["daily-cost"]).toBeUint();
      expect(costData["monthly-cost"]).toBeUint();
      
      // Verify that monthly cost is 30x daily cost
      const dailyCost = Number(costData["daily-cost"].value);
      const monthlyCost = Number(costData["monthly-cost"].value);
      expect(monthlyCost).toBe(dailyCost * 30);
    });

    it("should handle different congestion levels", () => {
      const lowCongestion = simnet.callPublicFn(
        contractName,
        "calculate-operation-cost",
        [clarityHelpers.stringAscii("contract-call"), clarityHelpers.uint(1), clarityHelpers.uint(1)],
        address1
      );

      const highCongestion = simnet.callPublicFn(
        contractName,
        "calculate-operation-cost",
        [clarityHelpers.stringAscii("contract-call"), clarityHelpers.uint(1), clarityHelpers.uint(9)],
        address1
      );

      expect(lowCongestion.result).toBeOk();
      expect(highCongestion.result).toBeOk();

      const lowCost = Number(lowCongestion.result.expectOk().expectTuple()["single-call-cost"].value);
      const highCost = Number(highCongestion.result.expectOk().expectTuple()["single-call-cost"].value);
      
      expect(highCost).toBeGreaterThan(lowCost);
    });

    it("should fail for non-existent operations", () => {
      const invalidOperation = simnet.callPublicFn(
        contractName,
        "calculate-operation-cost",
        [
          clarityHelpers.stringAscii("non-existent-op"),
          clarityHelpers.uint(10),
          clarityHelpers.uint(5)
        ],
        address1
      );

      // Should return 0 cost for non-existent operations
      expect(invalidOperation.result).toBeOk();
      const costData = invalidOperation.result.expectOk().expectTuple();
      expect(costData["single-call-cost"]).toBeUint(0);
    });

    it("should create detailed cost estimates", () => {
      const estimate = simnet.callPublicFn(
        contractName,
        "create-cost-estimate",
        [
          clarityHelpers.stringAscii("stx-transfer"),
          clarityHelpers.uint(50),  // 50 transfers per day
          clarityHelpers.uint(3),   // Low-medium congestion
          clarityHelpers.some(clarityHelpers.stringAscii("wallet-integration-testing"))
        ],
        address1
      );

      expect(estimate.result).toBeOk();
      const estimateId = estimate.result.expectOk().expectUint();
      expect(estimateId).toBeUint(1);

      // Retrieve the estimate
      const retrievedEstimate = simnet.callReadOnlyFn(
        contractName,
        "get-cost-estimate",
        [clarityHelpers.uint(estimateId)],
        address1
      );

      expect(retrievedEstimate.result).toBeSome();
      const estimateData = retrievedEstimate.result.expectSome().expectTuple();
      expect(estimateData["operation-name"]).toBeStringAscii("stx-transfer");
      expect(estimateData["call-frequency"]).toBeUint(50);
    });
  });

  describe("Cost Calculator Management", () => {
    beforeEach(() => {
      // Create a developer profile for testing
      simnet.callPublicFn(
        contractName,
        "create-developer-profile",
        [
          clarityHelpers.stringAscii("testdev"),
          clarityHelpers.stringAscii("Test Project"),
          clarityHelpers.uint(1000000),
          clarityHelpers.stringAscii("stacks")
        ],
        address1
      );
    });

    it("should create a cost calculator successfully", () => {
      const calculator = simnet.callPublicFn(
        contractName,
        "create-cost-calculator",
        [
          clarityHelpers.stringAscii("My DApp Calculator"),
          clarityHelpers.stringAscii("Cost calculator for my decentralized application"),
          clarityHelpers.stringAscii("stacks"),
          clarityHelpers.list([
            clarityHelpers.stringAscii("contract-call"),
            clarityHelpers.stringAscii("read-only-call"),
            clarityHelpers.stringAscii("stx-transfer")
          ]),
          clarityHelpers.uint(200), // 200 daily calls
          clarityHelpers.bool(true) // Public calculator
        ],
        address1
      );

      expect(calculator.result).toBeOk();
      const calculatorId = calculator.result.expectOk().expectUint();
      expect(calculatorId).toBeUint(1);
    });

    it("should retrieve calculator information", () => {
      // Create calculator first
      const calculatorResult = simnet.callPublicFn(
        contractName,
        "create-cost-calculator",
        [
          clarityHelpers.stringAscii("Test Calculator"),
          clarityHelpers.stringAscii("Testing purposes"),
          clarityHelpers.stringAscii("stacks"),
          clarityHelpers.list([clarityHelpers.stringAscii("contract-call")]),
          clarityHelpers.uint(100),
          clarityHelpers.bool(false)
        ],
        address1
      );

      const calculatorId = calculatorResult.result.expectOk().expectUint();

      // Retrieve calculator
      const retrievedCalculator = simnet.callReadOnlyFn(
        contractName,
        "get-cost-calculator",
        [clarityHelpers.uint(calculatorId)],
        address1
      );

      expect(retrievedCalculator.result).toBeSome();
      const calcData = retrievedCalculator.result.expectSome().expectTuple();
      expect(calcData["name"]).toBeStringAscii("Test Calculator");
      expect(calcData["is-public"]).toBeBool(false);
      expect(calcData["estimated-daily-calls"]).toBeUint(100);
      expect(calcData["estimated-monthly-calls"]).toBeUint(3000);
    });

    it("should validate calculator input parameters", () => {
      const invalidCalculator = simnet.callPublicFn(
        contractName,
        "create-cost-calculator",
        [
          clarityHelpers.stringAscii(""), // Empty name
          clarityHelpers.stringAscii("Description"),
          clarityHelpers.stringAscii("stacks"),
          clarityHelpers.list([]),         // Empty operations list
          clarityHelpers.uint(100),
          clarityHelpers.bool(true)
        ],
        address1
      );

      expect(invalidCalculator.result).toBeErr(clarityHelpers.uint(102)); // ERR_INVALID_INPUT
    });
  });

  describe("Operation Management", () => {
    it("should allow contract owner to add new operations", () => {
      const newOperation = simnet.callPublicFn(
        contractName,
        "add-rpc-operation",
        [
          clarityHelpers.stringAscii("custom-operation"),
          clarityHelpers.uint(75),          // base cost
          clarityHelpers.uint(128),         // storage bytes
          clarityHelpers.uint(120),         // complexity factor
          clarityHelpers.uint(2),           // network calls
          clarityHelpers.bool(false),       // not read-only
          clarityHelpers.stringAscii("custom"),
          clarityHelpers.stringAscii("A custom operation for testing")
        ],
        deployerAddress
      );

      expect(newOperation.result).toBeOk(clarityHelpers.bool(true));

      // Verify the operation was added
      const operationInfo = simnet.callReadOnlyFn(
        contractName,
        "get-operation-info",
        [clarityHelpers.stringAscii("custom-operation")],
        address1
      );

      expect(operationInfo.result).toBeSome();
      const opData = operationInfo.result.expectSome().expectTuple();
      expect(opData["base-cost"]).toBeUint(75);
      expect(opData["category"]).toBeStringAscii("custom");
    });

    it("should not allow non-authorized users to add operations", () => {
      const unauthorizedOperation = simnet.callPublicFn(
        contractName,
        "add-rpc-operation",
        [
          clarityHelpers.stringAscii("unauthorized-op"),
          clarityHelpers.uint(50),
          clarityHelpers.uint(64),
          clarityHelpers.uint(100),
          clarityHelpers.uint(1),
          clarityHelpers.bool(true),
          clarityHelpers.stringAscii("test"),
          clarityHelpers.stringAscii("Unauthorized operation")
        ],
        address1 // Non-owner, non-verified user
      );

      expect(unauthorizedOperation.result).toBeErr(clarityHelpers.uint(100)); // ERR_NOT_AUTHORIZED
    });

    it("should not allow duplicate operation names", () => {
      const duplicateOperation = simnet.callPublicFn(
        contractName,
        "add-rpc-operation",
        [
          clarityHelpers.stringAscii("contract-call"), // Already exists
          clarityHelpers.uint(100),
          clarityHelpers.uint(512),
          clarityHelpers.uint(200),
          clarityHelpers.uint(1),
          clarityHelpers.bool(false),
          clarityHelpers.stringAscii("duplicate"),
          clarityHelpers.stringAscii("Duplicate operation")
        ],
        deployerAddress
      );

      expect(duplicateOperation.result).toBeErr(clarityHelpers.uint(103)); // ERR_ALREADY_EXISTS
    });
  });

  describe("Cost Comparison Functions", () => {
    it("should compare costs between different operations", () => {
      const comparison = simnet.callReadOnlyFn(
        contractName,
        "compare-operation-costs",
        [
          clarityHelpers.stringAscii("contract-call"),
          clarityHelpers.stringAscii("read-only-call"),
          clarityHelpers.uint(100) // frequency
        ],
        address1
      );

      expect(comparison.result).toBeOk();
      const compData = comparison.result.expectTuple();
      expect(compData["operation-1"]).toBeStringAscii("contract-call");
      expect(compData["operation-2"]).toBeStringAscii("read-only-call");
      expect(compData["cost-1"]).toBeUint();
      expect(compData["cost-2"]).toBeUint();
      expect(compData["difference"]).toBeUint();
      expect(compData["cheaper-option"]).toBeStringAscii();
      expect(compData["savings-percentage"]).toBeUint();
    });

    it("should identify the cheaper operation correctly", () => {
      const comparison = simnet.callReadOnlyFn(
        contractName,
        "compare-operation-costs",
        [
          clarityHelpers.stringAscii("deploy-contract"), // Expensive operation
          clarityHelpers.stringAscii("get-block-info"),  // Cheap operation
          clarityHelpers.uint(1)
        ],
        address1
      );

      const compData = comparison.result.expectTuple();
      expect(compData["cheaper-option"]).toBeStringAscii("get-block-info");
    });
  });

  describe("Optimization Suggestions", () => {
    it("should allow adding optimization suggestions", () => {
      const suggestion = simnet.callPublicFn(
        contractName,
        "add-optimization-suggestion",
        [
          clarityHelpers.stringAscii("contract-call"),
          clarityHelpers.stringAscii("Use read-only calls when possible to reduce gas costs significantly"),
          clarityHelpers.uint(60), // 60% potential savings
          clarityHelpers.stringAscii("easy"),
          clarityHelpers.stringAscii("gas")
        ],
        address1
      );

      expect(suggestion.result).toBeOk(clarityHelpers.bool(true));

      // Retrieve the suggestion
      const retrievedSuggestion = simnet.callReadOnlyFn(
        contractName,
        "get-optimization-suggestion",
        [clarityHelpers.stringAscii("contract-call")],
        address1
      );

      expect(retrievedSuggestion.result).toBeSome();
      const suggestionData = retrievedSuggestion.result.expectSome().expectTuple();
      expect(suggestionData["potential-savings"]).toBeUint(60);
      expect(suggestionData["difficulty-level"]).toBeStringAscii("easy");
    });

    it("should allow voting on suggestions", () => {
      // Add suggestion first
      simnet.callPublicFn(
        contractName,
        "add-optimization-suggestion",
        [
          clarityHelpers.stringAscii("stx-transfer"),
          clarityHelpers.stringAscii("Batch multiple transfers in single transaction"),
          clarityHelpers.uint(30),
          clarityHelpers.stringAscii("medium"),
          clarityHelpers.stringAscii("gas")
        ],
        address1
      );

      // Vote on suggestion
      const vote = simnet.callPublicFn(
        contractName,
        "vote-optimization-suggestion",
        [clarityHelpers.stringAscii("stx-transfer")],
        address2
      );

      expect(vote.result).toBeOk(clarityHelpers.bool(true));

      // Check vote count
      const suggestion = simnet.callReadOnlyFn(
        contractName,
        "get-optimization-suggestion",
        [clarityHelpers.stringAscii("stx-transfer")],
        address1
      );

      const suggestionData = suggestion.result.expectSome().expectTuple();
      expect(suggestionData["votes"]).toBeUint(1);
    });

    it("should validate suggestion parameters", () => {
      const invalidSuggestion = simnet.callPublicFn(
        contractName,
        "add-optimization-suggestion",
        [
          clarityHelpers.stringAscii("contract-call"),
          clarityHelpers.stringAscii("Short"), // Too short suggestion
          clarityHelpers.uint(95), // Invalid savings percentage (>90%)
          clarityHelpers.stringAscii("easy"),
          clarityHelpers.stringAscii("gas")
        ],
        address1
      );

      expect(invalidSuggestion.result).toBeErr(clarityHelpers.uint(102)); // ERR_INVALID_INPUT
    });
  });

  describe("Network Statistics", () => {
    it("should allow contract owner to update network stats", () => {
      const updateStats = simnet.callPublicFn(
        contractName,
        "update-network-stats",
        [
          clarityHelpers.stringAscii("stacks"),
          clarityHelpers.uint(2000),  // avg gas price
          clarityHelpers.uint(7),     // congestion level
          clarityHelpers.uint(50000), // total transactions
          clarityHelpers.uint(600),   // avg block time in seconds
          clarityHelpers.uint(75)     // 75% utilization
        ],
        deployerAddress
      );

      expect(updateStats.result).toBeOk(clarityHelpers.bool(true));
    });

    it("should not allow non-owner to update network stats", () => {
      const unauthorizedUpdate = simnet.callPublicFn(
        contractName,
        "update-network-stats",
        [
          clarityHelpers.stringAscii("stacks"),
          clarityHelpers.uint(1500),
          clarityHelpers.uint(5),
          clarityHelpers.uint(40000),
          clarityHelpers.uint(550),
          clarityHelpers.uint(60)
        ],
        address1 // Non-owner
      );

      expect(unauthorizedUpdate.result).toBeErr(clarityHelpers.uint(100)); // ERR_NOT_AUTHORIZED
    });

    it("should validate network stats parameters", () => {
      const invalidStats = simnet.callPublicFn(
        contractName,
        "update-network-stats",
        [
          clarityHelpers.stringAscii("stacks"),
          clarityHelpers.uint(1000),
          clarityHelpers.uint(15), // Invalid congestion level (>10)
          clarityHelpers.uint(30000),
          clarityHelpers.uint(500),
          clarityHelpers.uint(50)
        ],
        deployerAddress
      );

      expect(invalidStats.result).toBeErr(clarityHelpers.uint(102)); // ERR_INVALID_INPUT
    });
  });

  describe("Admin Functions", () => {
    it("should allow contract owner to update base gas price", () => {
      const updateGasPrice = simnet.callPublicFn(
        contractName,
        "update-base-gas-price",
        [clarityHelpers.uint(1500)],
        deployerAddress
      );

      expect(updateGasPrice.result).toBeOk(clarityHelpers.bool(true));

      // Verify the update in contract stats
      const stats = simnet.callReadOnlyFn(
        contractName,
        "get-contract-stats",
        [],
        address1
      );

      const statsData = stats.result.expectTuple();
      expect(statsData["current-gas-price"]).toBeUint(1500);
    });

    it("should allow contract owner to verify developers", () => {
      // Create developer profile first
      simnet.callPublicFn(
        contractName,
        "create-developer-profile",
        [
          clarityHelpers.stringAscii("verifieddev"),
          clarityHelpers.stringAscii("Verified Project"),
          clarityHelpers.uint(1000000),
          clarityHelpers.stringAscii("stacks")
        ],
        address1
      );

      // Verify the developer
      const verifyDev = simnet.callPublicFn(
        contractName,
        "verify-developer",
        [clarityHelpers.principal(address1)],
        deployerAddress
      );

      expect(verifyDev.result).toBeOk(clarityHelpers.bool(true));

      // Check verification status
      const profile = simnet.callReadOnlyFn(
        contractName,
        "get-developer-profile",
        [clarityHelpers.principal(address1)],
        address1
      );

      const profileData = profile.result.expectSome().expectTuple();
      expect(profileData["is-verified"]).toBeBool(true);
    });

    it("should not allow non-owner to perform admin functions", () => {
      const unauthorizedGasUpdate = simnet.callPublicFn(
        contractName,
        "update-base-gas-price",
        [clarityHelpers.uint(2000)],
        address1 // Non-owner
      );

      expect(unauthorizedGasUpdate.result).toBeErr(clarityHelpers.uint(100)); // ERR_NOT_AUTHORIZED
    });
  });

  describe("Integration Tests", () => {
    it("should handle complete developer workflow", () => {
      // 1. Create developer profile
      const profile = simnet.callPublicFn(
        contractName,
        "create-developer-profile",
        [
          clarityHelpers.stringAscii("fulldev"),
          clarityHelpers.stringAscii("Full Stack DApp"),
          clarityHelpers.uint(5000000), // 5 STX monthly budget
          clarityHelpers.stringAscii("stacks")
        ],
        address1
      );
      expect(profile.result).toBeOk(clarityHelpers.bool(true));

      // 2. Create cost calculator
      const calculator = simnet.callPublicFn(
        contractName,
        "create-cost-calculator",
        [
          clarityHelpers.stringAscii("Production Calculator"),
          clarityHelpers.stringAscii("Production environment cost estimation"),
          clarityHelpers.stringAscii("stacks"),
          clarityHelpers.list([
            clarityHelpers.stringAscii("contract-call"),
            clarityHelpers.stringAscii("read-only-call"),
            clarityHelpers.stringAscii("stx-transfer")
          ]),
          clarityHelpers.uint(500), // 500 daily calls
          clarityHelpers.bool(false)
        ],
        address1
      );
      const calculatorId = calculator.result.expectOk().expectUint();

      // 3. Create multiple cost estimates
      const estimate1 = simnet.callPublicFn(
        contractName,
        "create-cost-estimate",
        [
          clarityHelpers.stringAscii("contract-call"),
          clarityHelpers.uint(300),
          clarityHelpers.uint(4),
          clarityHelpers.some(clarityHelpers.stringAscii("user-registration"))
        ],
        address1
      );
      expect(estimate1.result).toBeOk();

      const estimate2 = simnet.callPublicFn(
        contractName,
        "create-cost-estimate",
        [
          clarityHelpers.stringAscii("read-only-call"),
          clarityHelpers.uint(200),
          clarityHelpers.uint(2),
          clarityHelpers.some(clarityHelpers.stringAscii("data-queries"))
        ],
        address1
      );
      expect(estimate2.result).toBeOk();

      // 4. Verify total calculations increased
      const finalStats = simnet.callReadOnlyFn(
        contractName,
        "get-contract-stats",
        [],
        address1
      );

      const statsData = finalStats.result.expectTuple();
      expect(Number(statsData["total-calculations"].value)).toBeGreaterThan(0);
      expect(Number(statsData["total-estimates"].value)).toBe(2);
    });

    it("should calculate realistic costs for different operation types", () => {
      const operations = [
        "contract-call",
        "read-only-call", 
        "stx-transfer",
        "deploy-contract",
        "get-block-info",
        "get-account-info"
      ];

      const costs = [];

      operations.forEach(op => {
        const cost = simnet.callPublicFn(
          contractName,
          "calculate-operation-cost",
          [clarityHelpers.stringAscii(op), clarityHelpers.uint(1), clarityHelpers.uint(5)],
          address1
        );

        expect(cost.result).toBeOk();
        const costValue = Number(cost.result.expectOk().expectTuple()["single-call-cost"].value);
        costs.push(costValue);
      });

      // Verify cost ordering makes sense
      const deployIndex = operations.indexOf("deploy-contract");
      const readOnlyIndex = operations.indexOf("read-only-call");
      const contractCallIndex = operations.indexOf("contract-call");

      expect(costs[deployIndex]).toBeGreaterThan(costs[contractCallIndex]);
      expect(costs[contractCallIndex]).toBeGreaterThan(costs[readOnlyIndex]);
    });
  });
});