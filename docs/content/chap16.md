---
title: 无线区块链前沿应用：智能网联汽车 (CAV) 与 D2D 缓存
description: Lec.19–20 — Blockchain Applications for CAV & D2D Caching
sidebar:
  order: 16
card-bg: ../assets/covers/chap16.svg
---

## 案例一：智能网联汽车安全驾驶评估 (BEST)

**智能网联汽车 (Connected and Autonomous Vehicle, CAV)** 结合物联网形成了 **车联网 (Internet of Vehicles, IoV)**，进而支撑智慧城市的 **智能交通系统 (Intelligent Transportation System, ITS)**。车联网的核心通信方式是 **车联万物 (V2X)**，细分包括车对车（`V2V`）、车对基础设施（`V2I`）与基础设施之间（`I2I`）。

整套系统的物理底座由三类设施构成：配备车端 AI（负责目标检测、轨迹规划与路况监测）的 `CAV`、通过 **专用短程通信 (DSRC)** 为车辆提供可靠接入的 **路侧单元 (Road Side Unit, RSU)**，以及用来分担车载算力压力的 **移动边缘计算 (MEC)** 和云服务器。

![智能网联汽车 (CAV) 通信与 BEST 系统总览](./chap16.assets/cav-overview.png)

### 现有 CAV 网络面临的五大痛点

1. **驾驶安全风险 (Driving Safety)**：迈向 L5 级全自动驾驶时，任何意外软件 Bug 或安全漏洞都可能酿成致命交通事故；
2. **数据真实性与安全隐患 (Data Security)**：现有车辆身份认证与数据管理由第三方中心掌控，不仅存在篡改与隐私泄露隐忧，还面临摄像头致盲、GPS 欺骗等物理与网络层攻击；
3. **单车算力与感知受限 (Limitations in Vehicular Capability)**：单台 CAV 产生的数据量暴增但本地算力有限，仅靠车端检测容易因精度不足做出错误决策；
4. **外部网络攻击与恶意参与者 (Threats on Data Security and Privacy)**：网联车比传统人工驾驶汽车更容易遭遇病毒入侵、虚假数据泛洪和劫持控制，恶意节点可伪装成合法车辆或服务器混入网络，传统单一密码手段难以招架；
5. **中心化管理瓶颈 (Centralization of Network Management)**：中心服务器既是 DDoS 攻击的单点靶心（一旦瘫痪整座城市交通调度停摆），也会随着车辆规模扩张在数据存储与处理上不堪重负。

### BEST 框架：LSTM + BFT-DPoS 区块链

为同时解决“安全可信”与“低时延实时评估”，论文提出了 **BEST (Blockchain-enabled Intelligent Safe-driving Assessment)** 框架，把时序深度学习和拜占庭容错委托权益共识拧成三阶段闭环：

![BEST 框架三阶段工作流程](./chap16.assets/cav-best-framework.png)

1. _阶段一：信息共享与上链验证（BFT-DPoS）_
   - 每台 RSU 作为信息采集节点，定期收集通信范围内所有已注册 CAV 上传的加密驾驶状态数据（附带签名与公钥）；
   - 底层运行 **BFT-DPoS (Byzantine Fault Tolerance-based Delegated Proof-of-Stake)** 共识：由高信誉 RSU 竞选组成共识委员会，轮流作为出块者打包新区块，其余委员会成员按 _超过三分之二票数_（BFT 门槛）校验签名与内容，确认无篡改后写入区块链。
2. _阶段二：可信数据集构建与云端预训练_
   - RSU 将经过区块链认证的无篡改历史驾驶数据上传至云服务器，离线训练 **长短期记忆网络 (LSTM)** 时序预测模型，从连续行车轨迹中提取风险特征。
3. _阶段三：边缘 AI 实时风险评估与分级响应_
   - 边缘侧 RSU 直接加载预训练好的 LSTM 模型，实时输出每辆车的 **车辆风险指数 (Vehicle Risk Index, VRI)**（综合位置偏差与速度风险），按风险等级触发分级告警（从温和提示到强制减速避险）。

### 性能表现与三个开放问题

- **零额外通信/推理延迟开销**：相比传统 CAV 架构，BEST 在车-路交互阶段不增加额外通信负担；由于 LSTM 采用离线预训练机制，线上推理也不引入额外计算时延；而 BFT-DPoS 的出块间隔仅约 `0.5 秒`，满足车联网实时性要求。
- **强抗投毒能力**：仿真显示，在全网 `300` 台 CAV 中即便混入高达 `100` 台持续发布虚假内容的恶意车辆，BEST 依然能维持约 `93%` 的安全评估准确率且收敛迅速。

作者同时指出了 BEST 落地前仍有待攻克的三个 **开放问题 (Open Issues)**：

- _车辆共享意愿不足（Inactive Information Sharing）_：缺乏足够回报时车主不愿主动上传行车数据，需引入 **基于奖励的激励机制 (Rewards-based Incentive Mechanism)**；
- _路况高度动态导致 RSU 负载不均（Highly Dynamic Road Conditions）_：不同路段和时段的拥堵差异会让个别 RSU 数据过载而其他 RSU 闲置，需设计 **实时任务调度机制 (Real-time Task Scheduling)**；
- _有限无线资源分配（Resource Allocation）_：数据采集、传输与共识共享都在抢占有限频谱，可引入 **强化学习 (Reinforcement Learning)** 实现动态智能资源分配。

