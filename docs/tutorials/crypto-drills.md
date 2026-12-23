---
title: 公钥密码、数论与签名手算练习
description: Public-Key Cryptography, Modular Arithmetic & Digital Signatures
sidebar:
  order: 2
card-bg: ../assets/covers/tut-crypto.svg
---

## Activity 1：Which Key Does Which Job?

**Scenario**: Dr Li (Alice) and Prof. Ahmed (Bob) are colleagues setting and moderating an exam. Each has generated a public-key pair. Both public keys are published on the staff directory; each private key is stored only on its owner's laptop. Assume the directory is trustworthy.

For each question, choose ONE key (`Alice's public`, `Alice's private`, `Bob's public`, `Bob's private`) and justify your choice:

- **Q1**: Before travelling, Dr Li (Alice) wants to email Prof. Ahmed (Bob) the draft exam paper so that **only he can read it**, even if the email is intercepted. Which key does Alice encrypt with?
- **Q2**: Prof. Ahmed receives the encrypted email. Which key does he decrypt with?
- **Q3**: Dr Li posts on the module page: _"Assessment deadline is extended to Friday."_ She wants **every student** to be able to confirm the announcement really came from her. Which key does she use?
- **Q4**: A student suspects the announcement is a prank and wants to check it really came from Dr Li. Which key does the student use?
- **Q5**: Prof. Ahmed replies with his moderation comments so that **only Dr Li can read them**. Which key does he encrypt with?
- **Q6**: The department IT office asks both staff to upload "their keys" to a shared drive for backup. Which of the four keys must **NEVER** leave its owner's machine? (Tick ALL that apply.)
- **Reflection**: In Q3–Q4, what security property does Dr Li gain that a shared-key MAC could not give her?

<details>
<summary>参考解答</summary>

| 题号 | 选用密钥 | 理由 |
| :---: | :--- | :--- |
| **Q1** | **Bob's public** | 只有持有对应私钥的 Bob 能解密，保证机密性；若用 Alice 私钥加密，任何拥有 Alice 公钥的人都能解开。 |
| **Q2** | **Bob's private** | 与 Q1 加密所用的 Bob 公钥配对，且只有 Bob 拥有，用于解密恢复试卷草稿。 |
| **Q3** | **Alice's private** | 数字签名操作：只有 Alice 持有她的私钥，因此只有她能生成可被其公钥验证的签名。 |
| **Q4** | **Alice's public** | 任何学生都可从可信目录获取 Alice 的公钥来验证该签名是否确实由 Alice 私钥产生。 |
| **Q5** | **Alice's public** | 保证机密性，只有持有对应私钥的 Alice 能解密阅读审阅意见。 |
| **Q6** | **Alice's private & Bob's private** | 私钥绝对不可离开拥有者设备（上传共享盘等于丧失保密性与不可伪造性）；公钥本就公开，可自由分发。 |

**Reflection**：
- **不可否认性 (Non-repudiation)** 与**公开可验证性 (Public Verifiability)**。共享密钥 MAC 要求发送方和验证方持有同一把密钥——一方面 Alice 无法与全班每个学生预先共享独立密钥（若共享同一密钥，任何学生也能伪造公告）；另一方面，持有共享密钥的另一方也能自己生成合法 MAC，因此无法向第三方证明消息必然出自 Alice。

</details>

## Activity 2：Modular Arithmetic Drills

Show your working. Write your final answer as an integer in the range $0 \dots n-1$.

- **(a)** $17 \bmod 5$
- **(b)** $-3 \bmod 7$
- **(c)** $\varphi(11)$
- **(d)** $\varphi(15)$
- **(e)** $3^5 \bmod 7$ _(Hint: Reduce as you go. Do not compute $243$ first if you can avoid it.)_
- **(f)** The inverse of $3$ modulo $40$ _(Hint: Find $b$ with $3b \equiv 1 \pmod{40}$.)_
- **Link to RSA**: In (f), if $e = 3$ and $\varphi(n) = 40$, what is the RSA private exponent $d$?

