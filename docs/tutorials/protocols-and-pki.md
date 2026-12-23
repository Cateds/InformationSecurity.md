---
title: 证书验证、安全协议与 TLS 综合
description: Certificate Validation, Security Protocols & TLS 1.3
sidebar:
  order: 3
card-bg: ../assets/covers/tut-pki.svg
---

## 1. Activity A01 / A10：Certificate Validation — Find the Problems

**Checklist**:
1. Name matches the site typed (SAN)
2. Within validity dates
3. Chain verifies to a trusted root, and every issuer is allowed to act as a CA (`Basic Constraints: CA = TRUE`)
4. Not revoked
5. Server proves it holds the matching private key

**Task**: Decide for each certificate whether it should be **ACCEPTED** or **REJECTED**, and name the failing check.

| Case | Certificate Details |
| :---: | :--- |
| **A** | SAN: `bank.com` · valid `2026-01-01` to `2027-01-01` · chain verifies to a trusted root · you typed `www.bank.com` |
| **B** | SAN: `shop.example` · valid `2025-03-01` to `2026-03-01` · chain verifies · today is `7 August 2026` · you typed `shop.example` |
| **C** | SAN: `mail.example` · dates valid · signed by a certificate whose `Basic Constraints` says `CA = FALSE` · you typed `mail.example` |
| **D** | SAN: `bank.com` · dates valid · chain verifies to a trusted root · during the handshake the server cannot complete the proof of private-key possession |

- **Reflection 1 (A01)**: Certificate D is a genuine, valid certificate. Why is that not enough to trust the server?
- **Reflection 2 (A10 Follow-up)**: In case C, suppose the browser did **NOT** check `Basic Constraints`. Describe exactly what the holder of that certificate could now do, and how far the damage would extend.

<details>
<summary>参考解答</summary>

| Case | Decision | Failing Check | 核心要点 |
| :---: | :---: | :--- | :--- |
| **A** | **REJECT** | Name (SAN mismatch) | `bank.com` 与 `www.bank.com` 是不同主机名，且无通配符，不能匹配。 |
| **B** | **REJECT** | Validity (Expired) | 证书已于 `2026-03-01` 过期（当前为 `2026-08-07`）。 |
| **C** | **REJECT** | Basic Constraints (`CA = FALSE`) | 终端实体证书（`CA = FALSE`）无权签发下级证书。 |
| **D** | **REJECT** | Proof of private-key possession | 服务器无法用对应私钥完成握手签名（如 TLS 1.3 `CertificateVerify`）。 |

- **Reflection 1**：证书本身是公开文件，任何中间人都可以把 `bank.com` 的真实证书原封不动复制过来发给浏览器。只有能用匹配私钥对当前握手抄本签名的服务器，才能证明自己确实是证书的合法拥有者。
- **Reflection 2**：若浏览器跳过 `Basic Constraints` 检查，任何拿到普通合法域名证书（`CA = FALSE`）的个人都可以把自己的普通证书当成中间 CA，为**任意域名**（如 `bank.com`）签发假证书；由于上游仍链接到受信任根 CA，所有跳过该检查的浏览器都会信任这些假证书。危害范围波及所有网站及所有使用该缺陷浏览器的用户，且在证书有效期内持续存在。

</details>


## 2. Activity A11 Part 1：证书校验顺序、实战与工单排障

### Activity A — Put the Checks in Order

Each pair receives seven shuffled cards:

| Card | Check |
| :---: | :--- |
| **P** | Server proves it holds the private key (in the handshake) |
| **Q** | Certificate has not been revoked |
| **R** | Verify each signature using the issuer's public key |
| **S** | The name typed by the user matches the Subject Alternative Name (SAN) |
| **T** | The chain ends at a root in the trust store |
| **U** | Today is within the validity dates of every certificate |
| **V** | Certificates above the end entity have `CA = TRUE` |

1. Arrange the cards in the order a client performs them (write as a 7-letter code).
2. Give one reason why **R** must come before **S**.
3. Give one reason why **Q** comes near the end.

<details>
<summary>参考解答</summary>

1. **校验顺序**：**`R T U V S Q P`**（注：实际 TLS 库常同步构链与验签，`R` 与 `T` 顺序可互换，但两者必须在 `U` 之前，且 `Q` 是证书自身检查的最后一项、`P` 发生在握手阶段）。
2. **为何 `R` 必须在 `S` 之前**：在验证签发者签名之前，证书内的任何字段（包括 SAN 域名）都可能是攻击者自行伪造的；读取未经签名验证的域名毫无意义。
3. **为何 `Q` 放在靠后位置**：吊销检查（CRL / OCSP）往往需要发起额外的网络查询，速度慢且可能失败；对已经因签名、过期或域名不符而失败的证书，完全没有必要浪费网络开销去查吊销状态。

