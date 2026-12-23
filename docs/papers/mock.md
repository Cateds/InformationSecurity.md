---
title: 模拟卷真题解析 (Mock Exam)
description: UESTC4036 — Mock Exam
sidebar:
  order: 2
card-bg: ../assets/covers/paper-mock.svg
---

> 答案由 Gemini Neon 提供，仅供参考。

## Q1：威胁向量、恶意软件、主动攻击与 Playfair 加密 [25]

**(a)** Briefly explain ‘threat vector’ with an example. How a threat vector can be identified? [7]

<details>
<summary>参考解答</summary>

- **定义**：威胁向量（Threat Vector）指明了安全威胁的 _来源（Origin）_ 以及它到达受保护资产或目标所经过的 _路径（Path）_。
- **示例**：组织外部攻击者向内部员工发送一封极具诱惑力的钓鱼邮件，附件中夹带伪装成正常文件的木马可执行程序；员工一旦打开附件，终端即遭沦陷。
- **识别方法**：系统梳理组织关心的安全威胁，编制一张涵盖 **来源 (Source)**、**威胁手段 (Threat)** 与 **受影响资产/目标 (Target/Asset)** 三列的威胁向量清单表，逐条映射并评估风险。

</details>

**(b)** What is the difference between a virus and a worm? [4]

<details>
<summary>参考解答</summary>

- **病毒 (Virus)**：自复制恶意代码，但 _必须寄生在宿主文件或可执行程序中_ 才能传播与触发——每当用户运行宿主文件时，病毒随之执行并感染更多文件。
- **蠕虫 (Worm)**：独立运行的自复制恶意程序，_无需依附或修改宿主文件_，而是主动利用网络服务或操作系统漏洞在不同主机间自动传播。

</details>

**(c)** Explain active attack with the aid of a diagram. Give some examples of active attacks. [7]

<details>
<summary>参考解答</summary>

- **定义**：攻击者主动干预通信流或目标系统，直接 _篡改数据流、伪造消息或破坏系统可用性_，主要威胁 **完整性 (Integrity)** 与 **可用性 (Availability)**（相较之下，被动攻击仅窃听分析而不改动数据）。

```mermaid
flowchart LR
    A["Alice (合法发送方)"] -- "1. 截获/修改或重放" --> D["Darth (主动攻击者)"]
    D -- "2. 伪造/篡改/重放消息" --> B["Bob (合法接收方)"]
    A -. "3. 正常信道被阻断 (DoS)" .-> B
```

- **典型示例**：
  - **伪装 (Masquerade)**：冒充高权限合法实体（例如重放捕获的合法认证序列以窃取特权）；
  - **重放 (Replay)**：被动录下合法数据包后再次发送以触发非授权操作；
  - **消息篡改 (Modification of Messages)**：改动、延迟或重排合法消息内容；
  - **拒绝服务 (Denial of Service, DoS)**：耗尽带宽或计算资源使合法服务瘫痪；
  - **抵赖 (Repudiation)**：事后否认曾发送或接收过某条消息。

</details>

**(d)** Design a Playfair cipher matrix for a given keyword `Chengdu`. Encrypt the following plaintext using this Playfair cipher matrix: `My place is secure`. [7]

<details>
<summary>参考解答</summary>

1. **构造 `5 × 5` 矩阵**（关键词 `CHENGDU`，`I/J` 合并，其余字母按顺序补齐）：

| | 0 | 1 | 2 | 3 | 4 |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **0** | `C` | `H` | `E` | `N` | `G` |
| **1** | `D` | `U` | `A` | `B` | `F` |
| **2** | `I/J` | `K` | `L` | `M` | `O` |
| **3** | `P` | `Q` | `R` | `S` | `T` |
| **4** | `V` | `W` | `X` | `Y` | `Z` |

2. **明文分组**（去空格，遇同组重复字母 `SS` 插入填充符 `X`）：
   `MY` | `PL` | `AC` | `EI` | `SX` | `SE` | `CU` | `RE`
3. **逐组加密**（同行右移、同列下移、矩形取同行另一列）：
   - `MY`（同列 col 3）$\to$ `SN`
   - `PL`（矩形）$\to$ `RI`
   - `AC`（矩形）$\to$ `DE`
   - `EI`（矩形）$\to$ `CL`
   - `SX`（矩形）$\to$ `RY`
   - `SE`（矩形）$\to$ `RN`
   - `CU`（矩形）$\to$ `HD`
   - `RE`（同列 col 2）$\to$ `XA`
4. **最终密文**：`SN RI DE CL RY RN HD XA`

</details>

## Q2：AES 轮变换、雪崩效应与公钥解密原理 [25]

