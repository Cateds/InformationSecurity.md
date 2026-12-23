---
title: 课外案例研究与专题选读
description: Case Studies & Supplementary Use Cases
sidebar:
  order: 5
card-bg: ../assets/covers/tut-cases.svg
---

## 1. 十篇 Case Study 决策权衡速览

### Case Study 1：ACME Healthcare 云数据库威胁排序

**Scenario**: ACME Healthcare stores sensitive patient health records (PHI) in a cloud database. Five vulnerabilities are identified:
1. Lack of encryption (plaintext data exfiltration risk)
2. No MFA (password attacks)
3. Unpatched OS/software
4. Employees sharing passwords
5. Outdated antivirus

**Task**: Identify the highest-priority threat and justify your ranking.

<details>
<summary>参考解答</summary>

- **最高优先级 (Critical)**：**Lack of encryption (缺乏静态与传输加密)**。
  - **核心理由**：医疗健康数据（PHI）受 HIPAA 等法规严格保护，一旦明文泄露即造成不可逆隐私损害与巨额合规罚款；加密作为“最后一道防线”，即便访问控制或其他层失守仍能保证窃取到的数据不可读。
- **次高优先级 (High)**：**Shared passwords / No MFA**（直接导致未授权访问且无法追责）。
- **中等优先级 (Medium)**：**Unpatched systems / Outdated AV**（仍需尽快修复，但可由加密与访问控制部分缓解）。

</details>


### Case Study 2：小型企业客户数据库 CIA 分级与投资排序

**Scenario**: A small company's customer database stores names, addresses, phone numbers, credit card info, and purchase history. Currently: no encryption, weekly offsite tape backup only. Choose `Low / Medium / High` for each CIA dimension and rank investment priority:
- **Confidentiality**: Low (no encryption) / Medium (credit cards only) / High (all sensitive customer data)
- **Integrity**: Low (none) / Medium (daily checks on key fields) / High (real-time monitoring & alerting)
- **Availability**: Low (weekly offsite tape) / Medium (daily onsite + weekly offsite) / High (real-time offsite replication)

<details>
<summary>参考解答</summary>

- **推荐选型**：**Confidentiality = High**，**Integrity = Medium**，**Availability = Medium**。
- **投资优先级**：`1. Confidentiality > 2. Integrity > 3. Availability`。
- **权衡理由**：信用卡与购买记录极度敏感，机密性必须设为 High；受限于小型企业预算，实时完整性监控与异地实时复制成本过高，采用每日关键字段校验 + 每日本地备份/每周异地备份即可在成本与安全之间取得合理平衡。

</details>


### Case Study 3：企业机密数据加密算法选型（DES vs AES vs RSA）

**Scenario**: LaGuardia Enterprises needs to encrypt a vast repository of proprietary R&D data to guarantee confidentiality. Compare **DES**, **AES**, and **RSA** and recommend the best choice.

<details>
<summary>参考解答</summary>

- **推荐选择**：**AES**（128/192/256-bit）。
- **对比理由**：
  - **DES**：56-bit 密钥空间过小，已被现代算力轻易暴力破解，仅遗留系统存在，不可用于新保护方案。
  - **RSA**：非对称算法计算开销远高于对称密码，只适合加密短数据（如会话密钥交换、数字签名），不适合直接加密海量 R&D 数据仓库。
  - **AES**：兼具工业级抗暴力破解强度与极高加解密吞吐，适合大批量数据静态与传输保密。

</details>


### Case Study 4：古典密码 vs 现代密码（OTP / Caesar / Substitution / Transposition → AES）

**Scenario**: Compare classical options (**Caesar**, **Transposition**, **Substitution**, **One-Time Pad**) for protecting sensitive customer data, then evaluate against practical constraints (`< 1 GB/day`, high speed, limited budget).

<details>
<summary>参考解答</summary>

- **仅看古典方案**：理论上只有 **One-Time Pad (OTP)** 提供完美保密性（Perfect Secrecy），且异或运算速度极快；但受限于**密钥管理复杂度极高**（真随机、与明文等长、不可复用、安全分发与销毁成本高昂）。
- **结合工程约束 (小数据量、重视速度、预算有限)**：最佳选择是 **AES**——在强安全性、软件实现高速率、低部署成本和简洁密钥管理之间达到最优平衡。