<details>
<summary>参考解答</summary>

- **(a)** $17 = 3 \times 5 + 2 \implies \mathbf{2}$
- **(b)** $-3 + 7 = 4 \implies \mathbf{4}$
- **(c)** $11$ 为质数，$\varphi(11) = 11 - 1 = \mathbf{10}$
- **(d)** $15 = 3 \times 5$，$\varphi(15) = (3 - 1)(5 - 1) = 2 \times 4 = \mathbf{8}$
- **(e)** 逐步降幂：
  $$3^2 = 9 \equiv 2 \pmod 7,\quad 3^4 = (3^2)^2 \equiv 2^2 = 4 \pmod 7,\quad 3^5 = 3^4 \cdot 3 \equiv 4 \times 3 = 12 \equiv \mathbf{5} \pmod 7$$
- **(f)** 求 $3b \equiv 1 \pmod{40}$：
  试算 $40k + 1$ 能否被 $3$ 整除：$k=1 \Rightarrow 41$（不行）；$k=2 \Rightarrow 81 = 3 \times 27$，故 $b = \mathbf{27}$。（验算：$3 \times 27 = 81 = 2 \times 40 + 1 \equiv 1 \pmod{40}$。）
- **Link to RSA**：私钥指数 $d = e^{-1} \bmod \varphi(n) = \mathbf{27}$。

</details>

## Activity 3：RSA by Hand

**Scenario**: You have chosen primes $p = 5$, $q = 11$, and public exponent $e = 3$.

**(a)** Compute $n$ and $\varphi(n)$.

<details>
<summary>参考解答</summary>

$n = p \cdot q = 5 \times 11 = \mathbf{55}$；$\varphi(n) = (p-1)(q-1) = 4 \times 10 = \mathbf{40}$。

</details>

**(b)** Compute the private exponent $d$.

<details>
<summary>参考解答</summary>

$d = e^{-1} \bmod \varphi(n) = 3^{-1} \bmod 40 = \mathbf{27}$（同 Activity 2(f)）。

</details>

**(c)** State the public key and the private key.

<details>
<summary>参考解答</summary>

- **Public key**: $(e, n) = \mathbf{(3, 55)}$
- **Private key**: $(d, n) = \mathbf{(27, 55)}$

</details>

**(d)** Encrypt the message $M = 7$.

<details>
<summary>参考解答</summary>

$$C = M^e \bmod n = 7^3 \bmod 55 = 343 \bmod 55$$

因 $55 \times 6 = 330$，故 $C = 343 - 330 = \mathbf{13}$。

</details>

**(e)** Verify that decryption recovers $7$ using square-and-multiply.

<details>
<summary>参考解答</summary>

解密验证 $M = C^d \bmod n = 13^{27} \bmod 55$，将指数拆为二进制：$27 = (11011)_2 = 16 + 8 + 2 + 1$。

逐步平方取模：
- $13^1 \equiv 13 \pmod{55}$
- $13^2 = 169 = 3 \times 55 + 4 \equiv 4 \pmod{55}$
- $13^4 \equiv 4^2 = 16 \pmod{55}$
- $13^8 \equiv 16^2 = 256 = 4 \times 55 + 36 \equiv 36 \pmod{55}$
- $13^{16} \equiv 36^2 = 1296 = 23 \times 55 + 31 \equiv 31 \pmod{55}$

连乘并随时取模：

$$13^{27} \equiv 13^{16} \cdot 13^8 \cdot 13^2 \cdot 13^1 \equiv (31 \times 36) \times (4 \times 13) \pmod{55}$$

- $31 \times 36 = 1116 = 20 \times 55 + 16 \equiv 16 \pmod{55}$
- $4 \times 13 = 52 \equiv -3 \pmod{55}$
- $16 \times (-3) = -48 \equiv \mathbf{7} \pmod{55}$，成功恢复明文 $M = 7$。