**(a)** Explain the `AddRoundKey` transformation function for AES method. [4]

<details>
<summary>参考解答</summary>

在正向 `AddRoundKey` 变换中，当前 `128-bit` 的状态矩阵（State）与本轮对应的 `128-bit` 轮密钥（Round Key）执行 **逐比特异或 (Bitwise XOR)**。既可按列视作状态矩阵的每列 `4` 字节与轮密钥的 `1` 个字（Word）异或，也可直接按字节逐一异或。由于异或满足自反性（$A \oplus K \oplus K = A$），其逆变换就是自身。

</details>

**(b)** What is avalanche effect of an encryption algorithm? [4]

<details>
<summary>参考解答</summary>

雪崩效应（Avalanche Effect）是衡量现代分组密码扩散能力的核心指标：明文或密钥中 _哪怕只翻转 `1 bit`_，都应当导致输出密文中 _大约一半的比特发生不可预测的翻转_，从而使攻击者无法通过观察相似明文的密文差异反推密钥或内部结构。

</details>

**(c)** Explain the process of `ShiftRows` and perform the `ShiftRows` operation on the following state matrix. [7]

| `87` | `F2` | `4D` | `97` |
| :---: | :---: | :---: | :---: |
| `EC` | `6E` | `4C` | `90` |
| `4A` | `C3` | `46` | `E7` |
| `8C` | `D8` | `95` | `A6` |

<details>
<summary>参考解答</summary>

- **规则**：对 `4 × 4` 状态矩阵的每一行执行循环左移——第 `0` 行不动（左移 `0` 字节），第 `1` 行循环左移 `1` 字节，第 `2` 行循环左移 `2` 字节，第 `3` 行循环左移 `3` 字节。
- **运算结果**：

| `87` | `F2` | `4D` | `97` |
| :---: | :---: | :---: | :---: |
| `6E` | `4C` | `90` | `EC` |
| `46` | `E7` | `4A` | `C3` |
| `A6` | `8C` | `D8` | `95` |

</details>

**(d)** What are the essential steps for proper functioning of public key decryption algorithm? Explain with the aid of a diagram. [10]

<details>
<summary>参考解答</summary>

```mermaid
flowchart LR
    P["明文 X"] --> E["加密算法 E(PU_a, X)"]
    PU["Alice 的公钥 PU_a\n(取自 Bob 的公钥环)"] --> E
    E -- "密文 Y" --> D["解密算法 D(PR_a, Y)"]
    PR["Alice 的私钥 PR_a\n(仅 Alice 保密持有)"] --> D
    D --> P2["还原明文 X"]
```

实现机密性公钥通信的四个核心步骤：

1. 每位用户生成一对数学上配对的密钥（公钥 `PU` 与私钥 `PR`）；
2. 每位用户将公钥公布在公开目录或可访问介质中（他人维护一份公开密钥环），并将配对的私钥严格保密；
3. 当 Bob 希望向 Alice 发送机密消息 $X$ 时，Bob 使用 **Alice 的公钥** `PU_a` 对明文加密，生成密文 $Y = E(PU_a, X)$ 并发送；
4. Alice 收到密文 $Y$ 后，使用 **自己的私钥** `PR_a` 解密还原明文 $X = D(PR_a, Y)$。由于全网只有 Alice 掌握 `PR_a`，任何第三方截获 $Y$ 都无法解密。

</details>

## Q3：区块链节点、故障模型、性能计算与 CFT 推导 [25]

**(a)** Blockchain is an emerging distributed ledger technology to record data/transactions. Please answer the below questions about the basics of this technology.

**(a)(i)** List three different nodes in blockchain system, and indicate which node can generate new transactions. [4]

<details>
<summary>参考解答</summary>

三类基础节点：**全节点 (Full Node)**、**轻节点 (Lightweight Node)** 和 **矿工节点 (Miner Node)**。其中 _全节点与轻节点_ 可代表用户发起并生成新交易（矿工节点专职参与共识与打包出块）。

</details>

**(a)(ii)** Blockchain has some unique features that distinguish it from traditional database systems. List any three features of blockchain system. [3]

<details>
<summary>参考解答</summary>

任选三项即可：去中心化（Decentralization）、透明性（Transparency）、不可篡改性（Immutability）、高可用性（Availability）、安全性（Security）、防篡改联动（Data Tampering Resistance）、假名性（Pseudonymity）、不可否认性（Non-Repudiation）、可审计性（Auditability）。

</details>

**(a)(iii)** Explain the access permission respectively for public chain, private chain and consortium chain. [3]

<details>
<summary>参考解答</summary>

