---
title: 信息安全基础
description: Lec.1–2 — Fundamentals of Information Security
sidebar:
  order: 1
card-bg: ../assets/covers/chap1.svg
---

## 价值、风险与安全经济学

### 什么是信息安全

按 ISO/IEC 27000 的定义，信息安全是保护信息和信息系统免受 _未经授权的访问、使用、泄露、中断、修改或破坏_。三个容易被窄化的边界需要注意：

- _不只是计算机_：凡是带处理器和内存的设备都算（智能电表、汽车 ECU、胰岛素泵），甚至纸质文档、白板和口头对话也在保护范围内。IT 安全只是信息安全在硅片上的子集。
- _不只是防黑客_：自然灾害、断电、硬件故障、误配置和纯人为失误同样会导致严重损失。
- _不只是技术手段_：它横跨技术、组织管理、人员流程与法律合规，覆盖信息从创建、处理、存储、传输到销毁的全生命周期。

### 安全、可用性与成本的三角权衡

> “唯一绝对安全的系统，是一台断了电、浇进混凝土块、封在铅皮房间里并派武装警卫看守的机器——即便如此我仍然持怀疑态度。” —— Gene Spafford

<div style="margin:1.65rem 0;padding:1.25rem;border:1px solid var(--line, #d4dce1);border-radius:var(--radius-md, 6px);background:linear-gradient(var(--grid-line, rgba(76,109,137,0.045)) 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, var(--grid-line, rgba(76,109,137,0.045)) 1px, transparent 1px) 0 0 / 24px 24px, var(--paper-raised, #fafbfb);box-shadow:var(--shadow-sm, 0 1px 2px rgba(15,27,45,0.05));break-inside:avoid;">
<svg viewBox="0 0 380 306" role="img" aria-label="安全、可用性与成本三角权衡" style="display:block;width:100%;max-width:340px;height:auto;margin:0 auto;font-family:var(--font-ui, system-ui, sans-serif);">
  <polygon points="190,54 68,254 312,254" fill="var(--accent-soft, rgba(76,109,137,0.08))" stroke="var(--accent, #4c6d89)" stroke-width="2.2" stroke-linejoin="round" />
  <circle cx="190" cy="54" r="4.5" fill="var(--accent, #4c6d89)" />
  <circle cx="68" cy="254" r="4.5" fill="var(--accent, #4c6d89)" />
  <circle cx="312" cy="254" r="4.5" fill="var(--accent, #4c6d89)" />
  <text x="190" y="34" text-anchor="middle" font-size="14" font-weight="700" letter-spacing="0.06em" fill="var(--ink, #24303c)">SECURITY</text>
  <text x="68" y="284" text-anchor="middle" font-size="14" font-weight="700" letter-spacing="0.06em" fill="var(--ink, #24303c)">USABILITY</text>
  <text x="312" y="284" text-anchor="middle" font-size="14" font-weight="700" letter-spacing="0.06em" fill="var(--ink, #24303c)">COST</text>
  <text x="190" y="192" text-anchor="middle" font-size="19" font-weight="700" fill="var(--danger-line, #9e6565)">Choose two.</text>
</svg>
</div>

安全不是“有或无”的布尔属性，而是在不确定性下做的 _采购决策_，遵循三条现实规律：

1. _安全是买来的_：每增加一分安全，都要用金钱、使用摩擦或两者共同买单，没有免费的控制措施。
2. _比例原则_：保护成本不应超过被保护资产本身的价值（含重置与停摆成本，不只是硬件采购价）。
3. _用户会绕过糟糕的安全设计_：如果某项控制让人没法干活，它不会被遵守，只会被悄悄绕开——最终结果是你以为自己有防御，实际上并没有。

### 风险量化与核心术语辨析

做安全投入评估时，最常用的定量估算指标是 **单次损失期望 (Single Loss Expectancy, SLE)**、**年发生率 (Annualised Rate of Occurrence, ARO)** 与 **年损失期望 (Annualised Loss Expectancy, ALE)**：

$$
\mathrm{ALE} = \mathrm{SLE} \times \mathrm{ARO}
$$

一项控制措施的年度净收益为：

$$
\text{Net Benefit} = (\mathrm{ALE}_{\text{before}} - \mathrm{ALE}_{\text{after}}) - \text{Annual Cost}
$$

<details>
<summary>课堂练习 1：给安全控制措施算账</summary>