</details>

**Reflection**: Why is this key pair completely insecure? What would an attacker need to do to find $d$ from the public key alone?

<details>
<summary>参考解答</summary>

- **为何完全不安全**：模数 $n = 55$ 极小，攻击者瞬间即可将其因式分解为 $5 \times 11$；进而算出 $\varphi(n) = (5-1)(11-1) = 40$，再用扩展欧几里得算法求 $d = e^{-1} \bmod 40 = 27$。
- 此外，未加随机填充（如 OAEP）的教科书 RSA 属于确定性加密，对小消息空间也容易遭受字典/穷举攻击。

</details>

## Activity 5：Diffie–Hellman by Hand

**Scenario**: Alice and Bob use Diffie–Hellman with public parameters $q = 23$ (prime) and $\alpha = 5$ (primitive root of $23$). Alice picks $X_A = 6$, and Bob picks $X_B = 15$.

**(a)** Compute $Y_A = 5^6 \bmod 23$.

<details>
<summary>参考解答</summary>

先算 2 的幂次：$5^1 \equiv 5$，$5^2 = 25 \equiv 2$，$5^4 \equiv 4 \pmod{23}$。

$$Y_A = 5^6 = 5^4 \cdot 5^2 \equiv 4 \times 2 = \mathbf{8} \pmod{23}$$

</details>

**(b)** Compute $Y_B = 5^{15} \bmod 23$.

<details>
<summary>参考解答</summary>

$5^8 \equiv 4^2 = 16 \pmod{23}$，且 $15 = 8 + 4 + 2 + 1$：

$$Y_B = 5^{15} \equiv 16 \times 4 \times 2 \times 5 = 64 \times 10 \equiv 18 \times 10 = 180 = 7 \times 23 + 19 \equiv \mathbf{19} \pmod{23}$$

</details>

**(c)** As Alice, compute $K = Y_B^6 \bmod 23$. As Bob, compute $K = Y_A^{15} \bmod 23$.

<details>
<summary>参考解答</summary>

- **Alice 计算 $K = 19^6 \bmod 23$**：
  - $19^1 \equiv 19 \equiv -4 \pmod{23}$
  - $19^2 \equiv (-4)^2 = 16 \pmod{23}$
  - $19^4 \equiv 16^2 = 256 = 11 \times 23 + 3 \equiv 3 \pmod{23}$
  - $K = 19^6 = 19^4 \cdot 19^2 \equiv 3 \times 16 = 48 = 2 \times 23 + 2 \equiv \mathbf{2} \pmod{23}$
- **Bob 计算 $K = 8^{15} \bmod 23$**：
  - $8^1 \equiv 8$，$8^2 = 64 \equiv 18 \equiv -5$，$8^4 \equiv 25 \equiv 2$，$8^8 \equiv 4 \pmod{23}$
  - $K = 8^{15} = 8^8 \cdot 8^4 \cdot 8^2 \cdot 8^1 \equiv 4 \times 2 \times 18 \times 8 = 64 \times 18 \equiv 18 \times 18 \equiv (-5)^2 = 25 \equiv \mathbf{2} \pmod{23}$

双方一致得到共享密钥 $K = \mathbf{2}$。

</details>

**(d)** List everything an eavesdropper has seen. What would they have to compute to find $K$?

<details>
<summary>参考解答</summary>

- **窃听者可见的全部值**：公共参数 $q = 23, \alpha = 5$，以及在信道上传输的公开值 $Y_A = 8, Y_B = 19$。（私钥 $X_A, X_B$ 从未在线路上传输。）
- **求 $K$ 所需计算**：窃听者需要求解 **离散对数问题 (Discrete Logarithm Problem, DLP)**（由 $5^{X_A} \equiv 8 \pmod{23}$ 求出 $X_A$，或由 $5^{X_B} \equiv 19 \pmod{23}$ 求出 $X_B$），再计算 $K = Y_B^{X_A} \bmod 23$（更一般地说，求解计算性 Diffie–Hellman 问题 CDHP）。