</details>

### Activity B — Riverbank University Portal

Today is **10 March 2027**. The client's trust store holds **Orion Root** and **Polaris Root** only.

| # | Name requested | SAN | Valid from / to | Chain and other facts |
| :-: | :--- | :--- | :--- | :--- |
| **1** | `portal.riverbank-uni.test` | `*.riverbank-uni.test` | `01 Sep 2026` / `31 Aug 2027` | Orion Issuing CA → Orion Root |
| **2** | `lab.cs.riverbank-uni.test` | `*.riverbank-uni.test` | `01 Sep 2026` / `31 Aug 2027` | Orion Issuing CA → Orion Root |
| **3** | `portal.riverbank-uni.test` | `portal.riverbank-uni.test` | `01 Apr 2027` / `31 Mar 2028` | Polaris Root |
| **4** | `portal.riverbank-uni.test` | `portal.riverbank-uni.test` | `01 Jan 2027` / `31 Dec 2027` | Signed by "Riverbank IT Dept", whose cert is from Orion Root with `CA = FALSE` |
| **5** | `portal.riverbank-uni.test` | `portal.riverbank-uni.test` | `01 Mar 2026` / `28 Feb 2027` | Riverbank Internal Root, self-signed, not in trust store |
| **6** | `portal.riverbank-uni.test` | `portal.riverbank-uni.test` | `01 Jan 2027` / `31 Dec 2027` | Orion Root. Serial number is on Orion's CRL of `02 Mar 2027` |

- **Task**: For each certificate, decide **ACCEPT** or **REJECT**. If REJECT, write the **first** check that fails using the order from Activity A.
- **Follow-up**: For certificate 5, would installing `Riverbank Internal Root` into the trust store make it acceptable?

<details>
<summary>参考解答</summary>

| # | Decision | First Failing Check | 考点解析 |
| :-: | :---: | :--- | :--- |
| **1** | **ACCEPT** | — | 通配符 `*` 恰好匹配单个子域标签 `portal`，其余全部通过。 |
| **2** | **REJECT** | Name (SAN) | 通配符 `*.riverbank-uni.test` 只能匹配**一级**标签，不能匹配两级标签 `lab.cs`。 |
| **3** | **REJECT** | Validity | 证书尚未生效（`01 Apr 2027` 晚于今天 `10 Mar 2027`）。需排查是服务器提前配置还是客户端时钟错误。 |
| **4** | **REJECT** | Basic Constraints | 签发者证书 `CA = FALSE`，无权签发下级证书。 |
| **5** | **REJECT** | **Trusted root** | **顺序陷阱题**：该证书既不在信任库又已过期（`28 Feb 2027`），按 `R T U V S Q P` 顺序，信任链检查（`T`）先于有效期检查（`U`）失败。 |
| **6** | **REJECT** | Revocation | 其余检查全部通过，最终被 `02 Mar 2027` 的 CRL 吊销记录拦截。 |

**Follow-up**：**不能**。即便安装了内部根证书通过了 `T`，下一步检查有效期 `U` 时它仍然因为已于 `28 Feb 2027` 过期而被拒绝。

</details>

### Activity C — Helpdesk Tickets at Metro Health

For each ticket, write **(a)** the check that failed and **(b)** who must fix it (`U` = User, `S` = Server administrator, `I` = IT department).

| Ticket | Report | Browser Error |
| :-: | :--- | :--- |
| **1** | "Since my laptop battery was replaced, every secure site shows a warning." | `NET::ERR_CERT_DATE_INVALID` |
| **2** | `intranet.metrohealth.test` works on my old laptop but not on my new one. | `NET::ERR_CERT_AUTHORITY_INVALID` |
| **3** | `https://metrohealth.test` works, but `https://www.metrohealth.test` gives a warning. | `NET::ERR_CERT_COMMON_NAME_INVALID` |
| **4** | "The booking site was fine last week. Now it warns everyone. Our hosting company reported a server break-in." | `NET::ERR_CERT_REVOKED` |
| **5** | "The pharmacy site warns everyone from this morning." | `NET::ERR_CERT_DATE_INVALID` |

- **Discussion**: Tickets 1 and 5 show the exact same error. What one question tells them apart?

<details>
<summary>参考解答</summary>

| Ticket | Failed Check | 修复方案 | 责任方 |
| :-: | :--- | :--- | :---: |
| **1** | Validity | 更换电池导致本机系统时钟被重置；校准本机时间或启用 NTP。 | **U** |
| **2** | Trusted root | 新设备尚未下发企业内部根证书；由 IT 部门通过 MDM 统一推送（绝不能让员工点击忽略警告）。 | **I** |
| **3** | Name (SAN) | 证书 SAN 漏掉了 `www.metrohealth.test`；重新签发包含两个域名的证书。 | **S** |
| **4** | Revocation | 服务器入侵导致私钥可能泄露而被吊销；必须**生成全新密钥对**并重新申请证书（严禁复用旧私钥）。 | **S** |
| **5** | Validity | 药房网站服务器证书今晨过期；立即续签并配置自动续期（如 ACME）。 | **S** |