某课题组把三年未发表的实验数据存在一台实验室 PC 上。一旦丢失，重做实验与错过项目节点将损失 `£120,000`；此类课题组平均每两年遭遇一次勒索软件攻击（`ARO = 0.5`）。现有三个备选方案：

- 方案 A（每晚异地备份）：年费 `£4,000`，攻击仍会发生，但 `SLE` 降至 `£15,000`；
- 方案 B（EDR 端点检测 + 7×24 监控）：年费 `£25,000`，`SLE` 不变，`ARO` 降至 `0.1`；
- 方案 C（物理断网 Air-gap）：直接成本 `£2,000/年` + 协作损失 `£40,000/年`，`ARO` 降至 `0.05`。

计算各方案（含 A+B 组合）的 `ALE` 与净收益，选出最优方案，并指出这套公式 _看不见_ 的因素。

<details>
<summary>参考解答</summary>

基线风险：$\mathrm{ALE}_0 = 120{,}000 \times 0.5 = \text{£}60{,}000/\text{年}$。

| 方案 | SLE | ARO | 控制后 ALE | 降低的风险 | 年成本 | 净收益 |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 什么都不做 | £120,000 | 0.5 | £60,000 | — | £0 | £0 |
| A 异地备份 | £15,000 | 0.5 | £7,500 | £52,500 | £4,000 | +£48,500 |
| B EDR + 监控 | £120,000 | 0.1 | £12,000 | £48,000 | £25,000 | +£23,000 |
| C 物理断网 | £120,000 | 0.05 | £6,000 | £54,000 | £42,000 | +£12,000 |
| A + B 组合 | £15,000 | 0.1 | £1,500 | £58,500 | £29,000 | +£29,500 |

- 最优选择是 _方案 A_：它直接压低了 `SLE`，让事故变得 _可承受_，性价比远超一味压低概率；A+B 虽然剩余风险最低，但净收益反而不如单选 A。方案 C 则是典型陷阱——账单很小，隐性运营成本极大。
- 公式看不见的地方：输入值（如 `ARO = 0.5`）本质上是拍脑袋估计；未计入监管罚款、声誉受损与尾部灾难风险；另外，_从未演练过恢复的备份不算备份_。

</details>

</details>

实际工程中，“我们安全吗？”几乎是个无解的问题（打了补丁安全吗？不一定；强密码安全吗？不一定；拔掉网线安全吗？依然不一定）。把它反过来问 _“我们在哪里不安全？”_，才能落到具体可修复的状态。

有六个词经常被混用，但在安全工程里各自含义精确：

- **资产 (Asset)**：有价值、值得保护的对象。
- **威胁 (Threat)**：可能出错并造成损害的潜在事件或主体。
- **漏洞 (Vulnerability)**：允许威胁变成现实的弱点或暴露面（工程上常用 **CVE (Common Vulnerabilities and Exposures)** 编号与 **CVSS** 评分度量）。
- **利用方式 (Exploit)**：具体利用该漏洞的手段或代码。
- **风险 (Risk)**：威胁利用漏洞的概率与资产受损后果的乘积：
  $$
  \mathrm{Risk} = P(\text{threat exploits vulnerability}) \times \text{cost of damage to the asset}
  $$
- **控制措施 (Control)**：为将风险降低到可接受水平（永远不是零）而部署的手段。

:::note
没有对应漏洞的威胁不会产生风险；没有威胁触及的漏洞只是缺陷，不是风险。
:::

## 安全目标：CIA 与扩展属性

每一次安全事故都可以落到某项具体属性的丧失。先定性“丢了什么”，才能对症下药决定用什么防御机制。

### CIA 三元组

