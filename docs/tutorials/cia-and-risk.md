---
title: CIA 三元组与威胁风险建模
description: CIA Triad, Threat Vector Design & Risk-Based Decisions
sidebar:
  order: 1
card-bg: ../assets/covers/tut-cia.svg
---

## 1. CIA Triad Case Analysis（课堂练习）

> **Instructions**: For each scenario, consider all three properties of the CIA triad. If a property is NOT compromised, say so and explain why. Be specific: point to the event in the scenario that supports each judgement.

### Scenario A — University examination portal

A final-year student watches a teaching assistant type their password in a computer lab and later uses it to log in to the university's assessment portal. Over two evenings the student downloads the unreleased exam papers for three modules and shares them in a private chat group. The student also changes their own coursework marks for two modules from `48` to `72`. The portal continues to run normally throughout, and staff and students can log in as usual. The breach is only noticed when a module coordinator sees that a moderated mark no longer matches the paper record.

1. Determine whether this is an attack on **confidentiality**, **integrity** and/or **availability** (more than one may apply). Justify your answers across all three properties.

<details>
<summary>参考解答</summary>

- **Confidentiality (受损)**：学生通过偷窥密码（shoulder surfing）冒用助教账号登录系统，下载了三门课程尚未公开的试卷并转发至私密群组，导致机密考试资料被未授权读取与外泄。
- **Integrity (受损)**：学生将自己的两门课程作业成绩由 `48` 篡改为 `72`，破坏了成绩记录的准确性与可信度。
- **Availability (未受损)**：整个过程中评估系统运行正常，师生均能照常登录和使用，服务未中断。

</details>

2. Propose an appropriate security measure and briefly explain how it protects the compromised properties.

<details>
<summary>参考解答</summary>

- **部署多因素认证 (Multi-Factor Authentication, MFA)**：即使密码被旁观窃取，攻击者缺少第二因子（如动态令牌/手机验证）仍无法登录，从而同时阻断未授权读取（保护机密性）和未授权修改（保护完整性）。
- **补充措施**：对成绩修改等敏感操作启用**不可篡改审计日志 (Immutable Audit Log)** 与**双人复核/审批流 (Dual-Control Approval)**，以及严格执行**最小权限原则 (Principle of Least Privilege)**（助教账号不应同时拥有未发布试卷下载权与最终成绩修改权）。

</details>

### Scenario B — Online retailer during a flash sale

An online clothing retailer launches a 48-hour flash sale. Within an hour, a botnet of around 200,000 compromised IoT devices floods its web servers with HTTP requests. The site becomes unreachable for most customers for 30 hours, and the company estimates £1.2 million in lost sales. A forensic review afterwards finds no evidence that the attackers got into any internal system. The customer database, payment records and product catalogue are untouched, and all orders placed before the attack are intact and correct. The attackers post a message on social media claiming responsibility "for fun".

1. Determine whether this is an attack on **confidentiality**, **integrity** and/or **availability**. Justify across all three properties.

<details>
<summary>参考解答</summary>

- **Confidentiality (未受损)**：取证确认攻击者未进入内部系统，客户数据库、支付记录与商品目录均未被访问或窃取。
- **Integrity (未受损)**：所有既有订单、商品和数据库记录均完好无损，未发生篡改。
- **Availability (受损)**：约 20 万台 IoT 僵尸设备发起的 HTTP 洪水攻击（DDoS）导致网站 30 小时不可访问，合法客户无法正常购物，直接破坏了服务的可用性。

</details>

2. Propose an appropriate security measure and explain how it protects the compromised property/properties.

<details>
<summary>参考解答</summary>

- **上游 DDoS 流量清洗与 CDN / WAF 防护 (DDoS Scrubbing, CDN & Rate Limiting)**：在流量到达源站前通过任意播（Anycast）清洗中心和速率限制过滤异常 HTTP 洪泛请求，结合弹性扩容（Auto-scaling），保障正常用户在高并发攻击下仍可访问网站（保护可用性）。

</details>

### Scenario C — Municipal water treatment plant

A small town's water treatment plant lets engineers log in remotely to its control system (SCADA) for out-of-hours maintenance. The remote-access software still uses the vendor's default password. An attacker finds the system with an internet scanner and logs in. They raise the sodium hydroxide (lye) dosing setpoint to a dangerous level and change the operator dashboard so that it continues to display normal readings. They then change the operator account passwords, locking plant staff out of the control screens. An operator notices the unusual chemical smell during a site walk-round and switches the plant to manual control before any treated water leaves the facility. The plant's configuration files and network diagrams were viewable to the attacker during the session.

