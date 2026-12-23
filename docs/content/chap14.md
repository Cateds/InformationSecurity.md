---
title: 区块链共识算法 (II)：Paxos、Raft 与 PBFT
description: "Lec.16–17 — Blockchain Consensus (II): Paxos, Raft & PBFT"
sidebar:
  order: 14
card-bg: ../assets/covers/chap14.svg
---

## Paxos：非拜占庭容错的基石

**Paxos** 是分布式系统最基础的共识算法，允许节点在不可靠的通信网络中就单个值达成一致。它的核心哲学极其简练：_少数服从多数（Majority）_——只要超过半数的节点选定了某个值，这个值就成为全网共识。

### 适用模型与三种角色

Paxos 工作在 **故障停止模型 (Fail-Stop / Crash-Recovery Model)** 下：

- _网络允许不可靠_：消息可以延迟、丢失、乱序甚至重复，但 _不会被恶意篡改_；
- _节点只宕机不作恶_：进程可能随时停止或重启，但 _不出现拜占庭故障_（节点不会撒谎）。

为了容忍 $f$ 个崩溃的接受者，系统至少需要 $2f + 1$ 个接受者。为什么是 $2f + 1$？因为即使 $f$ 个节点宕机，剩下的 $f + 1$ 个节点依然构成严格多数派；而且 _任意两个多数派集合至少有一个公共节点_，正是这个交集保证了后来的提案一定能“看见”此前已经达成一致的值。

协议定义了三个逻辑角色（单个物理进程可身兼多职）：

- **提议者 (Proposer)**：接收客户端请求并提出待表决的值，通常由选举出的主节点担任。
- **接受者 (Acceptor)**：按规则评估提案，决定承诺、接受或忽略。
- **学习者 (Learner)**：不参与投票，只负责从接受者那里获知最终达成一致的决议结果。

### 两阶段协议详解

Paxos 由 **准备阶段 (Prepare Phase)** 与 **接受阶段 (Accept Phase)** 组成（示意图中常把“通知学习者”单独画成第三段 Learn 便于理解，但逻辑上属于 Phase 2 的一部分）：

```mermaid
sequenceDiagram
    participant C as Client
    participant P as Proposer
    participant A as Acceptors (2f+1 Majority)
    participant L as Learners

    C->>P: Client request
    Note over P,A: Phase 1: Prepare
    P->>A: prepare(n)
    A-->>P: promise(n, [历史最高已接受提案])
    Note over P: 等待多数派 (2f+1) Promise
    Note over P,L: Phase 2: Accept & Learn
    P->>A: accept(n, v)
    A-->>P: accepted(n, v)
    Note over P: 等待多数派 (2f+1) Accepted
    A->>L: learn(n, v) (通知决议)
```

1. **Phase 1：准备阶段 (Prepare / Promise)**
   - Proposer 收到客户端请求后，挑选一个 _全局唯一且单调递增_ 的提案编号 $n$（例如纳秒时间戳拼接节点 ID），向多数（或全部）Acceptor 发送 `prepare(n)`。注意此时 _还不携带具体值 $v$_；若超时未收齐多数回复，Proposer 会换一个更大的 $n$ 重试。
   - Acceptor 收到 `prepare(n)` 后分三种情况处理：
     - 若此前未做过任何承诺：记录 $n$，回复 `promise(n)`，承诺 _今后忽略一切编号小于 $n$ 的请求_；
     - 若此前承诺过更小的编号，但 _尚未接受过任何值_：更新记录为更大的 $n$，回复 `promise(n)`；
     - 若此前已接受过某个更小编号的完整提案 $(n', v')$：更新承诺编号为 $n$，但在回复 `promise` 时 _必须把该历史完整提案 $(n', v')$ 一并带回_。
2. **Phase 2：接受阶段 (Accept / Accepted & Learning)**
   - Proposer 等待收齐多数 Acceptor 的 `promise` 后，决定本次要提议的值 $v$：
     - 若收到的 `promise` 中带有 _至少一个历史完整提案_，Proposer _必须采用其中提案编号最大者的值_ 作为 $v$；
     - 若没有任何历史提案，Proposer 才可自由指定客户端请求的值 $v$。
   - Proposer 向 Acceptor 发送完整提案 `accept(n, v)`。
   - Acceptor 收到 `accept(n, v)` 后，只要自己没承诺过比 $n$ 更大的编号（即仍匹配之前的 `prepare(n)` 承诺），就接受该提案，回复 `accepted(n, v)` 并 _同步发给所有 Learner_；否则直接忽略。
   - 一旦 _多数派 Acceptor_ 接受了 $(n, v)$，共识正式达成，$v$ 成为不可更改的最终决议。