</details>


### Case Study 5：加密即时通讯应用组件选型（RNG + 流密码 + Feistel）

**Scenario**: Designing a new encrypted messaging app. Pick one from each category and prioritize Security / Performance / Cost:
- **RNG**: Hardware TRNG vs CSPRNG
- **Stream Cipher**: RC4 vs Salsa20 vs AES-CTR
- **Feistel**: Basic Feistel vs Optimized 16-round Feistel

<details>
<summary>参考解答</summary>

- **高安全推荐**：**Hardware TRNG**（最高不可预测性）+ **AES-CTR**（优于已攻破的 RC4，工业标准）+ **16-round Optimized Feistel**（抗密码分析）。
- **因素优先级**：`1. Security > 2. Performance（实时通讯低延迟） > 3. Cost`（若硬件 TRNG 成本超预算，可降级选用经过审计的软件 CSPRNG）。

</details>


### Case Study 6：随机数生成器对比（LCG vs BBS）

**Scenario**: Secure messaging app needs cryptographically strong random numbers. Compare **Linear Congruential Generator (LCG)** and **Blum Blum Shub (BBS)**.

<details>
<summary>参考解答</summary>

- **推荐选择**：**Blum Blum Shub (BBS)**。
- **对比要点**：
  - **安全性**：LCG 是线性递推，仅需观察少量连续输出即可反推内部状态与参数，**绝不可用于密码学**；BBS 安全性归约到大合数因式分解难题，具备密码学不可预测性。
  - **性能与实现**：LCG 虽快且简单，但安全性不及格导致性能优势毫无意义；BBS 虽涉及模平方与素性检测，但可直接使用成熟密码库且速率足以满足消息应用密钥生成需求。

</details>


### Case Study 7：TRNG vs CSPRNG vs PRF（安全邮件密钥与 IV 生成）

**Scenario**: Generating random keys and IVs for a new secure email service. Compare **Hardware TRNG**, **CSPRNG (e.g., BBS, Fortuna)**, and **Hash-based PRF (e.g., HMAC-SHA256)**.

<details>
<summary>参考解答</summary>

- **推荐选择**：**CSPRNG (如 Fortuna)**。
- **对比要点**：TRNG 不可预测性最强但需要专用硬件、规模化部署成本高；纯 Hash-based PRF 相对对称 CSPRNG 实时吞吐略慢；经过标准化审计的 CSPRNG（辅以定期重播熵源）在不可预测性、实时性能与工程易部署性间取得最佳平衡。

</details>


### Case Study 8：AES 轮变换对比（ShiftRows vs MixColumns vs AddRoundKey）

**Scenario**: Evaluate three AES round transformations (**ShiftRows**, **MixColumns**, **AddRoundKey**) across security/diffusion, implementation complexity, performance impact, and memory.

<details>
<summary>参考解答</summary>

- **ShiftRows**：行移位操作极快、无额外内存开销，提供行间字节位移，但本身不改变字节值。
- **AddRoundKey**：逐比特异或（XOR），性能开销最低，负责引入轮密钥（提供与密钥相关的混淆）。
- **MixColumns**：在 $\text{GF}(2^8)$ 上执行列矩阵乘法，计算复杂度高于移位和异或，但提供**最强的列内雪崩扩散 (Diffusion)**，确保单字节变化在数轮内迅速扩散到整个状态矩阵。

:::note[工程纠偏]
实际 AES 加密中这三步（连同 `SubBytes`）是**缺一不可的整体**，并非“三选一”；本 Case Study 的考核意图在于理解各变换在安全贡献（扩散 vs 密钥混合）与计算开销上的相对角色。
:::

</details>


### Case Study 9：主动攻击 vs 被动攻击风险评估

**Scenario**: Assess and prioritize five threats on a corporate network: **Passive Wiretapping**, **Port Scanning**, **SQL Injection**, **Denial of Service**, and **Phishing**; compare **active vs passive attacks**.

