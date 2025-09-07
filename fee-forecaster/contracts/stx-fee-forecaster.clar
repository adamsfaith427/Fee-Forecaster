;; On-chain RPC Call Cost Calculator for Developers
;; A comprehensive cost estimation system for blockchain operations
;; Written in Clarity for Stacks Blockchain

;; ===========================================
;; CONSTANTS AND ERROR CODES
;; ===========================================

(define-constant CONTRACT_OWNER tx-sender)
(define-constant ERR_NOT_AUTHORIZED (err u100))
(define-constant ERR_NOT_FOUND (err u101))
(define-constant ERR_INVALID_INPUT (err u102))
(define-constant ERR_ALREADY_EXISTS (err u103))
(define-constant ERR_INSUFFICIENT_FUNDS (err u104))
(define-constant ERR_CALCULATION_FAILED (err u105))

;; Gas cost constants (in micro-STX)
(define-constant BASE_TRANSACTION_COST u1000)
(define-constant STORAGE_COST_PER_BYTE u10)
(define-constant COMPUTATION_UNIT_COST u5)
(define-constant NETWORK_FEE_MULTIPLIER u150) ;; 1.5x multiplier for network congestion

;; ===========================================
;; DATA VARIABLES
;; ===========================================

(define-data-var next-calculator-id uint u1)
(define-data-var next-estimate-id uint u1)
(define-data-var base-gas-price uint u1000) ;; Base gas price in micro-STX
(define-data-var network-congestion-multiplier uint u100) ;; Percentage (100 = 1.0x)
(define-data-var total-calculations-performed uint u0)

;; ===========================================
;; DATA MAPS
;; ===========================================

;; RPC operation definitions and their base costs
(define-map rpc-operations
  { operation-name: (string-ascii 64) }
  {
    base-cost: uint,                    ;; Base cost in computation units
    storage-bytes: uint,                ;; Storage requirement in bytes
    complexity-factor: uint,            ;; Complexity multiplier (100 = 1.0x)
    network-calls: uint,                ;; Number of network calls required
    is-read-only: bool,                 ;; Whether it's a read-only operation
    category: (string-ascii 32),        ;; Category: storage, computation, network
    description: (string-ascii 256),    ;; Operation description
    last-updated: uint,                 ;; Last update block height
    created-by: principal               ;; Who added this operation
  }
)

;; Developer cost calculators (saved configurations)
(define-map cost-calculators
  { calculator-id: uint }
  {
    developer: principal,
    name: (string-ascii 64),
    description: (string-ascii 256),
    target-blockchain: (string-ascii 32), ;; stacks, ethereum, bitcoin
    operations: (list 20 (string-ascii 64)), ;; List of operation names
    estimated-daily-calls: uint,
    estimated-monthly-calls: uint,
    created-at: uint,
    is-public: bool
  }
)

;; Cost estimation history
(define-map cost-estimates
  { estimate-id: uint }
  {
    calculator-id: (optional uint),
    developer: principal,
    operation-name: (string-ascii 64),
    estimated-cost: uint,               ;; Total cost in micro-STX
    gas-cost: uint,                     ;; Gas portion
    storage-cost: uint,                 ;; Storage portion
    network-cost: uint,                 ;; Network portion
    call-frequency: uint,               ;; Calls per day
    total-daily-cost: uint,             ;; Daily cost projection
    total-monthly-cost: uint,           ;; Monthly cost projection
    network-conditions: (string-ascii 64), ;; low, medium, high congestion
    timestamp: uint,
    additional-params: (optional (string-ascii 512))
  }
)

;; Developer profiles for cost tracking
(define-map developer-profiles
  { developer: principal }
  {
    username: (string-ascii 32),
    project-name: (string-ascii 64),
    target-budget-monthly: uint,        ;; Monthly budget in micro-STX
    total-estimates-made: uint,
    total-calculators-created: uint,
    average-daily-operations: uint,
    preferred-blockchain: (string-ascii 32),
    notification-threshold: uint,       ;; Budget alert threshold
    created-at: uint,
    is-verified: bool
  }
)