</details>

**Reflection**: Diffie–Hellman gives Alice and Bob a shared key, but how does Alice know that $Y_B$ really came from Bob? Name the attack this allows.

<details>
<summary>参考解答</summary>

- 纯 Diffie–Hellman _不提供身份认证_，Alice 无法确认收到的 $Y_B$ 真的来自 Bob。
- 这允许 **中间人攻击 (Man-in-the-Middle, MitM)**：攻击者 Darth 拦截双方的公开值，分别与 Alice 和 Bob 建立两把独立的共享密钥 $K_1, K_2$，从而解密、篡改并转发全部通信。防御方法是在交换公钥时结合数字签名与证书（如 TLS 中的 `CertificateVerify`）。

</details>

## Activity 6：Which Mechanism, and Whose Key?

**Task**: For each situation, choose the mechanism (`MAC`, `Signature`, or `Other`) and name the exact key used to **CREATE** it and to **CHECK** (or decrypt) it. Read carefully: one situation may need neither, one may need two mechanisms, and one may need a key that is not on the list.

_Available keys_: `Alice's public` · `Alice's private` · `Bob's public` · `Bob's private` · `a key Alice and Bob share`

- **(a)** Alice sends Bob a contract. If a dispute reaches court, a judge must be able to confirm Alice signed it.
- **(b)** Two servers in the same data centre already share a key. They need to detect corruption on a fast internal link.
- **(c)** Alice publishes a software update. Ten thousand devices, none of which she has ever met, must confirm it came from her.
- **(d)** Alice sends Bob a message that nobody else may read.
- **(e)** Alice sends Bob a message that nobody else may read, AND that Bob can later prove came from Alice.
- **(f)** A certificate authority (CA) states that a given public key belongs to `bank.com`.
- **Reflection**: Why is a MAC unsuitable whenever a third party has to be convinced?

<details>
<summary>参考解答</summary>

| 小题 | 机制 | 生成 / 加密密钥 (CREATE) | 验证 / 解密密钥 (CHECK) | 理由 |
| :---: | :--- | :--- | :--- | :--- |
| **(a)** | **Signature** | `Alice's private` | `Alice's public` | 法官（第三方）需验证不可否认性；只有 Alice 拥有其私钥，无法事后抵赖。 |
| **(b)** | **MAC**（如 HMAC） | `Shared key` | `Shared key` | 双方已共享密钥且追求高速内部链路完整性检测，无需向第三方证明，对称 MAC 远快于签名。 |
| **(c)** | **Signature** | `Alice's private` | `Alice's public` | 一对多公开验证，一万台未知设备只需内置或获取 Alice 的公钥即可验签，无需维护一万把共享密钥。 |
| **(d)** | **Other：Encryption**（公钥加密或混合加密） | `Bob's public` | `Bob's private` | **陷阱题**：MAC 与 Signature 都只管完整/认证而不管机密性；保密传输必须使用加密（用 Bob 公钥加密，Bob 私钥解密）。 |
| **(e)** | **Signature + Encryption**（双机制） | 签名用 `Alice's private`；加密用 `Bob's public` | 解密用 `Bob's private`；验签用 `Alice's public` | 同时需要机密性（仅 Bob 可读）与不可否认性（Bob 可向他人证明来自 Alice），因此必须同时做签名与加密。 |
| **(f)** | **Signature**（数字证书） | **CA's private key**（不在给定列表中！） | **CA's public key**（信任库中预置） | 证书本质是 CA 对 `(bank.com, public key, ...)` 的数字签名，使用的是 CA 自己的密钥对而非 Alice/Bob 的密钥。 |

