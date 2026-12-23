---
title: 高级加密标准 (AES)
description: Lec.5 — The Advanced Encryption Standard
sidebar:
  order: 4
card-bg: ../assets/covers/chap4.svg
---

## 为什么放弃 Feistel：SPN 与基本参数

AES 并没有沿用 DES 的 Feistel 网络，而是采用了 **替换-置换网络 (Substitution–Permutation Network, SPN)**。

- Feistel 每一轮只处理 _半个分组_，另一半原封不动；AES 每一轮把 _整个分组的全部 16 个字节_ 一起做替换、移位、列混合和轮密钥加。
- 收益很明显：扩散速度快得多——AES 仅仅跑完 _两轮_，就能让每个输出字节依赖全部 16 个输入字节（DES 大约需要 8 轮）。
- 代价也很明确：不再享受“加解密共用同一套电路”的福利。每一项变换都必须可逆，且必须单独实现一套逆密码（`InvSubBytes`、`InvShiftRows`、`InvMixColumns`）。

| 参数 | AES-128 | AES-192 | AES-256 |
| :--- | :--- | :--- | :--- |
| 密钥长度（bit / byte / word） | `128 / 16 / 4` | `192 / 24 / 6` | `256 / 32 / 8` |
| 分组大小（bit / byte / word） | `128 / 16 / 4` | `128 / 16 / 4` | `128 / 16 / 4` |
| 轮数 $N_r$ | `10` | `12` | `14` |
| 扩展密钥长度（word / byte） | `44 / 176` | `52 / 208` | `60 / 240` |

:::note
AES 的分组大小 _永远是 `128 bit`_。所谓 AES-128 / AES-192 / AES-256 指的是密钥长度与对应轮数，不是分组长度。扩展密钥字数恒为 $4 \times (N_r + 1)$，因为第 1 轮开始前要先做一次初始轮密钥加，之后每轮末尾各加一次。
:::

## 状态矩阵与加密总体结构

### 列优先的 4×4 状态矩阵

AES 的全部操作都作用在一个 $4 \times 4$ 的字节矩阵上，称为 **状态 (State)**。16 字节输入 `in[0..15]` 填进状态矩阵时遵循 _列优先 (Column-Major)_ 顺序：前四个字节纵向填满第 0 列，接下来四个填满第 1 列，形式化地写就是 $s_{r, c} = \mathrm{in}[r + 4c]$。密钥也按完全相同的方式排成 $4 \times 4$ 矩阵，它的四列就是扩展密钥的前四个字 `w0` 到 `w3`。

![AES 128-bit 状态矩阵的列优先排列方式](./chap4.assets/aes-state-layout.png)

:::warning
按行从左到右填矩阵是最符合人类直觉的写法，也是考试手算 AES 最高频的翻车点。状态矩阵填错之后，后面的 `ShiftRows` 和 `MixColumns` 每一步算术看起来都正常，结果却全错。
:::

### AES-128 的整体结构

```mermaid
flowchart TD
    P["Plaintext (128 bits)"]
    R0["Initial AddRoundKey (w0–w3)"]
    R1["Rounds 1 to 9: SubBytes → ShiftRows → MixColumns → AddRoundKey"]
    R10["Round 10: SubBytes → ShiftRows → AddRoundKey (no MixColumns)"]
    C["Ciphertext (128 bits)"]

    P --> R0 --> R1 --> R10 --> C
```

整条加密流水线有三处关键结构：

1. _开跑前先做一次 `AddRoundKey`_（用 `w0–w3`）：否则第 1 轮开头的所有变换都与密钥无关，任何人拿到明文都能直接算过去。
2. _第 1–9 轮是完整轮_：依次执行 `SubBytes` $\to$ `ShiftRows` $\to$ `MixColumns` $\to$ `AddRoundKey`。
3. _第 10 轮（末轮）省去 `MixColumns`_：只做 `SubBytes` $\to$ `ShiftRows` $\to$ `AddRoundKey`。末轮去掉 `MixColumns` 不会损失任何安全性——`MixColumns` 是公开、固定且与密钥无关的可逆线性变换，放在最后面攻击者拿到密文直接就能逆掉；省去它反而让加密和解密结构更对称。

这四个变换恰好完整对应香农的配方：

