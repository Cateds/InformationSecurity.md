---
title: 公钥密码学：RSA、Diffie–Hellman 与混合加密
description: Lec.7 — Public-Key Cryptography
sidebar:
  order: 6
card-bg: ../assets/covers/chap6.svg
---

## 核心思想：一把钥匙变两把

对称密码在工程里留下了两个靠自身永远绕不开的死结：

- **密钥分发 (Key Distribution)**：双方必须先共享密钥才能建安全信道，可安全传密钥又需要安全信道——对称密钥层级只是把问题往上推了一层，并没有消除它。
- **数字签名 (Digital Signature)**：MAC 依赖双方共享的密钥，因此收发双方都能伪造合法标签，无法向第三方证明到底是谁发的（缺少 _不可否认性_）。

**公钥密码学 (Public-Key Cryptography)**（又称 **非对称密码 (Asymmetric Cryptography)**）的破局点非常简单：每个用户不再持有单把密钥，而是生成一对数学上紧密关联的 **密钥对 (Key Pair)**：

- **公钥 (Public Key)**：大大方方公开在网站、目录或证书里，任何人（包括攻击者）都可以拿到。
- **私钥 (Private Key)**：只保存在持有者本机，绝不传输，且在计算上无法从公钥反推出来。

这背后的数学基石是 **带陷门的单向函数 (One-Way Function with a Trapdoor)**：正向计算极快（例如把两个大素数相乘），反向求逆极难（分解大合数），唯独掌握 _陷门_（私钥）的人可以轻松逆转。

:::note
公钥密码并不是“比对称密码更安全”的升级版，也不用来替代对称密码——它解决的是完全不同的问题（密钥分发与身份认证），而且计算开销比对称密码高几个数量级。
:::

### 机密性模式 vs 认证模式

同一对密钥，反着用就能得到两种截然相反的安全属性：

| 模式 | 发送方使用 | 接收方使用 | 提供属性 | 不提供属性 |
| :--- | :--- | :--- | :--- | :--- |
| **机密性模式 (Confidentiality Mode)** | _Bob 的公钥_ 加密 | _Bob 的私钥_ 解密 | 机密性（仅 Bob 可读） | 不证明发件人身份（任何人都能拿 Bob 公钥加密） |
| **认证模式 (Authentication Mode)** | _Alice 的私钥_ 签名 | _Alice 的公钥_ 验证 | 真实性与不可否认性（仅 Alice 能签出） | _完全没有机密性_（全世界都能用 Alice 公钥解开） |

判断该用哪把钥匙只有一条万能口诀：_只想让某一个人读懂，用对方的公钥；想让所有人验证确实是你发的，用自己的私钥_。

实际通信里往往两步连用：先用发件人私钥签名，再用收件人公钥加密，同时拿到机密性、真实性与不可否认性。

<details>
<summary>课堂练习 1：该用谁的哪把密钥？</summary>

可选密钥：Alice 公钥、Alice 私钥、Bob 公钥、Bob 私钥。判断下列场景应选哪把：

1. Alice 给 Bob 发一条只有 Bob 能读的消息，加密用哪把？
2. Bob 收到后解密用哪把？
3. Alice 发布公开声明并证明出自自己之手，签名用哪把？
4. 陌生人验证这份声明确实来自 Alice，验证用哪把？
5. Bob 回复 Alice 且只允许 Alice 读，加密用哪把？
6. 这四把钥匙里哪几把 _绝对不能离开持有者机器_？
7. 场景 3 中，任何人读这份声明需要 Alice 授权吗？为什么这反而是优点？

<details>
<summary>参考解答</summary>

1. _Bob 的公钥_（只有 Bob 有配对私钥能解）。
2. _Bob 的私钥_。
3. _Alice 的私钥_（只有她能签出合法签名）。
4. _Alice 的公钥_。
5. _Alice 的公钥_（同场景 1，角色互换）。
6. _Alice 的私钥和 Bob 的私钥_。私钥一旦外泄就不再私密，整对密钥必须作废更换。
7. 不需要。认证模式不提供机密性，这并非缺陷而是设计目标——如果验证签名还要发件人点头，公开验签就失去意义了。

</details>

</details>

## 最小数学工具箱

理解 RSA 只需要三块数论积木：模运算、欧拉函数和欧拉定理。

### 模运算与快速模幂

**模运算 (Modular Arithmetic)** $a \bmod n$ 就是 $a$ 除以 $n$ 的余数，所有结果都落回 $0 \sim n-1$ 的“表盘”上（负数则不断加 $n$ 直到非负，例如 $-3 \bmod 7 = 4$）。最关键的性质是 _每一步加乘都可以随时取模_：