;; Blockchain network statistics
(define-map network-stats
  { blockchain: (string-ascii 32), date: uint }
  {
    average-gas-price: uint,
    congestion-level: uint,             ;; 1-10 scale
    total-transactions: uint,
    average-block-time: uint,
    network-utilization: uint           ;; Percentage
  }
)

;; Cost optimization suggestions
(define-map optimization-suggestions
  { operation-name: (string-ascii 64) }
  {
    suggestion-text: (string-ascii 512),
    potential-savings: uint,            ;; Percentage savings
    difficulty-level: (string-ascii 16), ;; easy, medium, hard
    category: (string-ascii 32),        ;; gas, storage, network
    created-by: principal,
    votes: uint,                        ;; Community votes
    is-verified: bool
  }
)

;; ===========================================
;; INITIALIZATION FUNCTIONS
;; ===========================================

;; Initialize default RPC operations
(define-private (init-default-operations)
  (begin
    ;; Stacks operations
    (map-set rpc-operations
      { operation-name: "contract-call" }
      {
        base-cost: u50,
        storage-bytes: u256,
        complexity-factor: u150,
        network-calls: u1,
        is-read-only: false,
        category: "computation",
        description: "Execute a smart contract function call",
        last-updated: stacks-block-height,
        created-by: CONTRACT_OWNER
      }
    )
    
    (map-set rpc-operations
      { operation-name: "read-only-call" }
      {
        base-cost: u10,
        storage-bytes: u0,
        complexity-factor: u50,
        network-calls: u1,
        is-read-only: true,
        category: "computation",
        description: "Execute a read-only contract function",
        last-updated: stacks-block-height,
        created-by: CONTRACT_OWNER
      }
    )
    
    (map-set rpc-operations
      { operation-name: "stx-transfer" }
      {
        base-cost: u25,
        storage-bytes: u64,
        complexity-factor: u100,
        network-calls: u1,
        is-read-only: false,
        category: "network",
        description: "Transfer STX tokens",
        last-updated: stacks-block-height,
        created-by: CONTRACT_OWNER
      }
    )
    
    (map-set rpc-operations
      { operation-name: "deploy-contract" }
      {
        base-cost: u500,
        storage-bytes: u10240,
        complexity-factor: u300,
        network-calls: u1,
        is-read-only: false,
        category: "storage",
        description: "Deploy a new smart contract",
        last-updated: stacks-block-height,
        created-by: CONTRACT_OWNER
      }
    )
    
    (map-set rpc-operations
      { operation-name: "get-block-info" }
      {
        base-cost: u5,
        storage-bytes: u0,
        complexity-factor: u50,
        network-calls: u1,
        is-read-only: true,
        category: "network",
        description: "Retrieve blockchain block information",
        last-updated: stacks-block-height,
        created-by: CONTRACT_OWNER
      }
    )
    
    (map-set rpc-operations
      { operation-name: "get-account-info" }
      {
        base-cost: u8,
        storage-bytes: u0,
        complexity-factor: u75,
        network-calls: u1,
        is-read-only: true,
        category: "network",
        description: "Get account balance and nonce information",
        last-updated: stacks-block-height,
        created-by: CONTRACT_OWNER
      }
    )
  )
)

;; ===========================================
;; CORE CALCULATION FUNCTIONS
;; ===========================================

;; Calculate base operation cost
(define-private (calculate-base-cost (operation-name (string-ascii 64)))
  (let ((operation (map-get? rpc-operations { operation-name: operation-name })))
    (match operation
      op (let ((base-cost (get base-cost op))
               (storage-cost (* (get storage-bytes op) STORAGE_COST_PER_BYTE))
               (computation-cost (* base-cost COMPUTATION_UNIT_COST))
               (complexity-adjusted-cost (/ (* computation-cost (get complexity-factor op)) u100)))
           (+ BASE_TRANSACTION_COST storage-cost complexity-adjusted-cost))
      u0)
  )
)

;; Apply network conditions to cost
(define-private (apply-network-conditions (base-cost uint) (congestion-level uint))
  (let ((multiplier (+ u100 (* congestion-level u10)))) ;; 10% increase per congestion level
    (/ (* base-cost multiplier) u100)
  )
)