<div style="margin:1.65rem 0;padding:1.25rem;border:1px solid var(--line, #d4dce1);border-radius:var(--radius-md, 6px);background:linear-gradient(var(--grid-line, rgba(76,109,137,0.045)) 1px, transparent 1px) 0 0 / 24px 24px, linear-gradient(90deg, var(--grid-line, rgba(76,109,137,0.045)) 1px, transparent 1px) 0 0 / 24px 24px, var(--paper-raised, #fafbfb);box-shadow:var(--shadow-sm, 0 1px 2px rgba(15,27,45,0.05));break-inside:avoid;">
<svg viewBox="0 0 380 330" role="img" aria-label="CIA 三元组" style="display:block;width:100%;max-width:340px;height:auto;margin:0 auto;font-family:var(--font-ui, system-ui, sans-serif);">
  <polygon points="190,92 84,264 296,264" fill="var(--accent-soft, rgba(76,109,137,0.08))" stroke="var(--accent, #4c6d89)" stroke-width="2.2" stroke-linejoin="round" />
  <circle cx="190" cy="92" r="32" fill="var(--accent, #4c6d89)" stroke="var(--paper-raised, #fafbfb)" stroke-width="3" />
  <circle cx="84" cy="264" r="32" fill="var(--accent, #4c6d89)" stroke="var(--paper-raised, #fafbfb)" stroke-width="3" />
  <circle cx="296" cy="264" r="32" fill="var(--accent, #4c6d89)" stroke="var(--paper-raised, #fafbfb)" stroke-width="3" />
  <text x="190" y="92" text-anchor="middle" dominant-baseline="central" font-size="24" font-weight="700" fill="var(--accent-contrast, #fafbfb)">C</text>
  <text x="84" y="264" text-anchor="middle" dominant-baseline="central" font-size="24" font-weight="700" fill="var(--accent-contrast, #fafbfb)">I</text>
  <text x="296" y="264" text-anchor="middle" dominant-baseline="central" font-size="24" font-weight="700" fill="var(--accent-contrast, #fafbfb)">A</text>
  <text x="190" y="36" text-anchor="middle" font-size="14" font-weight="650" fill="var(--ink, #24303c)">Confidentiality</text>
  <text x="84" y="316" text-anchor="middle" font-size="14" font-weight="650" fill="var(--ink, #24303c)">Integrity</text>
  <text x="296" y="316" text-anchor="middle" font-size="14" font-weight="650" fill="var(--ink, #24303c)">Availability</text>
  <text x="190" y="191" text-anchor="middle" font-size="14" font-style="italic" fill="var(--muted, #6c7a88)">
    <tspan x="190" dy="0">Data</tspan>
    <tspan x="190" dy="18">&amp;</tspan>
    <tspan x="190" dy="18">services</tspan>
  </text>
</svg>
</div>

按 FIPS 199 的表述，每项核心目标都可以同时从“保护目标”和“丧失后果”两个角度定义，后者往往更利于事故定性：

- **机密性 (Confidentiality)**：维护对信息访问与披露的授权限制；丧失意味着 _未经授权的信息泄露_。
- **完整性 (Integrity)**：防止信息被不当修改或破坏；丧失意味着 _未经授权的篡改或毁损_。
- **可用性 (Availability)**：确保授权实体能够及时、可靠地访问和使用信息与系统；丧失意味着 _访问或服务中断_。

### 三个关键扩展属性

纯 CIA 覆盖不了身份与追责问题，因此工程上常扩展为 `CIA-AA`（共六项）：

- **真实性 (Authenticity)**：“这真的是声称的发送方发出的吗？”验证消息、传输或通信主体的真实有效，靠数字签名、MAC、证书、MFA 实现。
- **可问责性 (Accountability)**：“谁干的？能不能拿得出证据？”实体行为必须能唯一追溯到个人，靠独立账号、防篡改日志与审计追踪实现。
- **不可否认性 (Non-repudiation)**：“事后能否赖账？”发送方不能否认发过，接收方不能否认收过，靠数字签名结合可信时间戳实现。

<details>
<summary>课堂练习 2：判断事故丧失了哪项安全属性</summary>

判断以下案例的 _首要受损属性_ 与 _连带受损属性_：

1. 成绩表被悄悄篡改，某学生分数从 `42` 改成 `72`。
2. 课程提交周期间，教学平台（VLE）宕机三天。
3. 一封伪造院长邮箱的邮件要求财务立刻支付紧急发票。
4. 云存储桶配置错误，4 万条学生记录向所有拿到 URL 的人公开。
5. 团队所有人共用 `admin` 账号，没人查得出是谁删了生产库。
6. 供应商事后否认自己提交过某张采购单，系统里拿不出密码学证据。
7. 附加题：一台开启了 _全盘加密_ 的笔记本电脑被盗，里面存着某博士论文的唯一一份拷贝。哪项属性丢了？

<details>
<summary>参考解答</summary>

1. 首要：_完整性_；连带：_可问责性_（若无审计日志追踪修改者）。
2. 首要：_可用性_（信息未被窃取也未被篡改，仅无法及时访问）。
3. 首要：_真实性_；连带：_完整性_（商业邮件欺诈 BEC）。
4. 首要：_机密性_（注意触发原因只是误配置，而非外部攻击）。
5. 首要：_可问责性_；连带：_可用性_（数据删库导致不可用，但无法归因是更深层的控制缺陷）。
6. 首要：_不可否认性_；连带：_完整性_。
7. 附加题：丢失的是 _可用性_，而非机密性。全盘加密完美守住了机密性，但因为没有备份，论文唯一副本永久消失——_加密和备份保护的是不同属性，不能互相替代_。