1. Determine whether this is an attack on **confidentiality**, **integrity** and/or **availability**. Justify across all three properties.

<details>
<summary>参考解答</summary>

三项属性**全部受损**：

- **Confidentiality (受损)**：攻击者进入远程会话后能够直接查看水厂的配置文件和网络拓扑图，敏感基础设施架构信息发生泄露。
- **Integrity (受损)**：攻击者将氢氧化钠（碱液）投加设定值篡改为危险水平，同时伪造操作员仪表盘使其继续显示正常读数，破坏了控制参数与监控数据的真实性。
- **Availability (受损)**：攻击者修改了操作员账号密码，将合法值班人员锁在控制界面之外，剥夺了其对关键控制系统的访问与操作权。

</details>

2. Propose an appropriate security measure and explain how it protects the compromised property/properties.

<details>
<summary>参考解答</summary>

- **网络隔离 + 强身份认证**：立即禁止 SCADA 远程控制端口直接暴露在公网，将其置于隔离的 OT 网络段内，要求经由 **VPN + 强唯一密码 + 硬件 MFA** 接入，并强制修改所有厂商默认凭据。这样可从入口阻断未授权登录，一并保护配置文件机密性、控制参数完整性与操作员控制权可用性。
- **补充措施**：在 PLC/执行器层设置物理/固件级安全上限互锁（Safety Interlock），防止远程软件指令将投药量设为危险值。

</details>


## 2. Tutorial 1：经典 CIA 七情景速判（`Information Security 01.pptx`）

> Classify each of the following as an attack on **confidentiality**, **integrity**, and/or **availability** (more than one may apply). Justify your answers.

1. John copies Mary's homework.
2. Paul crashes Linda's system.
3. Liza spoofs Julie's IP address to gain access to her computer.
4. Jena obtains Peter's credit card number and has the credit card company cancel the card and replace it with another card bearing a different account number.
5. Rosy registers the domain name `AddisonWesley.com` and refuses to let the publishing house buy or use that domain name.
6. Gina forges Roger's signature on a deed.
7. Carol changes the amount of Angelo's check from `$100` to `$1,000`.

<details>
<summary>参考解答</summary>

| 编号 | 受影响的 CIA 属性 | 核心理由 |
| :---: | :--- | :--- |
| **1** | **Confidentiality + Integrity** | 未经授权窃取他人作业内容侵犯机密性；将他人成果冒充自己提交破坏学术评估系统的真实性（完整性）。原作业本身仍可被 Mary 访问，故可用性不受影响。 |
| **2** | **Availability** | 故意使系统崩溃导致 Linda 无法使用系统和服务（典型 DoS）。未涉及数据窃取或篡改，故 C/I 未直接受损。 |
| **3** | **Confidentiality + Integrity + Availability** | 伪造 IP 获得计算机未授权访问权限后，攻击者可读取敏感文件（C）、篡改文件或植入恶意软件（I），并可能破坏系统运行导致拒绝服务（A）。 |
| **4** | **Confidentiality + Integrity**（间接影响 A） | 获取信用卡号破坏敏感信息机密性；欺骗发卡行注销并篡改账户记录破坏系统完整性。若该卡是 Peter 的主要支付工具，也会间接影响其资金可用性。 |
| **5** | **Availability** | 恶意抢注域名并拒绝转让，剥夺出版社使用自身品牌域名提供在线服务的资源可用性（未窃取或篡改数据）。 |
| **6** | **Integrity** | 在契约上伪造签名篡改了法律文件的真实性与可信度（本质也破坏真实性/不可否认性）。 |
| **7** | **Integrity** | 篡改支票金额直接破坏金融交易数据的准确性与真实性；未涉及机密信息泄露或服务中断。 |

</details>


## 3. Threat Vector Design & Risk Prioritisation（`Tuotirial_ThreatVectorL2.pdf`）

### 风险评分规则（3×3 定性转定量矩阵）

1. **量化映射**：
   - `Likelihood`（发生可能性）：`Low = 1`，`Medium = 2`，`High = 3`
   - `Impact`（影响严重度）：`Low = 1`，`Medium = 2`，`High = 3`
2. **风险分值公式**：
   $$\text{Risk Score} = \text{Likelihood} \times \text{Impact}$$
