# RPC Cost Calculator Contract

A comprehensive on-chain cost estimation system for blockchain operations built on the Stacks blockchain using Clarity smart contracts. This contract helps developers accurately estimate and optimize the costs of their DApp operations across different blockchain networks.

## Overview

The RPC Cost Calculator provides developers with tools to:
- Calculate realistic costs for various blockchain operations
- Create and manage cost estimation profiles
- Track and optimize operational expenses
- Compare costs between different operation types
- Get optimization suggestions from the community
- Monitor network conditions and their impact on costs

## Features

### 🧮 Cost Calculation Engine
- **Operation-specific pricing**: Pre-configured costs for common blockchain operations
- **Dynamic pricing**: Adjusts costs based on network congestion levels
- **Multi-factor cost analysis**: Considers gas, storage, and network costs separately
- **Frequency-based projections**: Calculate daily and monthly cost projections

### 👨‍💻 Developer Profiles
- **Personal cost tracking**: Create profiles to track your DApp's operational costs
- **Budget management**: Set monthly budgets and receive alerts
- **Historical data**: Track your cost estimation history
- **Verification system**: Verified developers can contribute operation definitions

### 📊 Cost Calculators
- **Custom configurations**: Save reusable cost calculation setups
- **Multi-operation support**: Calculate costs for complex DApp workflows
- **Public/private modes**: Share calculators with the community or keep them private
- **Template system**: Use pre-built calculators for common use cases

### 🔍 Optimization Tools
- **Cost comparison**: Compare different operations to find cheaper alternatives
- **Community suggestions**: Get optimization tips from other developers
- **Savings calculator**: Estimate potential cost reductions
- **Best practices**: Access curated optimization strategies

### 📈 Network Analytics
- **Real-time statistics**: Track network congestion and gas prices
- **Historical trends**: Analyze cost patterns over time
- **Multi-blockchain support**: Support for Stacks and other networks
- **Predictive modeling**: Forecast future costs based on network trends

## Smart Contract Architecture

### Data Structures

#### Operations Map
```clarity
{
  operation-name: string-ascii,
  base-cost: uint,
  storage-bytes: uint,
  complexity-factor: uint,
  network-calls: uint,
  is-read-only: bool,
  category: string-ascii,
  description: string-ascii
}
```

#### Developer Profiles
```clarity
{
  username: string-ascii,
  project-name: string-ascii,
  target-budget-monthly: uint,
  total-estimates-made: uint,
  preferred-blockchain: string-ascii,
  is-verified: bool
}
```

#### Cost Estimates
```clarity
{
  operation-name: string-ascii,
  estimated-cost: uint,
  call-frequency: uint,
  total-daily-cost: uint,
  total-monthly-cost: uint,
  network-conditions: string-ascii,
  timestamp: uint
}
```

## Getting Started

### Prerequisites
- Stacks wallet (Leather, Xverse, or Hiro)
- STX tokens for transaction fees
- Basic understanding of Stacks blockchain

### Installation

1. **Deploy the contract** to the Stacks blockchain:
```bash
clarinet deploy --network testnet
```

2. **Initialize the contract** with default operations:
```clarity
(contract-call? .rpc-cost-calculator initialize-contract)
```

3. **Create a developer profile**:
```clarity
(contract-call? .rpc-cost-calculator create-developer-profile
  "myusername"
  "My DApp Project"
  u5000000  ;; 5 STX monthly budget
  "stacks")
```

## Usage Examples

### Basic Cost Calculation

Calculate the cost of contract calls:
```clarity
;; Calculate cost for 100 contract calls per day at medium congestion (level 5)
(contract-call? .rpc-cost-calculator calculate-operation-cost
  "contract-call"
  u100
  u5)
```

### Creating a Cost Calculator

Set up a reusable calculator for your DApp:
```clarity
(contract-call? .rpc-cost-calculator create-cost-calculator
  "My DApp Cost Calculator"
  "Calculator for my decentralized application"
  "stacks"
  (list "contract-call" "read-only-call" "stx-transfer")
  u500    ;; 500 daily calls
  true)   ;; Make it public
```

### Detailed Cost Estimation

Create a detailed estimate with additional parameters:
```clarity
(contract-call? .rpc-cost-calculator create-cost-estimate
  "stx-transfer"
  u50     ;; 50 transfers per day
  u3      ;; Low-medium congestion
  (some "user-payment-processing"))
```

### Cost Comparison

Compare costs between different operations:
```clarity
(contract-call? .rpc-cost-calculator compare-operation-costs
  "contract-call"
  "read-only-call"
  u100)   ;; frequency
```

## Available Operations

### Stacks Operations
| Operation | Base Cost | Category | Read-Only |
|-----------|-----------|----------|-----------|
| `contract-call` | 50 | computation | ❌ |
| `read-only-call` | 10 | computation | ✅ |
| `stx-transfer` | 25 | network | ❌ |
| `deploy-contract` | 500 | storage | ❌ |
| `get-block-info` | 5 | network | ✅ |
| `get-account-info` | 8 | network | ✅ |

## API Reference

### Public Functions