</details>

</details>

## 攻击者视角与威胁建模

从 1970 年代“政府紧锁大门、学术界完全敞开”，到 1990 年代电商兴起、2010 年代云与移动办公让物理边界彻底消融，今天的安全假设已经变成了 _假定已被攻破 (Assume Breach)_：显式验证每次请求、最小权限、强制分段。

### X.800 框架与主被动攻击

国际电信联盟标准 **X.800 (OSI 安全架构)** 用三个层次把安全问题理顺：

> 一项 **安全攻击 (Security Attack)**，由对应的 **安全服务 (Security Service)** 来对抗，而安全服务由一个或多个 **安全机制 (Security Mechanism)** 来实现。

把“服务”（系统承诺的目标，如数据完整性）和“机制”（具体实现手段，如哈希、MAC、数字签名）混为一谈，是最常见的概念错误。

按攻击者是否篡改通信内容，攻击分为 **被动攻击 (Passive Attack)** 与 **主动攻击 (Active Attack)**：

```mermaid
flowchart LR
    subgraph Passive["(a) 被动攻击 (Passive)"]
        direction LR
        PA(("Alice (A)")) --> PC["信道"] --> PB(("Bob (B)"))
        PC -.->|"窃听 (Listen)"| PD(("Darth (D)"))
    end
    subgraph Active["(b) 主动攻击 (Active)"]
        direction LR
        AA(("Alice (A)")) --> AD(("Darth (D)")) -->|"篡改 / 伪造 / 阻断"| AB(("Bob (B)"))
    end
```

被动攻击中 Darth 仅在旁路窃听，消息本身既无改动也无缺失，因而难以察觉；主动攻击中 Darth 直接介入传输路径，接收方收到的已不再是原始消息。

| 维度 | 被动攻击 | 主动攻击 |
| :--- | :--- | :--- |
| 目的 | 窃取信息，不改动数据 | 修改数据、伪造身份或破坏服务 |
| 威胁属性 | 机密性 | 完整性、可用性、真实性 |
| 检测难度 | 极难（不留痕迹） | 相对容易（系统或数据出现异常） |
| 预防难度 | 可行（对传输全程加密） | 极难彻底杜绝（暴露面太大） |
| 应对策略 | _重在预防_ | _重在检测、恢复，并以检测形成威慑_ |

X.800 具名划分了六类典型攻击：

- 被动攻击：
  - **消息内容泄露 (Release of Message Contents)**：直接窃听未加密的通信内容。
  - **流量分析 (Traffic Analysis)**：即使内容已加密，通信双方的身份、频率、数据包大小和时间模式依然会泄露情报（比如法务团队与投行之间加密流量突增，不必解密一个字节就能猜到并购将近）。
- 主动攻击：
  - **伪装 (Masquerade)**：假冒其他实体，常与其他主动攻击配合使用。
  - **重放 (Replay)**：先被动截获合法数据单元，稍后重新发送以触发未授权操作。
  - **消息篡改 (Modification)**：修改、延迟或重排合法消息的部分内容。
  - **拒绝服务 (Denial of Service, DoS)**：阻止设施的正常使用或管理，如打满目标带宽或耗尽资源。

### STRIDE 威胁模型

如果说 X.800 是从攻击者动作出发分类，微软提出的 **STRIDE** 则是站在 _系统设计者_ 视角做检查清单——六个字母恰好一一对应安全目标的反面：

| 字母 | 威胁类型 | 破坏的属性 | 设计期典型追问 | 常见应对机制 |
| :--- | :--- | :--- | :--- | :--- |
| `S` | **伪装 (Spoofing)** | 真实性 | 有人能冒充这个用户或服务吗？ | 认证、证书、MFA |
| `T` | **篡改 (Tampering)** | 完整性 | 数据在传输或落盘时能被改动吗？ | 哈希、MAC、数字签名 |
| `R` | **抵赖 (Repudiation)** | 不可否认性 | 对方事后能否否认干过这件事？ | 带时间戳的签名审计日志 |
| `I` | **信息泄露 (Information Disclosure)** | 机密性 | 不该看的人能读到这些数据吗？ | 加密、访问控制 |
| `D` | **拒绝服务 (Denial of Service)** | 可用性 | 资源能被耗尽、打满或强行关停吗？ | 配额、限流、冗余 |
| `E` | **权限提升 (Elevation of Privilege)** | 授权 | 低权限主体能拿到高权限吗？ | 最小权限、沙箱、隔离 |