- `SubBytes`：_混淆_（AES 里唯一的非线性步骤）；
- `ShiftRows`：_扩散_（把字节挪到不同列）；
- `MixColumns`：_扩散_（在每一列内部把四个字节充分混合）；
- `AddRoundKey`：_引入密钥_（逐位异或）。

## 四步轮变换详解

### 字节替换 (SubBytes)

对状态矩阵里的 16 个字节各自独立查同一张 $16 \times 16$ 的固定 **S 盒 (S-box)**：高 4 位作行号、低 4 位作列号（比如字节 `95` 直接查 `S-box[9][5] = 2A`，无需计算）。

与 DES 曾被怀疑藏后门的秘密 S 盒不同，AES 的 S 盒完全由公开公式生成：先在有限域 $\mathrm{GF}(2^8)$ 中求乘法逆元（提供非线性），再做一次固定的仿射变换（消除不动点与代数简单性）。

它是整个 AES 里 _唯一的非线性步骤_。`ShiftRows` 是置换、`MixColumns` 是线性映射、`AddRoundKey` 是异或——如果拿掉 `SubBytes`，不管跑多少轮，整个 AES 都会坍塌成一组可直接求解的线性方程。

### 行移位 (ShiftRows)

![AES ShiftRows 行循环左移示意图](./chap4.assets/aes-shiftrows.png)

第 $r$ 行循环左移 $r$ 个字节：第 0 行不动，第 1 行左移 1 字节，第 2 行左移 2 字节，第 3 行左移 3 字节。只改位置，不改字节值。

看起来很不起眼，但少了它会酿成灾难：`MixColumns` 只在 _同一列内部_ 混合字节，从不跨列搬运数据。如果去掉 `ShiftRows`，四列之间永远老死不相往来，AES 直接退化成四个互不相干的 32-bit 独立密码。正是 `ShiftRows` 与 `MixColumns` 交替配合，才让单个字节的变化在两轮之内完成全扩散（`1 byte -> 4 bytes -> 16 bytes`）。

<details>
<summary>课堂练习 1 & 2：手算完整状态构造、SubBytes 与 ShiftRows</summary>

给定明文 `32 43 F6 A8 88 5A 30 8D 31 31 98 A2 E0 37 07 34` 与密钥 `2B 7E 15 16 28 AE D2 A6 AB F7 15 88 09 CF 4F 3C`（FIPS 197 Appendix B 标准算例）。

1. 按列优先写出明文状态矩阵与密钥矩阵，并做初始 `AddRoundKey`（结果已给出第一轮输入状态如下）：
   ```text
   19  A0  9A  E9
   3D  F4  C6  F8
   E3  E2  8D  48
   BE  2B  2A  08
   ```
2. 查表执行 `SubBytes`（已知：`S(19)=D4, S(3D)=27, S(E3)=11, S(BE)=AE, S(A0)=E0, S(F4)=BF, S(E2)=98, S(2B)=F1, S(9A)=B8, S(C6)=B4, S(8D)=5D, S(2A)=E5, S(E9)=1E, S(F8)=41, S(48)=52, S(08)=30`）。
3. 执行 `ShiftRows`，并回答：这两步之后，哪个位置上的字节 _既没换行也没换列_？

<details>
<summary>参考解答</summary>

1. 初始明文矩阵第 0 行应为 `32 88 31 E0`（若你写成 `32 43 F6 A8`，说明按行填错了）。
2. `SubBytes` 结果：
   ```text
   D4  E0  B8  1E
   27  BF  B4  41
   11  98  5D  52
   AE  F1  E5  30
   ```
3. `ShiftRows` 结果（第 0 行不动，第 1/2/3 行分别循环左移 1/2/3 字节）：
   ```text
   D4  E0  B8  1E
   BF  B4  41  27
   5D  52  11  98
   30  AE  F1  E5
   ```
   只有左上角 $s_{0,0}$ 原地没动（值变了，但位置没变）。记住一条自检习惯：_替换改值不改位置，置换改位置不改值_。

</details>

</details>

### 列混合 (MixColumns) 与 GF(2⁸) 算术

把状态矩阵的每一列看作一个 4 字节列向量，左乘一个固定的 $4 \times 4$ 矩阵，所有运算都在有限域 **$\mathrm{GF}(2^8)$** 上进行：