- **公有链 (Public Blockchain)**：**非许可型 (Permissionless)**，任何节点可随时自由加入、退出与参与挖矿；
- **私有链 (Private Blockchain)**：**许可型 (Permissioned)**，节点进出与读写均受单一中心机构审批；
- **联盟链 (Consortium Blockchain)**：**许可型 (Permissioned)**，仅由联盟成员共同审批节点准入，且仅授权成员参与验证记账。

</details>

**(b)** To resist attacks, blockchain has unique working principles for data/transactions management.

**(b)(i)** List and explain two typical failures occurred in a blockchain system. [4]

<details>
<summary>参考解答</summary>

- **崩溃故障 (Crash Failure)**：节点因宕机或断网无法正常工作（停止收发数据），但不会伪造或篡改消息；
- **拜占庭故障/攻击 (Byzantine Failure/Attack)**：恶意节点表现出任意行为，可主动发送虚假或自相矛盾的消息破坏共识。

</details>

**(b)(ii)** List any three consensus mechanisms used in blockchain systems. [3]

<details>
<summary>参考解答</summary>

任选三种：`PoW`、`PoS`、`Paxos`、`Raft`、`PBFT`。

</details>

**(b)(iii)** Suppose a blockchain network has a block size of `6 MBytes`, transaction size of `80 Bytes`, block time is `200 seconds` and it requires to wait for `20 blocks` to confirm any new block. Calculate the average block confirmation time and transaction per second (throughput) of this blockchain network. [3]

<details>
<summary>参考解答</summary>

- 交易吞吐量（按 $1\ \text{MByte} = 10^6\ \text{Bytes}$ 计）：

  $$
  \text{TPS} = \frac{6 \times 10^6\ \text{Bytes}}{80\ \text{Bytes} \times 200\ \text{s}} = \frac{6{,}000{,}000}{16{,}000} = 375\ \text{Tx/s}
  $$

  （注：官方模拟卷参考答案此处漏了一位小数点误写作 `37.5 Tx/second`，按公式准确结果应为 `375 Tx/s`。）

- 平均区块确认时间：$20 \times 200\ \text{s} = 4000\ \text{s}$。

</details>

**(b)(iv)** If there are `3` crash-failure nodes participating in a distributed consensus process, calculate the minimum number of legitimate nodes to achieve crash-failure tolerance (the derivation should be provided). [3]

<details>
<summary>参考解答</summary>

崩溃容错（CFT，如 Paxos / Raft）要求容忍 $f$ 个崩溃节点时，总节点数 $N$ 必须满足多数派原则：

$$
N \ge 2f + 1
$$

代入 $f = 3$，得总节点数至少为 $N \ge 2 \times 3 + 1 = 7$，因此所需的 _最少合法（正常）节点数_ 为：

$$
N - f = 7 - 3 = 4
$$

</details>

**(b)(v)** Explain the advantages of sharding. [2]

<details>
<summary>参考解答</summary>

**分片 (Sharding)** 的优势（任答两点）：更高的可扩展性（High Scalability）、成倍提升交易处理容量与吞吐量（Great Transaction Capacity）、降低单节点存储与计算成本（Low Cost）。

</details>

## Q4：共识算法综合与区块链认知无线电 [25]

**(a)** Consensus is the key component of a blockchain system.

**(a)(i)** Consider a PoW-based blockchain system with participating nodes ($N_1, N_2, N_3, N_4$), with computing power (hash rate) values $\phi_1 = 3,\ \phi_2 = 5,\ \phi_3 = 4$, and $\phi_4 = x$. If the probability of winning the puzzle by $N_1$ is `20%`, calculate the value of $x$. [3]

<details>
<summary>参考解答</summary>

由 PoW 获胜概率公式：

$$
P_{w_1} = \frac{\phi_1}{\phi_1 + \phi_2 + \phi_3 + \phi_4} = \frac{3}{3 + 5 + 4 + x} = 20\% = 0.2
$$

解得 $12 + x = 15 \implies x = 3$。

</details>

**(a)(ii)** Discuss the advantages of PoS over PoW. [2]

<details>
<summary>参考解答</summary>

PoS 相比 PoW 的核心优势：_能耗大幅降低_（无需高强度哈希挖矿）、_硬件算力门槛低_、_确认速度更快且分叉更少_。

</details>

**(a)(iii)** Paxos is a fundamental consensus mechanism in distributed systems to reach an agreement by using a broadcast way. Explain the main process of Paxos, including the nodes and phases. [5]

<details>
<summary>参考解答</summary>