3. **优先级阈值**：
   - `1–2`：`Low Risk`
   - `3–5`：`Medium Risk`
   - `6–9`：`High Risk`

### Scenario 1 — NexGen Manufacturing Ltd.

**Background**: NexGen Manufacturing Ltd. is a mid-sized engineering company designing smart energy management systems (embedded sensors/controllers + cloud analytics). Environment includes HQ (R&D, finance, support), third-party cloud infrastructure, global resellers/partners processing some payments, external contractors (software/integration), and internal employees.

**Security Incidents**:
1. **Insider threat**: A disgruntled engineer copied confidential design files (IP) before leaving the company.
2. **Third-party risk**: A contractor accidentally leaked proprietary algorithms by misconfiguring a shared repository.
3. **Service provider failure**: The cloud service provider hosting NexGen's financial systems accidentally deleted transaction logs and some credit card records during a bad system update.
4. **Reseller breach**: A regional reseller's payment portal was compromised, exposing customer credit card information.
5. **Cyberattack**: Hacktivists launched a DDoS attack against NexGen's customer portal, making it unavailable for several hours.
6. **Software bug**: A recently deployed firmware update introduced a critical error in the smart energy management application, disrupting customer operations.

**Task**: Identify threat sources, threat events, and target/assets; construct the threat vector table with Likelihood, Impact, Risk Score, and Risk Priority, and justify each rating.

<details>
<summary>参考解答</summary>

| Source | Threat | Target / Asset | Likelihood | Impact | Risk Priority (Score) |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Employee (insider)** | Theft of confidential design files (IP theft) | Intellectual property (designs, R&D) | Medium (`2`) | High (`3`) | **High (`6`)** |
| **Contractor** | Accidental leak of proprietary algorithms | Trade secrets, proprietary software models | Medium (`2`) | High (`3`) | **High (`6`)** |
| **Cloud service provider** | Deletion of financial logs & credit card info | Financial data, credit card records | Low (`1`) | High (`3`) | **Medium (`3`)** |
| **Reseller** | Breach of reseller's payment portal | Customer financial / payment information | High (`3`) | High (`3`) | **High (`9`)** |
| **External attacker** | Distributed Denial of Service (DDoS) attack | Service availability (customer portal) | High (`3`) | Medium (`2`) | **High (`6`)** |
| **Software / system** | Firmware update introduced critical error | Application reliability, customer ops | Medium (`2`) | High (`3`) | **High (`6`)** |

**定级依据要点**：
- **Reseller breach (最高风险 `9`)**：支付系统是高频攻击目标（可能性高），泄露信用卡信息同时触发监管罚款与信任崩塌（影响高）。
- **Cloud deletion (中风险 `3`)**：大型云厂商通常具备冗余与变更保护，误删概率相对较低（`1`），但一旦发生财务记录丢失影响极高（`3`）。
- **DDoS (高风险 `6`)**：公网门户遭 DDoS 攻击概率高（`3`），即便仅造成数小时中断（影响中 `2`），仍带来营收与声誉损失。
- **Insider / Contractor / Software bug (均为高风险 `6`)**：具备特权访问或变更权限导致中等可能性（`2`），而核心 IP 外泄或客户生产中断后果严重（`3`）。

</details>

### Scenario 2 — Omics Healthcare Solutions

**Background**: Omics provides electronic health record (EHR) platforms to hospitals, storing patient medical data, billing info, and integrating third-party diagnostic tools. Stakeholders: employees (engineers, researchers, support), contractors (ML diagnosis models), cloud provider (EHR & billing), resellers (regional clinics), external attackers (ransom/data sale).

**Security Events**:
1. **Employee misconduct**: A data scientist downloaded proprietary ML models (IP) to take to a competitor.
2. **Contractor mistake**: An external developer left a sensitive API key exposed on GitHub, leaking hospital trade secrets.
3. **Cloud error**: Cloud provider accidentally deleted patient billing records and encrypted credit card info during migration.
4. **Reseller breach**: Regional distributor's portal hacked, exposing hospital payment data.
5. **DDoS attack**: Hackers launched a DoS attack against Omics' telehealth portal.
6. **Software bug**: A faulty code patch in the diagnostic tool led to incorrect medical recommendations.

**Task**: Construct the threat vector and risk prioritisation table.

<details>
<summary>参考解答</summary>