$$
\begin{pmatrix} s'_0 \\ s'_1 \\ s'_2 \\ s'_3 \end{pmatrix} =
\begin{pmatrix}
02 & 03 & 01 & 01 \\
01 & 02 & 03 & 01 \\
01 & 01 & 02 & 03 \\
03 & 01 & 01 & 02
\end{pmatrix}
\begin{pmatrix} s_0 \\ s_1 \\ s_2 \\ s_3 \end{pmatrix}
$$

按行展开即为：

$$
\begin{aligned}
s'_0 &= 02 \cdot s_0 \oplus 03 \cdot s_1 \oplus s_2 \oplus s_3 \\
s'_1 &= s_0 \oplus 02 \cdot s_1 \oplus 03 \cdot s_2 \oplus s_3 \\
s'_2 &= s_0 \oplus s_1 \oplus 02 \cdot s_2 \oplus 03 \cdot s_3 \\
s'_3 &= 03 \cdot s_0 \oplus s_1 \oplus s_2 \oplus 02 \cdot s_3
\end{aligned}
$$

矩阵系数只取 `01`、`02`、`03` 是刻意压低实现代价的结果（`01` 保持不变、`02` 只需一次倍乘、`03` 等于倍乘后异或自身），同时保证 _任意 1 字节输入变化都会扩散到整列全部 4 个输出字节_；与 `ShiftRows` 跨列搬运配合，两轮即可达成全状态完全扩散。

手算 `MixColumns` 不需要背有限域抽象代数，记住三条实操规则就够了：

1. _加法就是异或（无进位）_：加减法完全一样，例如 `57 ⊕ 83 = D4`。
2. _乘以 `02`（翻倍）_：左移 1 位；如果溢出的最高位是 `1`，再把结果异或 `1B`（来自定义该域的不可约多项式 $x^8 + x^4 + x^3 + x + 1$）。
   - 例：`2 · 57 = AE`（最高位为 `0`，不溢出）；
   - 例：`2 · D4 = B3`（`D4 = 1101 0100`，最高位为 `1`，左移得 `A8`，再异或 `1B` 得 `B3`）。
3. _乘以 `03`_：利用 $3 = 2 \oplus 1$，即 `3 · a = (2 · a) ⊕ a`。

矩阵里只用了 `01`、`02`、`03` 三个极小系数，既让软硬件实现极快，又保证了改变一列中任意 1 个输入字节，该列的 _全部 4 个输出字节_ 都会变化。

<details>
<summary>课堂练习 3：手算第 0 列 MixColumns</summary>

取上题 `ShiftRows` 输出的第 0 列：`s0 = D4, s1 = BF, s2 = 5D, s3 = 30`。已知翻倍与三倍表：

| 字节 $a$ | $2 \cdot a$ | $3 \cdot a$ |
| :--- | :--- | :--- |
| `D4` | `B3` | `67` |
| `BF` | `65` | `DA` |
| `5D` | `BA` | `E7` |
| `30` | `60` | `50` |

计算 $s'_0, s'_1, s'_2, s'_3$；若把 $s_0$ 从 `D4` 改成 `D5`，四个输出字节里有几个会变？

<details>
<summary>参考解答</summary>

- $s'_0 = \text{B3} \oplus \text{DA} \oplus \text{5D} \oplus \text{30} = \text{04}$
- $s'_1 = \text{D4} \oplus \text{65} \oplus \text{E7} \oplus \text{30} = \text{66}$
- $s'_2 = \text{D4} \oplus \text{BF} \oplus \text{BA} \oplus \text{50} = \text{81}$
- $s'_3 = \text{67} \oplus \text{BF} \oplus \text{5D} \oplus \text{60} = \text{E5}$

因为 $s_0$ 出现在全部四条方程里，改动 $s_0$ 会导致 _全部 4 个输出字节_ 一起改变；接着下一轮的 `ShiftRows` 把这 4 个字节撒到 4 个不同的列里，再经一次 `MixColumns` 就波及全部 16 字节——两轮实现全雪崩。

</details>

</details>

### 轮密钥加 (AddRoundKey)

![AES AddRoundKey 状态与轮密钥异或](./chap4.assets/aes-addroundkey.png)