### 攻击面与攻击树

**攻击面 (Attack Surface)** 是系统中 _攻击者既够得着、又能利用_ 的漏洞集合（够不着的缺陷不算，够得着但无漏洞的组件也不算），通常分为网络面（开放端口、监听服务）、软件面（处理不可信输入的解析器、Web 表单、数据库查询）和人员面（社工、误操作、内部人员）。面对攻击面只有两件事要做：_度量它_，然后 _缩小它_（关掉多余端口、裁掉不用功能、收回多余权限）。

**攻击树 (Attack Tree)** 则用层级树状图把攻击者的路径摊在桌面上：根节点是最担心的安全事件，中间节点是子目标，叶子节点是可落地的具体手段。

```mermaid
flowchart TD
    G["GOAL: read the file"]
    G --> A["Get the account"]
    G --> B["Get the disk + the key"]
    A --> OR(["OR"])
    OR --> A1["Phish it"]
    OR --> A2["Reuse a breached one"]
    B --> AND(["AND"])
    AND --> B1["Steal the laptop"]
    AND --> B2["Obtain the passphrase"]
```

- `OR` 节点：满足任意一个子目标即可达成。大多数节点都是 `OR`，这也是为什么攻击者的路子总比防御者想的多。
- `AND` 节点：所有子目标必须同时满足。`AND` 节点是防御者的主场——_只要掐断其中任意一条分支，整条路径就废了_。
- 给叶子节点标上成本、难度或可检测性后，沿着整条路径求和，就能一眼读出 _攻击者成本最低的路径_。防御预算应该优先砸在最便宜的那条路上，而不是听起来最吓人的那条。

## 防御设计与经典安全原则

### X.800 服务与机制、3D 响应与控制矩阵

回到防御视角，X.800 定义了六大安全服务（认证、访问控制、数据机密性、数据完整性、不可否认性、可用性），由协议层特定机制（加密、数字签名、访问控制表、完整性校验值、认证交换、流量填充、路由控制、公证）和通用机制（可信功能、安全标签、事件检测、审计追踪、安全恢复）共同支撑。

在更高一层，任何安全体系都围绕三个基本动作展开，俗称 **3D 原则**：

- **防御 (Defence)**：降低被攻破的概率（门锁、防火墙、MFA、打补丁）。
- **检测 (Detection)**：一旦被攻破，尽快发现（监控、IDS、日志关联、完整性校验）——未察觉的入侵每拖一天成本都在滚雪球。
- **威慑 (Deterrence)**：通过改变攻击者的预期收益，降低他们出手的意愿（可见摄像头、登录警告横幅、可信的追责制度）。

把控制措施按 _功能_（预防、检测、威慑、纠正、恢复）和 _类型_（物理、管理、技术/逻辑、运营）排成二维矩阵，真正的价值不在于争论“摄像头到底算检测还是威慑”，而在于 _填完表之后找出空白行或空白列_——比如发现整张表全都是“技术 + 预防”，而“恢复”那一行完全是空的。

### 十三条经典设计原则

1975 年 Saltzer 与 Schroeder 提出的前八条安全设计原则至今依然不过时，加上后续扩展一共十三条。死背十三条在评审时没法用，课件把它们按四个工程问题分了组：

| 分组问题 | 具体原则 | 核心要点 |
| :--- | :--- | :--- |
| A. 是否简单且默认安全？ | **机制经济性 (Economy of Mechanism)** | 设计尽可能简单小巧；复杂度越高，藏着的漏洞越多 |
| | **故障安全默认 (Fail-Safe Defaults)** | 默认拒绝、按白名单授权；出错时应 _故障关闭_ 而非敞开 |
| | **完全仲裁 (Complete Mediation)** | 每次访问都必须检查权限，不盲信长期缓存的旧鉴权结果 |
| B. 是否依赖保密或过度授权？ | **开放设计 (Open Design)** | 安全依赖密钥而非算法保密（克尔克霍夫原则），拒绝 _隐匿式安全 (Security through Obscurity)_ |
| | **权限分离 (Separation of Privilege)** | 访问敏感资源需多项条件同时满足（如 MFA） |
| | **最小权限 (Least Privilege)** | 进程与用户只拿完成当前任务所需的最小权限，且仅在任务期间持有 |
| | **最少共用机制 (Least Common Mechanism)** | 减少用户间共享组件，避免共享故障与隐蔽信道 |
| C. 出事后能否兜住爆炸半径？ | **隔离 (Isolation)**、**封装 (Encapsulation)**、**模块化 (Modularity)**、**分层 (Layering)** | 纵深防御，把单点失陷限制在局部容器内 |
| D. 正常人受得了吗？ | **心理可接受性 (Psychological Acceptability)** | 机制不能过度妨碍正常工作，否则一定会被用户绕过；可用性本身就是安全属性 |
| | **最小惊讶 (Least Astonishment)** | 界面和程序的响应必须符合用户直觉，让 _安全路径成为最省事的路径_ |