#### Core Calculation Functions
- `calculate-operation-cost(operation-name, frequency, congestion-level)` - Calculate costs for an operation
- `create-cost-estimate(operation-name, frequency, congestion-level, params)` - Create detailed estimate
- `calculate-total-calculator-cost(calculator-id)` - Calculate total cost for a calculator

#### Profile Management
- `create-developer-profile(username, project-name, budget, blockchain)` - Create developer profile
- `create-cost-calculator(name, description, blockchain, operations, calls, public)` - Create calculator

#### Operation Management
- `add-rpc-operation(...)` - Add new operation (admin/verified only)
- `add-optimization-suggestion(...)` - Add optimization tip
- `vote-optimization-suggestion(operation-name)` - Vote on suggestions

#### Admin Functions
- `update-base-gas-price(new-price)` - Update gas price (owner only)
- `verify-developer(developer)` - Verify developer (owner only)
- `update-network-stats(...)` - Update network statistics (owner only)

### Read-Only Functions

- `get-operation-info(operation-name)` - Get operation details
- `get-developer-profile(developer)` - Get profile information
- `get-cost-calculator(calculator-id)` - Get calculator details
- `get-cost-estimate(estimate-id)` - Get estimate details
- `get-contract-stats()` - Get contract statistics
- `compare-operation-costs(op1, op2, frequency)` - Compare operation costs
- `get-optimization-suggestion(operation-name)` - Get optimization tips

## Cost Model

### Base Cost Calculation
```
Total Cost = Base Transaction Cost + Storage Cost + Computation Cost
```

Where:
- **Base Transaction Cost**: Fixed cost per transaction (1000 micro-STX)
- **Storage Cost**: `storage_bytes × 10` micro-STX per byte
- **Computation Cost**: `base_cost × complexity_factor × 5` micro-STX

### Network Congestion Multiplier
```
Adjusted Cost = Base Cost × (100 + congestion_level × 10) / 100
```

Congestion levels:
- 1-3: Low congestion (10-30% increase)
- 4-6: Medium congestion (40-60% increase)  
- 7-10: High congestion (70-100% increase)

## Testing

The contract includes comprehensive unit tests covering:

```bash
npm test
```

Test categories:
- ✅ Contract initialization
- ✅ Developer profile management
- ✅ Cost calculation functions
- ✅ Calculator management
- ✅ Operation management
- ✅ Cost comparison functions
- ✅ Optimization suggestions
- ✅ Network statistics
- ✅ Admin functions
- ✅ Integration workflows

## Security Considerations

### Access Control
- **Contract Owner**: Can add operations, update gas prices, verify developers
- **Verified Developers**: Can add new operation definitions
- **Regular Users**: Can create profiles, calculators, and estimates

### Input Validation
- String length validation for all text inputs
- Numeric range validation for costs and percentages
- Prevention of duplicate profiles and operations
- Sanitization of user-provided data

### Economic Security
- Rate limiting on expensive operations
- Maximum savings percentage caps (90%)
- Budget threshold alerts
- Cost calculation overflow protection

## Contributing

### Adding New Operations

Verified developers can add new operations:

```clarity
(contract-call? .rpc-cost-calculator add-rpc-operation
  "new-operation"
  u75              ;; base cost
  u256             ;; storage bytes
  u150             ;; complexity factor
  u1               ;; network calls
  false            ;; not read-only
  "custom"         ;; category
  "Description of the new operation")
```

### Optimization Suggestions

Help the community by adding optimization tips:

```clarity
(contract-call? .rpc-cost-calculator add-optimization-suggestion
  "contract-call"
  "Use read-only calls when possible to reduce costs"
  u40              ;; 40% potential savings
  "easy"           ;; difficulty level
  "gas")           ;; category
```

## Roadmap

### Phase 1 (Current)
- ✅ Basic cost calculation engine
- ✅ Developer profiles and calculators
- ✅ Stacks blockchain support
- ✅ Community optimization suggestions

### Phase 2 (Q2 2024)
- 🔄 Multi-blockchain support (Bitcoin, Ethereum)
- 🔄 Advanced analytics dashboard
- 🔄 API endpoints for external integration
- 🔄 Mobile app integration

### Phase 3 (Q3 2024)
- 📋 Machine learning cost predictions
- 📋 Automated optimization recommendations
- 📋 Enterprise features and SLA tracking
- 📋 Cross-chain cost comparison

## Support

### Documentation
- [Stacks Documentation](https://docs.stacks.co/)
- [Clarity Language Reference](https://docs.stacks.co/clarity/)

### Community
- [Discord](https://discord.gg/stacks)
- [GitHub Issues](https://github.com/your-repo/rpc-cost-calculator/issues)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/stacks)

### Contact
- Email: support@rpccalculator.io
- Twitter: [@RPCCalculator](https://twitter.com/rpccalculator)

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Acknowledgments

- Stacks Foundation for blockchain infrastructure
- Clarity language developers
- Community contributors and testers
- Beta testing developers and projects

---

**Disclaimer**: This tool provides cost estimates based on current network conditions and historical data. Actual costs may vary due to network congestion, gas price fluctuations, and other factors. Always test on testnet before mainnet deployment.