$$
(a \times b) \bmod n = \big((a \bmod n) \times (b \bmod n)\big) \bmod n
$$

这让大数幂运算成为可能。算 $7^4 \bmod 11$ 绝不需要先算出 $2401$，而是用 **平方-乘算法 (Square-and-Multiply)** 边平方边取模：

$$
7^2 = 49 \equiv 5 \pmod{11}, \qquad 7^4 \equiv 5^2 = 25 \equiv 3 \pmod{11}
$$

工程里几千比特的大数幂运算，靠的就是这个套路。

**模逆元 (Modular Inverse)** 则是模运算里的“倒数”：寻找 $b$ 使得 $a \times b \equiv 1 \pmod{n}$，记作 $b = a^{-1} \bmod n$。它存在的充要条件是 $a$ 与 $n$ 互素（$\gcd(a, n) = 1$），工程上由 **扩展欧几里得算法 (Extended Euclidean Algorithm)** 在毫秒内求得。

### 欧拉函数与欧拉定理

**欧拉函数 (Euler's Totient Function)** $\phi(n)$ 统计小于 $n$ 且与 $n$ 互素的正整数个数：

- 若 $p$ 是素数，则 $\phi(p) = p - 1$。
- 若 $n = p \times q$ 是两个不同素数的乘积，则：

$$
\phi(n) = (p - 1)(q - 1)
$$

这一行公式就是 RSA 陷门的全部秘密：知道 $p, q$ 的人一微秒就能算出 $\phi(n)$；只知道 $n$ 的人必须先分解 $n$。

**欧拉定理 (Euler's Theorem)** 指出，对任意与 $n$ 互素的整数 $a$：

$$
a^{\phi(n)} \equiv 1 \pmod{n}
$$

它保证了只要加密指数 $e$ 和解密指数 $d$ 满足 $e \times d \equiv 1 \pmod{\phi(n)}$，加完密再解密就一定能精确回到原文。

<details>
<summary>课堂练习 2：模运算速算热身</summary>

依次计算：(a) $17 \bmod 5$；(b) $-3 \bmod 7$；(c) $\phi(11)$；(d) $\phi(15)$；(e) $3^5 \bmod 7$；(f) $3$ 模 $40$ 的逆元。

<details>
<summary>参考解答</summary>

- (a) `2`（$17 = 3 \times 5 + 2$）。
- (b) `4`（$-3 + 7 = 4$）。
- (c) `10`（$11$ 为素数，$\phi(11) = 10$）。
- (d) `8`（$15 = 3 \times 5 \implies \phi(15) = 2 \times 4 = 8$）。
- (e) `5`（$3^2 \equiv 2$，$3^4 \equiv 4$，$3^5 \equiv 4 \times 3 = 12 \equiv 5$）。
- (f) `27`（$3 \times 27 = 81 = 2 \times 40 + 1$）。

</details>

</details>

## RSA

**RSA**（Rivest、Shamir、Adleman，1977）至今仍是部署最广泛的公钥算法。

### 密钥生成五步走

1. 秘密选取两个大素数 $p, q$（生成完即可安全销毁）。
2. 计算公开模数 $n = p \times q$。
3. 秘密计算 $\phi(n) = (p - 1)(q - 1)$。
4. 选取公钥指数 $e$，满足 $1 < e < \phi(n)$ 且 $\gcd(e, \phi(n)) = 1$（工程里常取 `65537`）。
5. 计算私钥指数 $d = e^{-1} \bmod \phi(n)$，使得 $e \times d \equiv 1 \pmod{\phi(n)}$。

最终产出：公钥 $\{e, n\}$，私钥 $\{d, n\}$。

### 加解密与正确性证明

对于明文整数 $M < n$：

$$
\text{加密: } C = M^e \bmod n, \qquad \text{解密: } M = C^d \bmod n
$$

因为 $e \times d \equiv 1 \pmod{\phi(n)}$，可写作 $e d = 1 + k \phi(n)$，代入欧拉定理一行即可证完：

$$
(M^e)^d = M^{ed} = M^{1 + k\phi(n)} = M \cdot \big(M^{\phi(n)}\big)^k \equiv M \cdot 1^k \equiv M \pmod{n}
$$

加解密形式完全对称，仅仅交换了指数 $e$ 和 $d$，这也是 RSA 可以直接反过来做数字签名的原因。

<details>
<summary>课堂练习 3：手算完整 RSA 密钥生成与加解密</summary>

取 $p = 5,\ q = 11,\ e = 3$。(a) 求 $n$ 与 $\phi(n)$；(b) 求私钥指数 $d$；(c) 写出公私钥对；(d) 加密明文 $M = 7$；(e) 用平方-乘算法验证解密能还原 $M = 7$。

<details>
<summary>参考解答</summary>

- (a) $n = 5 \times 11 = 55$，$\phi(n) = 4 \times 10 = 40$。
- (b) $d = 3^{-1} \bmod 40 = 27$（验证：$3 \times 27 = 81 \equiv 1 \pmod{40}$）。
- (c) 公钥 $\{3, 55\}$，私钥 $\{27, 55\}$。
- (d) 加密：$C = 7^3 \bmod 55 = 343 \bmod 55 = 13$（$343 = 6 \times 55 + 13$）。
- (e) 解密 $13^{27} \bmod 55$：将 $27$ 写成二进制 `11011`，从高位到低位逐比特“先平方，遇 `1` 再乘 `13`”：
  - `1`：$1^2 \times 13 = 13$
  - `1`：$13^2 = 169 \equiv 4 \pmod{55}$，$4 \times 13 = 52 \equiv -3 \pmod{55}$
  - `0`：$52^2 \equiv (-3)^2 = 9$
  - `1`：$9^2 = 81 \equiv 26$，$26 \times 13 = 338 = 6 \times 55 + 8 \equiv 8$
  - `1`：$8^2 = 64 \equiv 9$，$9 \times 13 = 117 = 2 \times 55 + 7 \equiv 7$
  - 成功还原 $M = 7$。

</details>

</details>

### 工程现实里的 RSA 坑

- _安全性依赖大整数分解_：至今 _没有人证明过_ 分解大数在数学上一定困难，RSA 属于计算安全（目前尚无经典多项式时间算法）。长度上 `1024-bit` 已不安全，`2048-bit` 是当前底线，长期保护建议 `3072-bit` 及以上。
- _教科书 RSA 是确定性的_：同一明文在同一公钥下永远算出相同密文——这正是 ECB 灾难的翻版。明文空间小时，攻击者直接把所有候选明文用公钥加密一遍就能撞出原文。工程上 _绝不能直接加密裸明文_，必须搭配随机填充方案（如 **OAEP**）。
- _速度慢且有侧信道风险_：2048-bit 模幂比 AES 慢约三个数量级，且指数的比特模式若影响执行时间会通过计时侧信道泄露私钥 $d$——必须使用成熟库的恒定时间实现与致盲技术（Blinding），绝不手搓。

## Diffie–Hellman 密钥交换

**Diffie–Hellman (DH)** 压根不是加密算法，而是一种 **密钥协商协议 (Key Agreement Protocol)**：它不加密任何业务数据，只负责让两个素未谋面的人在公开信道上算出同一把共享密钥。

### 调色直觉与离散对数难题

如果把公共参数想象成一桶公开的底色颜料，Alice 和 Bob 各自在家里偷偷混入自己的私密颜料，把混好的颜料公开交换，再把对方送来的混合液加上自己的私密颜料——因为混合满足交换律，两人最终得到 _完全相同的终极颜色_，而旁观者看着公共底色和两桶半成品，却很难把颜料重新分离出来。

翻译成模运算：双方预先公开一个大素数 $q$ 及其 **原根 (Primitive Root)** $\alpha$（保证 $\alpha^k \bmod q$ 遍历 $1 \sim q-1$ 所有值），随后按三步完成协商：

1. Alice 私密选 $X_A < q$，计算公开值 $Y_A = \alpha^{X_A} \bmod q$ 发给 Bob；
2. Bob 私密选 $X_B < q$，计算公开值 $Y_B = \alpha^{X_B} \bmod q$ 发给 Alice；
3. 双方各自用对方的公开值与自己的秘密算出同一个共享密钥（$X_A, X_B$ 始终不上线传输）：

$$
K = (Y_B)^{X_A} \bmod q = \alpha^{X_B X_A} \bmod q = (Y_A)^{X_B} \bmod q
$$

窃听者手握 $q, \alpha, \alpha^{X_A} \bmod q, \alpha^{X_B} \bmod q$，想算出 $K$ 就必须反解 $X_A$ 或 $X_B$——这就是著名的 **离散对数问题 (Discrete Logarithm Problem, DLP)**。$q$ 取 2048-bit 大素数时，正向算幂瞬间完成，反向求对数则遥不可及。

<details>
<summary>课堂练习 4：手算 Diffie–Hellman 密钥交换</summary>

公共参数 $q = 23,\ \alpha = 5$。Alice 私密选 $X_A = 6$，Bob 私密选 $X_B = 15$。计算公开值 $Y_A, Y_B$、共享密钥 $K$，并列出窃听者截获的全部信息。

<details>
<summary>参考解答</summary>

- Alice 公钥：$Y_A = 5^6 \bmod 23$。$5^2 = 25 \equiv 2$，$5^4 \equiv 4$，$5^6 \equiv 4 \times 2 = 8$。
- Bob 公钥：$Y_B = 5^{15} \bmod 23$。$5^8 \equiv 4^2 = 16$，$5^{15} = 5^8 \cdot 5^4 \cdot 5^2 \cdot 5 \equiv 16 \times 4 \times 2 \times 5 = 640 \equiv 19$。
- 共享密钥：
  - Alice 算 $K = Y_B^{X_A} \bmod 23 = 19^6 \bmod 23 \equiv (-4)^6 = 4096 \equiv 2$；
  - Bob 算 $K = Y_A^{X_B} \bmod 23 = 8^{15} \bmod 23 = 2$。
- 窃听者看到 $q = 23,\ \alpha = 5,\ Y_A = 8,\ Y_B = 19$，需解 $5^x \equiv 8 \pmod{23}$。

</details>

</details>

### 致命软肋：中间人攻击

未认证的 Diffie–Hellman 防得了被动窃听，却在主动攻击者面前一触即溃——这就是经典的 **中间人攻击 (Man-in-the-Middle Attack, MITM)**。

```mermaid
sequenceDiagram
    participant A as Alice
    participant D as Darth (中间人)
    participant B as Bob
    A->>D: Y_A (发给 Bob，被拦截)
    D->>B: Y_D1 (冒充 Alice)
    B->>D: Y_B (发给 Alice，被拦截)
    D->>A: Y_D2 (冒充 Bob)
    Note over A,D: 协商出密钥 K_1
    Note over D,B: 协商出密钥 K_2
    A->>D: E(K_1, M)
    Note over D: 解密偷看/篡改 M，再用 K_2 重加密
    D->>B: E(K_2, M')
```

Darth 坐在中间，分别和 Alice 协商出 $K_1$、和 Bob 协商出 $K_2$，全程解密重加密转发，双方毫无察觉。

根本原因在于 _DH 协议完全不验证身份_——收到的只是一串数字，Alice 根本无从分辨这串数字是 Bob 发的还是 Darth 冒充的。修复办法是用数字签名对交换的公钥背书，而这又进一步引出了公钥信任链（数字证书与 PKI）的问题：_如何确信用来验签的那把公钥真的属于对方？_

## 工程实践：椭圆曲线与混合加密

### 椭圆曲线密码 (ECC)

**椭圆曲线密码 (Elliptic Curve Cryptography, ECC)** 沿用完全相同的非对称思想（密钥协商 ECDH、数字签名 ECDSA），只是把底层代数结构从“整数模素数幂运算”换成了“椭圆曲线上的点加运算”。由于椭圆曲线离散对数问题比整数分解和普通离散对数难得多，同等安全强度下 ECC 密钥短了一个量级：

| 安全等级 | 对称密钥（AES） | RSA / DH 密钥长度 | ECC 密钥长度 |
| :--- | :--- | :--- | :--- |
| 当前足够（Adequate） | `128 bits` | `3072 bits` | `256 bits` |
| 长期安全（Long term） | `256 bits` | `15360 bits` | `512 bits` |

更短的密钥意味着更低的计算开销、更小的传输带宽和更省电的移动端/物联网芯片，因此现代新部署（包括 TLS 1.3）几乎全面倒向 ECC。

:::caution
_量子计算威胁_：一台足够大的实用量子计算机运行 Shor 算法，可以同时攻破 RSA、Diffie–Hellman 和 ECC（三者全靠量子算法能高效求解的数论问题），而对称密码（如 AES）受 Grover 算法影响小得多（密钥加倍即可抵御）。这也是 **后量子密码 (Post-Quantum Cryptography, PQC)** 正在加速标准化的原因。
:::

### 混合加密：现实里没人拿公钥加密业务数据

因为公钥运算比对称加密慢千倍左右，现实系统（如 HTTPS / TLS）清一色采用 **混合加密 (Hybrid Encryption)**：

1. 用公钥密码（ECDH 协商或 RSA 传输）只干一件事：安全建立一个短暂的共享秘密；
2. 通过密钥派生函数从共享秘密派生出读写两方向的对称会话密钥；
3. 后续成百上千兆的真实流量，全部交给 AES-GCM 或 ChaCha20-Poly1305 高速认证加密。

公钥负责 _解开密钥分发与身份认证的死结_，对称密码负责 _扛住全部数据吞吐_——分工明确，谁也不抢谁的活。