- **三类角色**：**Proposer**（发起提案）、**Acceptor**（评估、承诺并投票接受提案）、**Learner**（学习最终决议）。
- **Phase 1（Prepare 阶段）**：Proposer 选定全局唯一递增编号 $n$ 发送 `prepare(n)` 给多数 Acceptor；Acceptor 若未承诺过更大编号，则承诺不再接受小于 $n$ 的提案，并回复 `promise(n)`（若此前已接受过旧提案，必须一并附带返回）。
- **Phase 2（Accept 阶段，含 Learning）**：Proposer 收齐多数 `promise` 后确定值 $v$（若有历史提案则必须沿用编号最大者的值，否则自由取值），广播 `accept(n, v)`；未违背承诺的 Acceptor 回复 `accepted(n, v)` 并通知所有 Learner；多数派接受后共识达成。

</details>

**(a)(iv)** If there are `3` Byzantine attackers participating in a distributed consensus process, calculate the minimum number of legitimate nodes to achieve Byzantine attack tolerance (derivations should be provided). [3]

<details>
<summary>参考解答</summary>

拜占庭容错（BFT，如 PBFT）要求在 $f$ 个节点静默时仍靠 $n - f$ 个节点推进，且回复中诚实节点数 $(n - f) - f$ 严格大于恶意节点数 $f$：

$$
n - 2f > f \implies n \ge 3f + 1
$$

代入 $f = 3$，总节点数至少为 $3 \times 3 + 1 = 10$，故 _最少合法节点数_ 为 $10 - 3 = 7$。

</details>

**(a)(v)** List the three roles that the nodes can take in the RAFT consensus mechanism and indicate if the RAFT can resist Byzantine attacks/failures. [4]

<details>
<summary>参考解答</summary>

Raft 三类节点角色：**Leader**、**Follower**、**Candidate**。Raft _不能_ 抵御拜占庭攻击/故障（仅提供崩溃容错 CFT）。

</details>

**(b)** Applying blockchain to wireless cognitive radio is promising to establish a trusted spectrum sharing scheme.

**(b)(i)** List any two benefits of avoiding user access collisions happening in a wireless communication network. [2]

<details>
<summary>参考解答</summary>

任答两点：提升系统吞吐量、提高频谱利用率、降低重传带来的通信时延、降低终端能耗、增强网络连通性。

</details>

**(b)(ii)** Explain licensed spectrum and unlicensed spectrum in a wireless radio system. [2]

<details>
<summary>参考解答</summary>

**授权频谱 (Licensed Spectrum)** 由政府监管机构管理，需付费购买牌照后由持牌运营商独占使用；**非授权频谱 (Unlicensed Spectrum / ISM)** 对所有用户免费开放、无需牌照即可随时接入。

</details>

**(b)(iii)** List any two challenges of using blockchain technology into cognitive radio networks. [2]

<details>
<summary>参考解答</summary>

任答两点：无线信道带宽受限导致的共识通信开销过高、移动设备存储与内存瓶颈、高动态拓扑下的节点进出与账本归属/治理问题、计算资源消耗。

</details>

**(b)(iv)** List any other two potential blockchain-enabled applications. [2]

<details>
<summary>参考解答</summary>

任答两个：智能网联汽车（CAV 安全驾驶评估）、D2D 边缘协同缓存、食品供应链溯源、智能电网（Smart Grid）、医疗健康数据共享、数字身份认证等。

</details>
## 考点索引

| 题号 | 考点 | 对应讲义 | 分值 |
| :--- | :--- | :--- | :---: |
| Q1(a), (b), (c) | 威胁向量、恶意软件与主动攻击分类 | [第 1 讲 信息安全基础](../content/chap1.md)、[第 9 讲 网络安全](../content/chap9.md) | 18 |
| Q1(d) | Playfair 加密手算 | [第 2 讲 古典密码学方法](../content/chap2.md) | 7 |
| Q2(a), (b), (c) | AES 轮变换与雪崩效应 | [第 4 讲 高级加密标准 (AES)](../content/chap4.md) | 15 |
| Q2(d) | 公钥解密工作原理与流程图 | [第 6 讲 公钥密码学](../content/chap6.md) | 10 |
| Q3(a) | 区块链节点角色与故障模型 | [第 11 讲 区块链系统概览](../content/chap11.md)、[第 13 讲 区块链共识算法 (I)](../content/chap13.md) | 11 |
| Q3(b) | 共识吞吐量计算与 CFT 容错推导 | [第 13 讲 区块链共识算法 (I)](../content/chap13.md)、[第 14 讲 区块链共识算法 (II)](../content/chap14.md) | 14 |
| Q4(a) | Paxos、PBFT 与主流共识机制对比 | [第 14 讲 区块链共识算法 (II)](../content/chap14.md) | 17 |
| Q4(b) | 区块链赋能认知无线电网络 (CRN) | [第 15 讲 区块链赋能 CRN](../content/chap15.md) | 8 |