:::note
“若已有历史提案则必须沿用编号最大者的值”是 Paxos 守住安全性的命门：假如前任 Proposer 已经把值 $v_1$ 写进了多数派，后任 Proposer 在 Phase 1 拿到的多数派回复里 _至少会撞见一个_ 曾接受过 $v_1$ 的 Acceptor，于是后任不会覆盖 $v_1$，而是接着帮 $v_1$ 完成确认。
:::

## Raft：更易工程落地的状态机复制

Paxos 理论优美却出了名地难懂难写，**Raft (Replicated And Fault Tolerant)** 的目标就是在 _保持同等崩溃容错能力_ 的前提下，把协议拆解得足够直观、易于工程实现。它的核心思想是通过持久化日志实现 **状态机复制 (State Machine Replication)**，并原生支持两项实用生产特性：

- **集群配置变更 (Cluster Reconfiguration)**：允许在不中断服务的前提下动态增删集群节点；
- **日志压缩 (Log Compaction)**：定期对旧日志做快照截断，避免磁盘无限膨胀与节点宕机后重放恢复过慢。

与 Paxos 一样，Raft 工作在 _无拜占庭故障、网络不可靠、异步通信与处理_ 的环境中。集群中的每个节点任意时刻必然处于三种互斥状态之一：

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Follower: 节点启动
    Follower --> Candidate: 心跳超时，发起新一轮选举
    Candidate --> Candidate: 选举超时，递增任期并自投票重选
    Candidate --> Leader: 获多数派选票
    Candidate --> Follower: 发现当前 Leader 或更高任期
    Leader --> Follower: 发现更高任期的 Leader，主动退位
```

- **领导者 (Leader)**：唯一接收客户端写请求、管理日志复制并周期性向跟随者发心跳的节点。
- **跟随者 (Follower)**：完全被动，只响应来自 Leader 或 Candidate 的 RPC，从不主动发起通信。
- **候选者 (Candidate)**：等待心跳超时后站出来拉票竞选新 Leader 的过渡状态。

### 阶段一：领导者选举 (Leader Election)

```mermaid
flowchart TD
    S1["切换为 Candidate 状态"]
    S2["递增当前任期号 (Term + 1)<br/>并给自己投一票"]
    S3["向其他节点广播 RequestVote RPC 拉票"]
    D{"是否获得多数派选票？"}
    L["晋升为 Leader<br/>周期性广播心跳"]
    F["退回 Follower 状态"]

    S1 --> S2 --> S3 --> D
    D -->|"Yes"| L
    D -->|"Timeout (平票/超时)"| S2
    D -->|"收到合法 Leader 心跳"| F