**Discussion**：问一句 **“是一个用户访问所有网站都报错，还是所有用户访问同一个网站都报错？”**——前者指向客户端时钟问题（Ticket 1），后者指向服务端证书过期（Ticket 5）。

</details>


## 3. Activity A02：Find the Replay Flaw（重放漏洞与新鲜度机制）

**Task**: For each protocol, decide whether it is vulnerable to replay. If it is, choose the freshness mechanism you would add (`Nonce`, `Timestamp`, or `Sequence number`) and explain why it fits.

| # | Protocol Description | Constraint Hint |
| :-: | :--- | :--- |
| **A** | A door lock. The fob transmits $E(K, \text{"unlock"})$ and the lock opens if it decrypts correctly. | `[one-way, no return channel]` |
| **B** | A login. The server sends a random value $R$; the client replies $\text{MAC}(K, R)$. | `[two-way, no shared clock]` |
| **C** | A sensor reports a reading once a minute: `"sensor7"`, `temp`, $\text{MAC}(K, \text{temp})$. Readings may arrive out of order. | `[one-way, many messages]` |
| **D** | A payment API. The client sends `"pay £100 to Bob"`, `timestamp`, $\text{MAC}(K, \text{message} \parallel \text{timestamp})$. The server accepts anything within five minutes. | `[one-way, clocks are synchronised]` |

- **Reflection**: Why can a **nonce** never be used in protocol A?

<details>
<summary>参考解答</summary>

| # | Vulnerable? | Add Mechanism | 原因解析 |
| :-: | :---: | :--- | :--- |
| **A** | **YES** | **Sequence number**（滚动码计数器） | 单向无回传信道无法发挑战 Nonce，且廉价门禁钥匙通常无精确同步时钟；单调递增计数器（如汽车遥控滚动码）要求锁端只接受比上次更大的序号。 |
| **B** | **NO** | **None needed** | 服务器每次发送新鲜随机挑战 $R$（Nonce）且客户端对 $R$ 计算 MAC，旧响应无法匹配新挑战，天然防重放（前提是 $R$ 足够长且每次随机不重复）。 |
| **C** | **YES** | **Sequence number**（或 **Timestamp**，且 MAC 必须覆盖之） | 单向高频上报不能用 Nonce；且原 MAC 只覆盖 `temp`（既没覆盖传感器 ID 也没带新鲜度）。使用单调递增序号并由 MAC 保护（配合滑动窗口容忍乱序）最轻量；若有时钟同步也可用时间戳。 |
| **D** | **YES** | **Nonce / Unique request ID (或服务端已处理缓存 + Sequence number)** | **经典陷阱**：虽然带了时间戳，但在 **5 分钟接受窗口内**，攻击者可以把同一笔合法请求重放多次，导致重复扣款！时间戳只能限制重放的时间窗口，无法阻止窗口内的重复执行，必须配合唯一请求 ID / 序号并在窗口期内去重。 |

**Reflection**：
- 挑战-响应型 **Nonce** 需要接收方（门锁）先生成随机数并发送给发送方（钥匙扣），再由发送方将 Nonce 编入密文发回。协议 A 是**单向通信、没有回传信道**，门锁根本无法把 Nonce 发给钥匙扣。

</details>


## 4. Activity A03：Break Needham–Schroeder

**Scenario**: Recall the Needham–Schroeder symmetric-key protocol:
1. $A \to \text{KDC}: ID_A, ID_B, N_1$
2. $\text{KDC} \to A: E(K_a, [K_s, ID_B, N_1, E(K_b, [K_s, ID_A])])$
3. $A \to B: E(K_b, [K_s, ID_A])$
4. $B \to A: E(K_s, N_2)$
5. $A \to B: E(K_s, f(N_2))$

An attacker, Darth, has recovered an **OLD session key** $K_s$ from a session that finished long ago, and also recorded that session's message 3: $E(K_b, [K_s, ID_A])$. Alice's and Bob's long-term keys $K_a, K_b$ are still secret. The KDC is honest. The cryptography is unbroken.

**(a)** Darth now replays message 3 to Bob. What does Bob do when he receives it?

<details>
<summary>参考解答</summary>

Bob 用自己的长期密钥 $K_b$ 解密消息 3，成功得到 $[K_s, ID_A]$。因为消息 3 中 _没有任何时间戳或 Bob 生成的 Nonce_，Bob 无法判断这张票据是新签发的还是很久以前的，于是照常接受 $K_s$，并生成随机数 $N_2$ 发送消息 4：$E(K_s, N_2)$。