把当前 128-bit 状态与当轮 128-bit 轮密钥逐位异或。它是 AES 里最简单（单条指令、自反可逆）却不可或缺的一步：前三步不含任何密钥，攻击者自己就能逆掉；而 `AddRoundKey` 单独拿出来不过是个循环密钥的维尔南密码。_单独看四个步骤全都是废的，把它们交替套在一起跑十轮，就成了至今无人能破的 AES_。

## 密钥扩展、逆密码与安全性

### 密钥扩展 (Key Expansion)

AES-128 把 16 字节主密钥拆成 4 个 4 字节字 `w0..w3`，递推扩展成 `44` 个字（11 轮轮密钥）：

$$
w_i = \begin{cases}
w_{i-4} \oplus g(w_{i-1}), & i \equiv 0 \pmod{4} \\
w_{i-4} \oplus w_{i-1}, & \text{otherwise}
\end{cases}
$$

每逢 4 的倍数就多套一层非线性函数 `g()`，包含三步：

1. `RotWord`：将 4 字节循环左移 1 字节；
2. `SubWord`：对每个字节过一遍 S 盒（引入非线性）；
3. 异或轮常量 `Rcon[j]`（只作用在最高字节，打破各轮对称性）。

如果没有 `g()`，整个密钥扩展就是纯线性的，一旦泄露任意一把轮密钥就能反推出主密钥和其他所有轮密钥。

### 逆密码与性能权衡

放弃 Feistel 的直接代价就是解密必须逐一求逆，并把轮密钥反序输入：

| 加密步骤 | 解密逆步骤 | 说明 |
| :--- | :--- | :--- |
| `SubBytes` | `InvSubBytes` | 查逆 S 盒表 |
| `ShiftRows` | `InvShiftRows` | 第 $r$ 行循环 _右移_ $r$ 字节 |
| `MixColumns` | `InvMixColumns` | 乘逆矩阵，系数为 `0E, 0B, 0D, 09`，计算开销明显高于 `01, 02, 03` |
| `AddRoundKey` | `AddRoundKey` | 异或自反，无需单独逆函数 |

因此 AES _解密比加密慢_——这是刻意为之的工程取舍，因为像 CTR、GCM 这类现代工作模式在加密和解密两个方向上 _都只调用 AES 加密函数_，根本用不到逆密码。现代 CPU 还内置了 **AES-NI** 硬件指令集，不仅快一个数量级，还恒定时间执行，顺手消灭了查表实现里的缓存时序侧信道。

<details>
<summary>课堂练习 4：辨析关于 AES 的四个常见误解</summary>

判断正误并说明理由：

- A：“末轮省掉 `MixColumns` 等于白送攻击者一轮，是个安全漏洞。”
- B：“AES-256 密钥长度翻倍，所以比 AES-128 安全两倍。”
- C：“S 盒是公开固定表，攻击者直接查逆 S 盒就能解开加密。”
- D：“`ShiftRows` 只挪字节不改值，删掉它影响不大。”
- 追问：既然 AES-256 密钥已经很长、暴力破解早就没戏了，为什么还要把轮数从 10 轮加到 14 轮？

<details>
<summary>参考解答</summary>

- A：_错_。`MixColumns` 公开且不含密钥，放在最后面攻击者可直接逆掉，省去它零损失。
- B：_错_。密钥空间是从 $2^{128}$ 涨到 $2^{256}$，是 _$2^{128}$ 倍_ 而不是两倍；且两者都早已远超暴力破解极限。
- C：_错_。虽然能逆 `SubBytes`/`ShiftRows`/`MixColumns`，但每轮之间夹着 `AddRoundKey`，不知道密钥就过不去。
- D：_错（致命）_。删掉 `ShiftRows` 后四列完全隔离，AES 退化成四个独立的 32-bit 密码。
- 追问：轮数不是用来防暴力破解的，而是用来 _抗密码分析_（尤其是针对更长密钥扩展产生的相关密钥攻击），必须保证最强密码分析攻击的代价始终高于暴力破解上限。

</details>

</details>

:::tip
AES 只负责把 _单个 128-bit 分组_ 变成另一个 128-bit 分组。现实里的消息动辄几 MB，如何通过工作模式安全加密多块数据、校验完整性并管好随机数与密钥，才是工程实践中最容易翻车的环节。
:::