;; Calculate total cost for operation
(define-public (calculate-operation-cost 
    (operation-name (string-ascii 64))
    (call-frequency uint)
    (congestion-level uint))
  (let ((base-cost (calculate-base-cost operation-name))
        (network-adjusted-cost (apply-network-conditions base-cost congestion-level))
        (daily-cost (* network-adjusted-cost call-frequency))
        (monthly-cost (* daily-cost u30)))
    (begin
      (var-set total-calculations-performed (+ (var-get total-calculations-performed) u1))
      (ok {
        single-call-cost: network-adjusted-cost,
        daily-cost: daily-cost,
        monthly-cost: monthly-cost,
        base-cost: base-cost,
        congestion-multiplier: (+ u100 (* congestion-level u10))
      })
    )
  )
)

;; Create detailed cost estimate
(define-public (create-cost-estimate
    (operation-name (string-ascii 64))
    (call-frequency uint)
    (congestion-level uint)
    (additional-params (optional (string-ascii 512))))
  (let ((estimate-id (var-get next-estimate-id))
        (operation (unwrap! (map-get? rpc-operations { operation-name: operation-name }) ERR_NOT_FOUND))
        (cost-calc (unwrap! (calculate-operation-cost operation-name call-frequency congestion-level) ERR_CALCULATION_FAILED)))
    
    (let ((total-cost (get single-call-cost cost-calc))
          (gas-portion (/ (* total-cost u60) u100))  ;; 60% gas
          (storage-portion (/ (* total-cost u25) u100)) ;; 25% storage
          (network-portion (/ (* total-cost u15) u100)) ;; 15% network
          (congestion-desc (if (<= congestion-level u3) "low" 
                              (if (<= congestion-level u6) "medium" "high"))))
      
      (map-set cost-estimates
        { estimate-id: estimate-id }
        {
          calculator-id: none,
          developer: tx-sender,
          operation-name: operation-name,
          estimated-cost: total-cost,
          gas-cost: gas-portion,
          storage-cost: storage-portion,
          network-cost: network-portion,
          call-frequency: call-frequency,
          total-daily-cost: (get daily-cost cost-calc),
          total-monthly-cost: (get monthly-cost cost-calc),
          network-conditions: congestion-desc,
          timestamp: stacks-block-height,
          additional-params: additional-params
        }
      )
      
      (var-set next-estimate-id (+ estimate-id u1))
      (ok estimate-id)
    )
  )
)

;; ===========================================
;; DEVELOPER MANAGEMENT FUNCTIONS
;; ===========================================

;; Create developer profile
(define-public (create-developer-profile
    (username (string-ascii 32))
    (project-name (string-ascii 64))
    (monthly-budget uint)
    (preferred-blockchain (string-ascii 32)))
  (let ((existing-profile (map-get? developer-profiles { developer: tx-sender })))
    (asserts! (is-none existing-profile) ERR_ALREADY_EXISTS)
    (asserts! (> (len username) u2) ERR_INVALID_INPUT)
    (asserts! (> (len project-name) u0) ERR_INVALID_INPUT)
    
    (map-set developer-profiles
      { developer: tx-sender }
      {
        username: username,
        project-name: project-name,
        target-budget-monthly: monthly-budget,
        total-estimates-made: u0,
        total-calculators-created: u0,
        average-daily-operations: u0,
        preferred-blockchain: preferred-blockchain,
        notification-threshold: (/ (* monthly-budget u80) u100), ;; 80% of budget
        created-at: stacks-block-height,
        is-verified: false
      }
    )
    (ok true)
  )
)