```

1. 所有节点启动时均为 Follower；只要持续收到来自 Leader 或 Candidate 的合法 RPC（如心跳 `AppendEntries`），就保持 Follower 状态。
2. 若某台 Follower 在一段时间内没收到 Leader 心跳，触发 _选举超时（Election Timeout）_，判定 Leader 失联：它立刻把本地 **任期号 (Term)** 加 `1`、切为 Candidate、先给自己投一票，并向全网并行发送 `RequestVote` RPC 拉票。
3. 赢得 _超过半数_ 选票的 Candidate 晋升为新 Leader，立刻广播心跳宣示主权，其余节点退回 Follower；若多个 Candidate 同时参选导致平票（Split Vote），则等待各自的随机化选举超时后递增任期号重选。

### 阶段二：日志复制 (Log Replication)

![Raft 日志复制与提交流程](./chap14.assets/raft-log-replication.png)

1. 客户端把写指令发给 Leader；
2. Leader 为该指令分配全局唯一的 `(term, index)` 并追加到自己的本地日志，同时立即通过 `AppendEntries` RPC 并行发给所有 Follower 要求复制；
3. 一旦 _多数派 Follower_ 落盘并回复确认，Leader 即认定该日志条目 **已提交 (Committed)**；
4. Leader 在本地状态机执行该指令并将结果返回客户端，同时在后续 `AppendEntries` RPC 中通知所有 Follower 该条目已提交，Follower 随之在各自状态机按序执行。

## PBFT：扛住恶意节点的实用拜占庭容错

Paxos 和 Raft 一旦遭遇恶意节点（例如同时向不同节点发自相矛盾的提案）就会立刻崩盘。Castro 与 Liskov 于 1999 年提出的 **实用拜占庭容错 (Practical Byzantine Fault Tolerance, PBFT)**，是首个能在异步网络中高效运行的状态机复制 BFT 协议，也是 Hyperledger 等联盟链的经典共识底座。

PBFT 的设计巧妙绕开了异步共识的 FLP 不可能性限制：_安全性（Safety，所有诚实节点按相同顺序执行相同请求）完全不依赖网络同步假设_；仅 _活性（Liveness，客户端最终能收到回复）_ 需要弱同步假设（消息传播延迟不会比超时周期无限增长得更快）。

整套协议由三个子协议协同构成：

- **正常操作 (Normal Operation)**：主节点诚实且网络正常时，按三阶段为请求定序并执行；
- **视图切换 (View Change)**：主节点宕机或作恶被备份节点超时发现时，触发换届选出新主节点；
- **检查点与垃圾回收 (Checkpointing)**：周期性对状态做带证明的快照，清理旧日志并推进序列号窗口。

网络中的每个参与节点称为 **副本 (Replica)**，按视图号 $v$ 轮流指定一台 **主节点 (Primary / Leader)**（公式 $p = v \bmod |R|$）负责对接客户端与发起定序，其余副本均为 **备份节点 (Backups)**。

### 为什么需要 $n \ge 3f + 1$？

假设全网共有 $n$ 个副本，最多允许 $f$ 个恶意拜占庭副本。

1. _活性下界_：最坏情况下 $f$ 个故障节点彻底静默不回消息，因此系统必须能在仅收到 $n - f$ 条消息时继续推进（法定人数 Quorum 设为 $n - f$）；
2. _安全下界_：但在这 $n - f$ 个回复的节点里，可能恰好混进了那 $f$ 个没有静默、正在故意发假消息的恶意节点（而没回复的 $f$ 个其实只是网络慢的诚实节点）。因此这 $n - f$ 条回复中，真正来自诚实节点的数量最少只有 $(n - f) - f = n - 2f$ 条；
3. 要让诚实节点的声音在法定人数里 _严格压倒_ 恶意节点，必须满足：

$$
n - 2f > f \implies n \ge 3f + 1
$$

因此 PBFT 在 $n = 3f + 1$ 时达到异步 BFT 容错的理论最优下界（容忍 $f < n/3$ 个恶意节点）：例如容忍 `1` 个恶意节点至少需要 `4` 台节点，法定投票门槛为 `2f + 1 = 3`。

### 正常操作三阶段

客户端 $c$ 向主节点发送带时间戳的 `<REQUEST, o, t, c>`（时间戳 $t$ 保证每条请求 _恰好执行一次_），随后主节点驱动三阶段原子广播：

![PBFT 正常模式三阶段消息流](./chap14.assets/pbft-phases.png)

1. **预准备阶段 (Pre-prepare)**
   - Primary 接收客户端请求 $m$，分配下一个全局执行序号 $n$，并向所有 Backup 广播 `<<PRE-PREPARE, v, n, d>, m>`（$v$ 为当前视图号，$d$ 为请求 $m$ 的哈希摘要）。
   - Backup 验收该消息必须同时满足四项条件：签名与摘要 $d$ 合法、处于视图 $v$、此前未在同视图 $v$ 同序号 $n$ 下接受过 _不同摘要_ 的预准备消息，以及序号 $n$ 落在允许的水位线区间 $[h, H]$ 内（防止恶意主节点乱填超大序号耗尽序号空间）。
2. **准备阶段 (Prepare)**
   - 验收通过的 Backup 向 _全网所有副本_ 广播 `<PREPARE, v, n, d, i>`。
   - 当某副本 $i$ 的日志里集齐了请求 $m$、对应 `PRE-PREPARE` 以及来自不同备份的 `2f` 条匹配 `PREPARE`（连同主节点共 `2f + 1` 个节点表态），即满足谓词 **`prepared(m, v, n, i)`**。
   - _核心作用_：`Pre-prepare + Prepare` 保证 _在同一个视图 $v$ 内_，任意两个诚实节点绝不会把同一序号 $n$ 分配给两条不同的请求（证明：若两处都达到 `prepared`，各自至少有 $2f + 1$ 个节点背书，在 $3f + 1$ 个总节点里必至少重合 $f + 1$ 个节点，其中至少 `1` 个是诚实节点，而诚实节点绝不会对同一 $(v, n)$ 签发两个不同摘要）。
3. **提交阶段 (Commit) 与回复**
   - 达到 `prepared` 的副本向 _全网所有副本_ 广播 `<COMMIT, v, n, d, i>`。
   - 当副本集齐 `2f + 1` 条匹配的 `COMMIT`（含自身），即满足 **`committed-local(m, v, n, i)`**，此时按序号顺序在状态机执行请求 $m$，并将 `<REPLY, v, t, c, i, r>` 直接发回客户端。
   - 客户端只需等齐 **`f + 1` 条** 来自不同副本且结果 $r$ 完全相同的有效回复即可采信——因为全网最多只有 $f$ 个坏节点，凑齐 $f + 1$ 条一致回复意味着其中至少有 `1` 条来自诚实节点。

### 检查点 (Checkpointing) 与视图切换 (View Change)

- **检查点与垃圾回收**：不能无限保留历史日志。每执行固定数量（如 `100` 条）请求，各副本广播 `<CHECKPOINT, n, d, i>`（$d$ 为当前状态摘要）；集齐 `2f + 1` 条相同摘要的检查点消息后，该检查点变为 **稳定检查点 (Stable Checkpoint)**，副本随即丢弃序号 $\le n$ 的全部旧日志，并将低水位线推进到 $h = n$（高水位线 $H = h + L$）。
- **视图切换与跨视图安全性**：当 Backup 的等待定时器超时（怀疑主节点宕机或故意不转发请求），便停止接收普通消息并广播 `<VIEW-CHANGE, v+1, n, C, P, i>`（携带最新稳定检查点证明 $C$ 以及序号高于 $n$ 的所有已 `prepared` 证明集 $P$）。新视图 $v+1$ 的主节点收齐 `2f` 条合法 `VIEW-CHANGE` 后，广播 `<NEW-VIEW, v+1, V, O>`，为 $[min\text{-}s,\, max\text{-}s]$ 间每个序号重新生成 `PRE-PREPARE`（若某序号无人 `prepared`，则填入特殊的 `null` 空操作请求补齐空洞）。
  - _为什么跨视图绝不会推翻已提交的请求？_ 任何诚实节点在旧视图 $v$ 里提交了序号 $n$ 的请求 $m$，说明至少有 $f + 1$ 个诚实节点（集合 $R_1$）已经 `prepared(m, v, n)`；而新视图的 `NEW-VIEW` 必须汇总 $2f + 1$ 个副本的 `VIEW-CHANGE`（集合 $R_2$）。在总共 $3f + 1$ 个节点中，$R_1$ 与 $R_2$ _至少交于 1 个诚实节点_——这个诚实节点一定会把 $m$ 的 `prepared` 证明带进新视图，迫使新主节点沿用相同序号继续重跑协议，绝无可能被替换成别的请求。

:::tip
Castro & Liskov 论文里让 PBFT 真正“实用（Practical）”的两项工程优化值得记住：

1. **正常阶段用 MAC 向量替代公钥签名**：数字签名验证比 MAC 慢三个数量级，因此 PBFT 仅在极少发生的 `VIEW-CHANGE` / `NEW-VIEW` 中用公钥签名，正常三阶段全部改用对称密钥生成的 **MAC 认证向量 (Authenticator)**；
2. **只读请求 1-RTT 捷径**：不修改状态的只读操作直接由客户端组播给所有副本，副本在当前状态直接执行回复，客户端收齐 `2f + 1` 条一致回复即完成，省掉整套三阶段通信。
:::

## 主流共识机制横向对比

| 共识协议 | 适用网络 | 故障模型与容错上限 | 最终性 | 通信/资源瓶颈 |
| :--- | :--- | :--- | :--- | :--- |
| **PoW** | 非许可公有链 | 拜占庭容错（`< 50%` 算力） | _概率性最终性_（有分叉） | 极高算力与电力能耗，确认慢 |
| **PoS** | 非许可公有链 | 拜占庭容错（`< 50%` 权益） | 更快（低分叉或带最终性小工具） | 富者愈富，依赖同步与激励设计 |
| **Paxos** | 私有/内部分布式集群 | 崩溃容错（$n \ge 2f + 1$） | _确定性最终性_ | 难以理解与工程实现，不防内鬼 |
| **Raft** | 私有/内部分布式集群 | 崩溃容错（$n \ge 2f + 1$） | _确定性最终性_ | 强依赖 Leader，不防拜占庭节点 |
| **PBFT** | 许可型联盟链 | 拜占庭容错（$n \ge 3f + 1$） | _确定性最终性_ | 全网广播 $O(n^2)$ 通信复杂度，节点规模受限（通常数十至上百） |

<details>
<summary>课堂练习 1：Paxos 双 Proposer 冲突时如何保住已选定的值？</summary>

假设集群有 3 个 Acceptor（$A_1, A_2, A_3$）。Proposer $P_1$ 已经用编号 $n = 1$ 顺利完成了 Phase 1 和 Phase 2，把值 `X` 写入了 $A_1$ 和 $A_2$（多数派已接受 `X`）。此时刚恢复的 Proposer $P_2$ 不知情，想提议新值 `Y`，于是发出了 `prepare(2)` 并收到了 $A_2$ 和 $A_3$ 的回复。请追踪 $P_2$ 在 Phase 2 会发什么消息，最终决议是 `X` 还是 `Y`？

<details>
<summary>参考解答</summary>

1. $A_2$ 此前已接受过 `(1, X)`，因此收到 `prepare(2)` 后会回复 `promise(2, accepted=(1, X))`；$A_3$ 此前未接受过值，回复 `promise(2, null)`。
2. $P_2$ 收齐多数派（$A_2, A_3$）回复后，检查发现其中带有历史已接受提案 `(1, X)`。根据 Paxos Phase 2 规则，$P_2$ _不能_ 发自己的 `Y`，必须沿用编号最大的历史提案值 `X`，于是发出 `accept(2, X)`。
3. $A_2$ 和 $A_3$ 均承诺过 `2` 且无更大承诺，于是都回复 `accepted(2, X)`。最终全网决议依然稳稳保持为 `X`，不会被新 Proposer 覆盖。

</details>

</details>

<details>
<summary>课堂练习 2：PBFT 节点规模、法定人数与恶意节点容忍计算</summary>

某跨机构联盟链采用 PBFT 共识：

1. 若系统要求最多能容忍 `3` 个恶意拜占庭节点同时作恶或宕机，最少需要部署多少台副本？
2. 在该最小规模下，副本进入 `Commit` 阶段前需收集多少条 `Prepare`（含自身/不含自身如何计）？客户端需要等齐多少条一致的 `Reply` 才能确认结果可信？
3. 为什么 PBFT 很少用于上千个节点的开放公有链？

<details>
<summary>参考解答</summary>

1. 根据 $n \ge 3f + 1$，当 $f = 3$ 时最少需要 $3 \times 3 + 1 = 10$ 台副本。
2. `Prepare` 阶段每个副本需集齐 `2f = 6` 条来自其他备份的匹配 `PREPARE`（连同主节点的 `PRE-PREPARE` 共 `2f + 1 = 7` 个节点背书）；`Commit` 阶段需集齐 `2f + 1 = 7` 条匹配 `COMMIT`；客户端只需等齐 `f + 1 = 4` 条来自不同副本且结果一致的有效 `REPLY`。
3. `Prepare` 和 `Commit` 两个阶段都是 _全网两两广播_，单轮消息复杂度为 $O(n^2)$。节点数涨到上千时，通信消息量达百万级，网络带宽瞬间被共识流量打满；同时 PBFT 要求预先知晓全网节点集合与公钥，不适合自由进出的非许可公有链。

</details>

</details>