<details>
<summary>课堂练习 4：识别违背了哪条安全设计原则</summary>

判断下列真实工程决策各自违背了哪条原则，并给出修复方向：

1. 某智能温控器出厂时所有端口默认打开，默认账号密码为 `admin / admin`，把加固留给用户自己做。
2. 某公司自研加密算法并拒绝公开细节：“没人知道怎么算的，就没人能破解。”
3. 每个开发者都长期拥有生产数据库写权限，以免发版被阻塞。
4. 系统只在登录时校验一次权限，之后 30 天内无条件信任该会话。
5. 公司 VPN 要走 11 步验证且每月强制更换 14 位密码，结果一半员工改用手机热点办公。
6. 一台 200 万行代码的单体安全设备包揽防火墙、杀毒、VPN、邮件过滤与 DLP，结果邮件过滤的一个漏洞直接交出了整机 root。
7. 附加题：某备份工具里点击“Cancel”按钮会直接删掉已有备份集。

<details>
<summary>参考解答</summary>

1. _故障安全默认_：应默认关闭非必要服务、使用设备唯一凭证并强制首次改密。
2. _开放设计_：应采用公开、经过同行评审的标准算法，只对密钥保密。
3. _最小权限_：应改为自动化部署流水线 + 临时按需审批的受控应急访问。
4. _完全仲裁_：应缩短令牌有效期、在敏感操作与后端接口处逐次校验并支持吊销。
5. _心理可接受性_：应改用 SSO + MFA + 长口令短语，取消无意义的定期强制轮换。
6. _机制经济性_（同时违背模块化与隔离）：应拆分为独立信任域并降权隔离解析器。
7. _最小惊讶_：“Cancel”在人类直觉里意味着“什么都别改”，界面文案与破坏性行为背离是严重设计缺陷，而非用户操作失误。

</details>

</details>

## 网络安全标准模型与四项基本任务

整门课前半部分（古典密码、DES、AES、公钥密码、证书与安全协议）都可以严丝合缝地嵌进下面这张经典网络安全模型里：

```mermaid
flowchart LR
    S["Sender"] -->|"message"| T1["Security-related<br/>transformation"]
    K1["Secret information"] --> T1
    T1 -->|"secure message"| CH["Information channel"]
    O["Opponent"] -.->|"威胁 / 攻击"| CH
    CH -->|"secure message"| T2["Security-related<br/>transformation"]
    K2["Secret information"] --> T2
    T2 -->|"message"| R["Recipient"]
    TTP["Trusted third party<br/>(arbiter / key distributor)"] -.-> T1
    TTP -.-> T2
```

模型包含两个核心部件——对消息做安全变换的 _算法_，以及双方共享（但对手未知）的 _秘密信息_；而在需要仲裁纠纷或分发密钥时，往往还需要引入 **可信第三方 (Trusted Third Party, TTP)**（例如后续的证书颁发机构 CA）。

无论具体协议叫什么名字，把安全机制塞进这张模型里，最终都归结为四项基本任务：

1. _设计安全变换算法_：让对手无法攻破变换本身（对应后续古典密码、DES、AES 讲义）。
2. _生成秘密信息_：高质量密钥与随机数生成（弱熵在现实里毁掉的系统比弱算法多得多）。
3. _分发与共享秘密信息_：解决双方如何在不安全网络上建立共享密钥（对应公钥密码、密钥交换与 PKI）。
4. _制定通信协议_：规定双方如何调用上述算法与密钥来达成具体安全服务（如握手、防重放、会话建立）。

:::tip
多数初学者只盯着第 1 步（算法），但现实里最容易出事的往往是第 2 步（随机数质量）和第 3 步（密钥分发与管理）。一把分发泄了底的密钥，算法再完美也没用。
:::