<details>
<summary>参考解答</summary>

- **基线风险优先级**：`1. Phishing (High)` → `2. Passive Wiretapping (High，若已全网加密可降至 Medium)` → `3. SQL Injection (Medium)` → `4. DoS (Medium)` → `5. Port Scanning (Low，仅侦察)`。
- **主动攻击 vs 被动攻击对比**：
  - **主动攻击**（SQL 注入、恶意软件、DNS 投毒、DoS）直接篡改数据或破坏服务，**破坏力更大**，但因产生异常流量或状态变化而**相对容易检测**，防御重心在于预防与检测。
  - **被动攻击**（搭线窃听、流量分析、端口扫描）不改动数据，**隐蔽性极强、难以察觉**，主要破坏机密性并为后续主动攻击收集情报，核心防御手段是**加密**（预防为主）。

</details>


### Case Study 10：多表代换 vs Vigenère vs Vernam (OTP)

**Scenario**: Startup building a secure messaging app evaluates **Polyalphabetic substitution**, **Vigenère**, and **Vernam (One-Time Pad)** on security, implementation difficulty, performance, and data size limits.

<details>
<summary>参考解答</summary>

- **对比结论**：
  - **Polyalphabetic / Vigenère**：实现简单，但密钥周期重复导致易遭 Kasiski 测试与频率分析攻破。
  - **Vernam (OTP)**：使用与明文等长、真随机且仅用一次的密钥时具备数学可证的**完美保密性**，XOR 性能开销极低，但工程瓶颈在于**密钥长度受限于消息总大小且带外分发困难**（现代即时通讯实际采用 ECDHE + AES-GCM / ChaCha20-Poly1305 替代 OTP）。

</details>


## 2. 专题扩展幻灯片索引（`Information Security 02–09.pptx`）

以下是随堂补充阅读 PPTX 的主题速查，便于查阅具体案例细节：

| 文件 | 核心主题 | 关键概念与案例 |
| :--- | :--- | :--- |
| `IS 01.pptx` | CIA 经典七情景 | 已完整收录于[CIA 三元组与威胁风险建模](./cia-and-risk)第 2 节。 |
| `IS 02.pptx` | 安全体系与 CSI 攻击链 | 银行安全计划 9 大组件；ShopMart 电商风险评估优缺点；攻击生命周期（侦察 → 社工 → 漏洞利用 → 提权 → 渗出 → 清除痕迹）。 |
| `IS 03.pptx` | 暴力破解与区块链预测性维护 | 网银与自动驾驶认证系统暴力破解防御（MFA、锁定策略、限速/CAPTCHA、IDS）；制造业区块链+智能合约预测性维护。 |
| `IS 04.pptx` | CIA 金融/电商案例 & Equifax | 金融机构与电商平台 CIA 落地；**2017 Equifax 数据泄露 (1.47 亿人，未及时修补开源组件漏洞)**教训（纵深防御、补丁管理、特权账号管控）。 |
| `IS 05.pptx` | 应用安全、恶意软件与 STRIDE | 病毒/蠕虫/木马/逻辑炸弹/后门/僵尸网络与 DDoS（直接 vs 反射）；OWASP Top 10；**STRIDE 威胁建模**（Spoofing, Tampering, Repudiation, Information Disclosure, DoS, Elevation of Privilege）。 |
| `IS 06.pptx` & `08.pptx` | DES 计时侧信道攻击 | DES 56-bit 短密钥缺陷；利用加密响应时间差异统计恢复密钥的 **Timing Attack**；对策：恒定时间实现 (Constant-Time)、盲化 (Blinding)、随机延迟、迁移至 AES。 |
| `IS 07.pptx` | 车联网物理层密钥生成 | 基于无线信道状态信息（CSI / RSSI）与 USRP B210 (IEEE 802.11p) 的 V2V/V2I 物理层密钥生成。 |
| `IS 09.pptx` | 机载战术网络隐蔽路由 | **HDARP**（Hostile-Direction Aware Routing Protocol）：结合定向天线与态势感知（SA）规避敌方节点方向的无线数据包泄露。 |