| Source | Threat | Target / Asset | Likelihood | Impact | Risk Priority (Score) |
| :--- | :--- | :--- | :---: | :---: | :---: |
| **Employee (insider)** | Theft of ML models (IP) | Intellectual property (algorithms) | Medium (`2`) | High (`3`) | **High (`6`)** |
| **Contractor** | Misconfigured API exposure on GitHub | Trade secrets, hospital data/models | Medium (`2`) | High (`3`) | **High (`6`)** |
| **Cloud provider** | Deletion of billing & credit card records | Financial records, credit card data | Low (`1`) | High (`3`) | **Medium (`3`)** |
| **Reseller** | Breach of payment portal | Customer financial / payment data | High (`3`) | High (`3`) | **High (`9`)** |
| **External attacker** | DDoS on telehealth portal | Service availability (telehealth service) | High (`3`) | Medium (`2`) | **High (`6`)** |
| **Software / system** | Bug in diagnostic code | Application reliability, **patient safety** | Medium (`2`) | High (`3`) | **High (`6`)** |

:::tip[医疗场景补充视角]
相比普通工业系统，医疗系统中的“诊断工具 Bug”不仅影响可用性，更直接危及**患者生命安全 (Patient Safety)**；而远程医疗门户在急诊场景下的 DDoS 也可论证为更高影响。考试中只要定级与理由自洽，均可得分。
:::

</details>


## 4. Activity A09：Spend the Budget（风险预算决策）

**Scenario**: A mid-sized company has been breached twice in two years:
1. Once by **ransomware** that spread from one laptop across a **flat network**;
2. Once by a **payment redirected** after a **convincing email** (BEC / phishing).

The board has released a budget and asked for a plan. You may choose **THREE** of the six options below:
- **A**: A next-generation firewall (NGFW) at the perimeter, replacing the existing one
- **B**: Network segmentation, separating finance, research and general office
- **C**: Phishing-resistant multi-factor authentication (MFA) for all staff
- **D**: An anomaly-based intrusion detection system (IDS) with a monitoring contract
- **E**: Offline, immutable backups with a quarterly restore test
- **F**: A process rule: any change to supplier bank details is verified by phone by a second person

**Task**:
1. Rank your three choices (`1` = most important) and justify each one (which incident it addresses, whether it reduces likelihood or impact, and cost).
2. **Reflection**: Which option did you NOT choose that a non-specialist manager would probably choose first? Why is it weaker here?

<details>
<summary>参考解答</summary>

**推荐组合 (兼顾两类历史事件 + 降低可能性与限制影响 + 性价比最高)**：

1. **Rank 1 — `E` (离线不可变备份 + 每季度恢复演练)**
   - **针对事件**：勒索软件（事件 1）。
   - **作用机制**：降低**影响 (Impact)**——即便防线再次被突破，经过演练的离线不可变备份是防止业务停摆、拒绝支付赎金的最后底线，且成本中等可控。
2. **Rank 2 — `B` (网络分段，隔离财务、研发与普通办公网)**
   - **针对事件**：勒索软件横向移动（事件 1）。
   - **作用机制**：降低**影响 / 爆炸半径 (Blast Radius)**——历史事故的根因是扁平网络导致单台笔记本沦陷波及全网，分段可将感染局限在单一区域。
3. **Rank 3 — `F` (流程规则：供应商收款账户变更需第二人电话核实)**
   - **针对事件**：钓鱼/商业邮件欺诈导致汇款重定向（事件 2）。
   - **作用机制**：以**近乎零资金成本 (仅需管理决策)**直接阻断邮件单通道欺诈的**发生可能性 (Likelihood)**——即使攻击者伪造了极其逼真的邮件甚至攻破了发件箱，带外电话二次核验仍能拦截错误打款。

_(注：若公司更担心凭据被盗引发的账号接管，也可用 `C`（抗钓鱼 MFA）替代 `B` 或与 `E`/`F` 搭配；关键在于三项必须覆盖两类历史事故且同时考虑 likelihood 与 impact。)_

**Reflection (非专业管理者最容易错选的选项)**：
- **`A` (更换边界下一代防火墙 NGFW)**（或 `D` 异常检测 IDS）。
- **为何在本场景下最弱**：公司已有一台边界防火墙，而两次事故**都不是边界防火墙缺失导致的**——勒索软件通过邮件/终端进入内网并在扁平网络内横向扩散（边界设备管不到内网东西向流量），汇款诈骗则是社会工程学骗局（合法邮件流量不会触发防火墙拦截）。花大钱换高端边界设备属于典型的“买工具求心安”，未能对症下药。

</details>