**Reflection**：
- MAC 使用的是双方共享的同一把对称密钥，**收发双方都有能力生成完全相同的有效标签**。如果 Bob 拿着消息和 MAC 去找法官，Alice 可以声称“那是 Bob 自己用共享密钥伪造的”，法官无法分辨究竟是谁生成的——因此 MAC 无法提供 **不可否认性 (Non-repudiation)**。

</details>

## Activity 7：Sign and Verify by Hand

**Scenario**: Alice wants to sign a document using the RSA key pair from Activity 3: $n = 55$, public exponent $e = 3$, private exponent $d = 27$. The document has already been hashed, and the message digest is $H = 7$.

**(a)** Compute Alice's signature $S = H^d \bmod n = 7^{27} \bmod 55$. _(Hint: $27 = (11011)_2 = 16 + 8 + 2 + 1$.)_

<details>
<summary>参考解答</summary>

- $7^1 \equiv 7 \pmod{55}$
- $7^2 = 49 \equiv -6 \pmod{55}$
- $7^4 \equiv (-6)^2 = 36 \pmod{55}$
- $7^8 \equiv 36^2 = 1296 = 23 \times 55 + 31 \equiv 31 \pmod{55}$
- $7^{16} \equiv 31^2 = 961 = 17 \times 55 + 26 \equiv 26 \pmod{55}$

连乘：

$$S \equiv 7^{16} \cdot 7^8 \cdot 7^2 \cdot 7^1 \equiv (26 \times 31) \times (49 \times 7) \pmod{55}$$

- $26 \times 31 = 806 = 14 \times 55 + 36 \equiv 36 \pmod{55}$
- $49 \times 7 \equiv (-6) \times 7 = -42 \equiv 13 \pmod{55}$
- $36 \times 13 = 468 = 8 \times 55 + 28 \equiv \mathbf{28} \pmod{55}$

因此签名 $S = \mathbf{28}$。

</details>

**(b)** Verify it as Bob would: compute $S^e \bmod n = S^3 \bmod 55$.

<details>
<summary>参考解答</summary>

$$S^3 \bmod 55 = 28^3 \bmod 55$$

分步降模：$28^2 = 784 = 14 \times 55 + 14 \equiv 14 \pmod{55}$，再乘 $28$：$14 \times 28 = 392 = 7 \times 55 + 7 \equiv \mathbf{7} \pmod{55}$。结果等于文档摘要 $H = 7$，**签名有效**。

</details>

**(c)** An attacker changes the signature from $S$ to $S + 1$ and resends it. Verify the forged value and state what Bob concludes.

<details>
<summary>参考解答</summary>

攻击者篡改为 $S' = S + 1 = 29$：

$$29^2 = 841 = 15 \times 55 + 16 \equiv 16 \pmod{55},\quad 29^3 \equiv 16 \times 29 = 464 = 8 \times 55 + 24 \equiv \mathbf{24} \pmod{55}$$

因 $24 \neq 7$，Bob 立即判定 **签名无效 (数据或签名被篡改/伪造)，拒绝接受**。

</details>

**(d)** Bob wants to be sure Alice cannot deny signing. Which single fact makes that possible?

<details>
<summary>参考解答</summary>

**只有 Alice 持有对应的私钥 $d$**，在不知道 $d$ 的前提下，任何其他人都无法构造出满足 $S^e \equiv H \pmod n$ 的合法签名 $S$。

</details>

**Reflection**: Compare with Activity 3. Which key did Alice use there, and which does she use here? Why is the order reversed?

<details>
<summary>参考解答</summary>

- 在 Activity 3（**加密**）中，发送方用 _接收方的公钥_ 加密、接收方用 _接收方的私钥_ 解密，目标是 _仅接收方一人可读（机密性）_；
- 在 Activity 7（**签名**）中，发送方 Alice 用 _自己的私钥_ 签名、任何人用 _Alice 的公钥_ 验签，目标是 _仅 Alice 一人可生成、所有人可公开验证（真实性与不可否认性）_。目标不同，因此公私钥的先后顺序完全相反。

</details>