;; Create cost calculator configuration
(define-public (create-cost-calculator
    (name (string-ascii 64))
    (description (string-ascii 256))
    (target-blockchain (string-ascii 32))
    (operations (list 20 (string-ascii 64)))
    (daily-calls uint)
    (is-public bool))
  (let ((calculator-id (var-get next-calculator-id))
        (profile (map-get? developer-profiles { developer: tx-sender })))
    (asserts! (> (len name) u0) ERR_INVALID_INPUT)
    (asserts! (> (len operations) u0) ERR_INVALID_INPUT)
    
    (map-set cost-calculators
      { calculator-id: calculator-id }
      {
        developer: tx-sender,
        name: name,
        description: description,
        target-blockchain: target-blockchain,
        operations: operations,
        estimated-daily-calls: daily-calls,
        estimated-monthly-calls: (* daily-calls u30),
        created-at: stacks-block-height,
        is-public: is-public
      }
    )
    
    ;; Update developer profile if exists
    (match profile
      dev-profile (map-set developer-profiles
        { developer: tx-sender }
        (merge dev-profile { total-calculators-created: (+ (get total-calculators-created dev-profile) u1) }))
      true
    )
    
    (var-set next-calculator-id (+ calculator-id u1))
    (ok calculator-id)
  )
)

;; Calculate total cost for a calculator configuration
(define-public (calculate-total-calculator-cost (calculator-id uint))
  (let ((calculator (unwrap! (map-get? cost-calculators { calculator-id: calculator-id }) ERR_NOT_FOUND)))
    (let ((operations (get operations calculator))
          (daily-calls (get estimated-daily-calls calculator)))
      ;; This would ideally use fold to calculate costs for all operations
      ;; For simplicity, we'll calculate cost for the first operation
      (match (element-at operations u0)
        first-op (calculate-operation-cost first-op daily-calls u5) ;; Assuming medium congestion
        ERR_CALCULATION_FAILED
      )
    )
  )
)

;; ===========================================
;; OPERATION MANAGEMENT FUNCTIONS
;; ===========================================

;; Add new RPC operation (admin or verified developers)
(define-public (add-rpc-operation
    (operation-name (string-ascii 64))
    (base-cost uint)
    (storage-bytes uint)
    (complexity-factor uint)
    (network-calls uint)
    (is-read-only bool)
    (category (string-ascii 32))
    (description (string-ascii 256)))
  (let ((existing-op (map-get? rpc-operations { operation-name: operation-name }))
        (dev-profile (map-get? developer-profiles { developer: tx-sender })))
    (asserts! (is-none existing-op) ERR_ALREADY_EXISTS)
    (asserts! (or (is-eq tx-sender CONTRACT_OWNER)
                  (and (is-some dev-profile) 
                       (get is-verified (unwrap-panic dev-profile)))) ERR_NOT_AUTHORIZED)
    (asserts! (> (len operation-name) u0) ERR_INVALID_INPUT)
    
    (map-set rpc-operations
      { operation-name: operation-name }
      {
        base-cost: base-cost,
        storage-bytes: storage-bytes,
        complexity-factor: complexity-factor,
        network-calls: network-calls,
        is-read-only: is-read-only,
        category: category,
        description: description,
        last-updated: stacks-block-height,
        created-by: tx-sender
      }
    )
    (ok true)
  )
)

;; Update network statistics
(define-public (update-network-stats
    (blockchain (string-ascii 32))
    (avg-gas-price uint)
    (congestion-level uint)
    (total-txns uint)
    (avg-block-time uint)
    (utilization uint))
  (let ((today (/ stacks-block-height u144))) ;; Approximate daily blocks
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (asserts! (<= congestion-level u10) ERR_INVALID_INPUT)
    (asserts! (<= utilization u100) ERR_INVALID_INPUT)
    
    (map-set network-stats
      { blockchain: blockchain, date: today }
      {
        average-gas-price: avg-gas-price,
        congestion-level: congestion-level,
        total-transactions: total-txns,
        average-block-time: avg-block-time,
        network-utilization: utilization
      }
    )
    (ok true)
  )
)

;; ===========================================
;; OPTIMIZATION FUNCTIONS
;; ===========================================