## 案例二：区块链赋能联邦学习的 D2D 协同缓存 (BDRFL)

在蜂窝网络中，相邻移动终端（`UE`）之间通过 **设备到设备 (Device-to-Device, D2D)** 链路直接共享预先下载的热门内容缓存，能大幅缓解基站（`BS`）回传压力并降低用户获取延迟。网络中存在三种内容获取路径：_本地自缓存（Self-caching）_、_邻近终端 D2D 缓存（D2D-caching）_ 与 _兜底的基站缓存（BS-caching）_。

![D2D 协同缓存系统模型](./chap16.assets/d2d-system-model.png)

为了让海量 UE 在 _不泄露各自本地浏览隐私_ 的前提下协同预测“该缓存哪些最热门内容”，方案引入了 **联邦学习 (Federated Learning, FL)**——设备只在本地用私有数据训练模型，只上传模型参数而不上传原始数据；缓存决策本身被建模为 **多智能体马尔可夫决策过程 (Multi-agent MDP)**，以局部内容流行度估计与缓存命中率为状态、以最大化 _总时延缩减（Total Latency Reduction）_ 为奖励，用 **Double DQN (深度强化学习)** 求解最优缓存动作。

但传统中心化联邦学习有两个软肋：一是 _单点聚合服务器宕机或作恶_，二是 _恶意终端发动拜占庭投毒攻击（上传虚假梯度）或发生遗漏故障（Omission Fault，偷懒不传参数）_。为此，**BDRFL / DBFL (Blockchain-enabled Decentralized Federated Learning for D2D Caching)** 设计了一套 **双层异构区块链架构**：

![BDRFL 双层区块链与联邦学习协同架构](./chap16.assets/d2d-bdrfl-arch.png)

### 三步运转流程与双层异构共识

整套系统按三步循环推进：`1.` 任务发布与终端本地训练 $\to$ `2.` 簇内子链完成区域模型聚合 $\to$ `3.` 区域主链完成全局模型聚合：

- **下层：簇内子链 (Sublayer Blockchain) — 采用 Raft 共识**
  - 每个基站覆盖范围内的 UE 划分为多个设备簇，簇内设备本地跑 Double DQN 更新本地模型后，将参数提交至簇内子链；
  - 簇内规模小、以节点离线/丢包等崩溃故障为主，因此选用轻量高效的 **Raft** 共识快速选举局部领导者，完成 _区域模型聚合（Area Model Update）_。
- **上层：区域主链 (Mainlayer Blockchain) — 采用 PBFT 共识**
  - 各个基站（宏基站/区域节点）组成跨区域主链，汇总各簇区域模型并执行 _全局模型更新（Global Model Update）_；
  - 主链跨区域协作、面临恶意篡改与参数投毒威胁，因此上层采用 **PBFT** 共识，既确保全局模型参数不可篡改，又能检测并替换掉发生 **拜占庭故障 (Byzantine Fault)** 或 **遗漏故障 (Omission Fault)** 的异常节点。

仿真对比了 `Zipf Random`、`DRL-based`、`FL-based` 与 `BDRFL` 四种缓存策略（学习率 `0.001` 下收敛快且平稳）：在存在拜占庭故障与遗漏故障的场景下，BDRFL 的时延缩减表现均明显优于传统 DRL 与 FL 方案，原因正是双层链能及时识别并剔除故障/恶意节点。

:::tip
回看整门课后半程的系统架构脉络：_没有任何一种共识算法通吃所有场景_。BEST 在高动态车联网里用 `BFT-DPoS` 换取 `0.5 s` 级出块与 1/3 抗投毒能力；BDRFL 在局部小簇里用 **Raft** 换低时延、在跨区主链里用 **PBFT** 死守拜占庭防线——这正是把“安全威胁模型、网络拓扑规模与实时性约束”精准对齐的工程思维。
:::

<details>
<summary>综合思考题：为什么 BDRFL 要拆成“下层 Raft + 上层 PBFT”，而不是全网统一用 PBFT 或全网统一用 Raft？</summary>

对比以下两种“偷懒”设计方案，分析它们在 D2D 协同缓存场景下分别会出什么问题：

- 方案 A：取消双层链，把所有 UE 和基站放进同一条大链，全部跑 PBFT。
- 方案 B：保留双层链，但为了追求极致速度，下层和上层全部改跑 Raft。

<details>
<summary>参考解答</summary>

- _方案 A（全网 PBFT）的问题_：PBFT 通信复杂度为 $O(n^2)$，如果把成百上千台无线移动终端（UE）全部拉进同一条 PBFT 共识网，全网广播的投票消息会瞬间打满稀缺的无线空口带宽，终端电量和时延双双崩盘。
- _方案 B（全网 Raft）的问题_：Raft 只防崩溃故障，_不防拜占庭故障_。一旦某个区域节点或恶意终端故意上传毒化的梯度参数，Raft 无法识别和拒收恶意篡改，最终整张网络的全局缓存模型都会被污染。
- _双层异构设计的精妙之处_：把海量终端先按地理簇切小，在局部用轻量 Raft 控制无线开销，再把少量算力/带宽充裕的基站组成上层小规模 PBFT 主链守住拜占庭防线，同时吃到了“低通信开销”和“抗恶意投毒”两头红利。

</details>

</details>