</details>

**(b)** Can Darth complete messages 4 and 5?

<details>
<summary>参考解答</summary>

**可以**。Darth 手里握有旧会话密钥 $K_s$，因此他收到消息 4 后可直接用 $K_s$ 解出 $N_2$，计算 $f(N_2)$ 并用 $K_s$ 加密回传消息 5：$E(K_s, f(N_2))$。整个过程完全不需要 $K_a$ 或 $K_b$。

</details>

**(c)** What does Bob believe at the end, and what is actually true? (Two sentences.)

<details>
<summary>参考解答</summary>

Bob 相信自己刚刚和 Alice 建立了一次全新的安全会话并共享新鲜密钥 $K_s$；但实际上 Alice 从未发起过本次通信，Bob 正在与持有泄露旧密钥的攻击者 Darth 对话。

</details>

**(d)** Name the missing property, and propose a fix.

<details>
<summary>参考解答</summary>

- **缺失属性**：**Freshness (新鲜度)**（针对消息 3 / 票据本身）。
- **修复方案**：
  1. **Denning–Sacco 修复**：在 KDC 签发的票据内加入时间戳 $T$，即 $E(K_b, [K_s, ID_A, T])$，Bob 检查 $T$ 是否在允许时钟偏差内；或
  2. **Needham–Schroeder 改进版 (加 Bob 的 Nonce)**：让 A 先向 B 请求一个新鲜 Nonce $N_B$，KDC 将 $N_B$ 封入给 B 的票据 $E(K_b, [K_s, ID_A, N_B])$ 中，确保票据必然是在 B 发出 $N_B$ 之后新生成的。

</details>


## 5. Activity A04：TLS 1.3 — Where Did Each Piece Come From?

**Lectures**: `L4 AES` · `L5 Using symmetric crypto securely` · `L6 Public-key cryptography` · `L7 Signatures, certificates and PKI` · `L8 Security protocols`

For each component of the TLS 1.3 handshake, name the **lecture**, the **concept**, and **what job it does in TLS**:

- **(a)** The ephemeral public values exchanged in messages 1 and 2, and the shared secret both sides derive from them.
- **(b)** The certificate sent in message 3, and the chain the client validates it against.
- **(c)** The signature in message 4, made with the server's private key.
- **(d)** `AES-GCM`, used for the application data once the handshake completes.
- **(e)** The `Finished` MACs in messages 5 and 6.
- **(f)** The requirement that a nonce or counter never repeats within a session.
- **Reflection**: Which single component stops a man-in-the-middle from replacing the server's Diffie–Hellman value?

<details>
<summary>参考解答</summary>

| 小题 | 对应讲次 | 核心概念 | 在 TLS 1.3 中的作用 |
| :---: | :---: | :--- | :--- |
| **(a)** | **L6** | 临时 Diffie–Hellman 密钥交换 (ECDHE) | 双方在公开信道协商出会话共享密钥，且因使用临时密钥对而提供**前向保密 (Forward Secrecy)**。 |
| **(b)** | **L7** | X.509 数字证书与 PKI 信任链 | 将服务器公钥与域名身份绑定，让客户端通过受信任根 CA 验证服务器公钥的真实性。 |
| **(c)** | **L7** | 数字签名 (`CertificateVerify`) | 服务器用私钥对截至当前的整个握手抄本哈希签名，向客户端证明其确实持有证书对应的私钥，并防止握手消息被篡改。 |
| **(d)** | **L4 + L5** | AES 分组密码 + 认证加密 (AEAD / GCM) | 对握手后的应用层数据高速提供**机密性 + 完整性 + 真实性**保护。 |
| **(e)** | **L5 + L8** | HMAC / 密钥确认 (Key Confirmation) | 双方用派生密钥对完整握手抄本计算 MAC，确认双方算出了同一把密钥且整个握手过程未被降级或篡改。 |
| **(f)** | **L5**（兼 L8） | Nonce/IV 唯一性（防 CTR/GCM 密钥流重用与重放） | 在 AES-GCM（基于 CTR 模式）中，若同一密钥下 Nonce 重复会导致异或消去密钥流（彻底丧失机密性）并泄露认证密钥 $H$（丧失完整性）。 |

**Reflection**：
- **消息 4 中的服务器数字签名 (`CertificateVerify`)**（配合消息 3 的证书验证）。因为 `CertificateVerify` 对包含服务器 DH 公钥在内的完整握手抄本进行了签名，中间人若替换了服务器的 DH 值，却没有服务器的私钥来重新签名，客户端验签时会立刻发现并中止连接。

</details>