;; Add optimization suggestion
(define-public (add-optimization-suggestion
    (operation-name (string-ascii 64))
    (suggestion-text (string-ascii 512))
    (potential-savings uint)
    (difficulty (string-ascii 16))
    (category (string-ascii 32)))
  (let ((operation (unwrap! (map-get? rpc-operations { operation-name: operation-name }) ERR_NOT_FOUND)))
    (asserts! (> (len suggestion-text) u10) ERR_INVALID_INPUT)
    (asserts! (<= potential-savings u90) ERR_INVALID_INPUT) ;; Max 90% savings
    
    (map-set optimization-suggestions
      { operation-name: operation-name }
      {
        suggestion-text: suggestion-text,
        potential-savings: potential-savings,
        difficulty-level: difficulty,
        category: category,
        created-by: tx-sender,
        votes: u0,
        is-verified: false
      }
    )
    (ok true)
  )
)

;; Vote for optimization suggestion
(define-public (vote-optimization-suggestion (operation-name (string-ascii 64)))
  (let ((suggestion (unwrap! (map-get? optimization-suggestions { operation-name: operation-name }) ERR_NOT_FOUND)))
    (map-set optimization-suggestions
      { operation-name: operation-name }
      (merge suggestion { votes: (+ (get votes suggestion) u1) })
    )
    (ok true)
  )
)

;; ===========================================
;; READ-ONLY FUNCTIONS
;; ===========================================

;; Get RPC operation details
(define-read-only (get-operation-info (operation-name (string-ascii 64)))
  (map-get? rpc-operations { operation-name: operation-name })
)

;; Get developer profile
(define-read-only (get-developer-profile (developer principal))
  (map-get? developer-profiles { developer: developer })
)

;; Get cost calculator
(define-read-only (get-cost-calculator (calculator-id uint))
  (map-get? cost-calculators { calculator-id: calculator-id })
)

;; Get cost estimate
(define-read-only (get-cost-estimate (estimate-id uint))
  (map-get? cost-estimates { estimate-id: estimate-id })
)

;; Get network statistics
(define-read-only (get-network-stats (blockchain (string-ascii 32)) (date uint))
  (map-get? network-stats { blockchain: blockchain, date: date })
)

;; Get optimization suggestion
(define-read-only (get-optimization-suggestion (operation-name (string-ascii 64)))
  (map-get? optimization-suggestions { operation-name: operation-name })
)

;; Get contract statistics
(define-read-only (get-contract-stats)
  {
    total-calculations: (var-get total-calculations-performed),
    total-calculators: (- (var-get next-calculator-id) u1),
    total-estimates: (- (var-get next-estimate-id) u1),
    current-gas-price: (var-get base-gas-price),
    network-congestion: (var-get network-congestion-multiplier)
  }
)

;; Calculate cost comparison between operations
(define-read-only (compare-operation-costs 
    (op1 (string-ascii 64)) 
    (op2 (string-ascii 64))
    (frequency uint))
  (let ((cost1 (calculate-base-cost op1))
        (cost2 (calculate-base-cost op2)))
    {
      operation-1: op1,
      operation-2: op2,
      cost-1: (* cost1 frequency),
      cost-2: (* cost2 frequency),
      difference: (if (> cost1 cost2) (- cost1 cost2) (- cost2 cost1)),
      cheaper-option: (if (< cost1 cost2) op1 op2),
      savings-percentage: (if (> cost1 cost2) 
                             (/ (* (- cost1 cost2) u100) cost1)
                             (/ (* (- cost2 cost1) u100) cost2))
    }
  )
)

;; ===========================================
;; ADMIN FUNCTIONS
;; ===========================================

;; Update base gas price
(define-public (update-base-gas-price (new-price uint))
  (begin
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (var-set base-gas-price new-price)
    (ok true)
  )
)

;; Verify developer
(define-public (verify-developer (developer principal))
  (let ((profile (unwrap! (map-get? developer-profiles { developer: developer }) ERR_NOT_FOUND)))
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (map-set developer-profiles
      { developer: developer }
      (merge profile { is-verified: true })
    )
    (ok true)
  )
)

;; Initialize contract with default data
(define-public (initialize-contract)
  (begin
    (asserts! (is-eq tx-sender CONTRACT_OWNER) ERR_NOT_AUTHORIZED)
    (init-default-operations)
    (ok true)
  )
)