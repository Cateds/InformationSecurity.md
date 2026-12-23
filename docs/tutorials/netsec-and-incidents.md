---
title: 网络准入、恶意软件与事件诊断
description: Network Access Control, 802.1X, Malware & Incident Diagnosis
sidebar:
  order: 4
card-bg: ../assets/covers/tut-netsec.svg
---

## 1. Activity A05 / A10：Evaluate Four Access Designs

**Task**: Four network access designs. For each one, name the **most serious weakness**, say what you would **change first**, and **rank the four designs from worst to least serious**.

| Design | Situation |
| :---: | :--- |
| **A** | A university library offers open wireless with no password. A captive portal asks users to accept terms before browsing. |
| **B** | A small company uses WPA2-Personal. All staff share one passphrase, printed on a card in the meeting room. It has not changed in four years. |
| **C** | A factory network uses 802.1X with EAP-TLS. Certificates were issued to every sensor at installation with ten-year validity, and there is no revocation. |
| **D** | A hospital admits any device that presents valid domain credentials, with no posture assessment, and places every device on one flat network. |

- **Reflection**: Which of the four designs is strongest on paper, and why can it still fail?

<details>
<summary>参考解答</summary>

| Design | 最严重缺陷 | 首选改进措施 | 详细解析 |
| :---: | :--- | :--- | :--- |
| **A** | 强制门户（Captive Portal）**不是真正的访问控制**，且无线空口无加密 | **隔离访客网段**（VLAN/防火墙彻底隔离内网），并提示用户使用 HTTPS | 切忌条件反射式否定开放访客 Wi-Fi：核心在于该网络的用途与可达范围。只要访客无法访问内部系统，开放网络本身可以接受；Captive Portal 只是条款告知页面，不能防窃听或防冒充。 |
| **B** | 全员共享且 4 年未更换的静态口令 (PSK) | 迁移至 **WPA2/3-Enterprise (802.1X 按用户独立认证)** | 离职员工与来访者全部知道同一密码，无法追责也无法单独吊销；捕获四次握手后还易遭离线字典破解。 |
| **C** | 十年超长有效期证书且**缺乏吊销机制** | **缩短证书生命周期**并部署 **CRL / OCSP 吊销机制**（配合自动轮换） | 一旦有传感器被拆走或攻破，攻击者将拥有长达十年的合法准入凭据且管理员无法收回。 |
| **D** | **无终端健康检查 (Posture Assessment) + 扁平内网** | **先做网络分段 (隔离临床/医疗设备/办公网)，再加终端态势评估** | 身份认证只回答“你是谁”，不回答“设备是否健康”。一台带合法员工凭据的染毒笔记本能直接横向触达医院全部关键系统。 |

**严重度排名 (从最差到最轻)**：**`D` (最严重) > `B` / `C` > `A`**。
- 在 `A` 中，只要做好隔离，暴露面仅限于访客互联网接入；`B` 和 `C` 泄露的是准入凭据；而在 `D` 中，一台带毒合法终端即可穿透整个医院的高危核心网络。

**Reflection**：
- 纸面上最强的是 **`C` (802.1X + EAP-TLS 双向证书认证)**，因为它使用了强密码学设备身份认证。但**密钥与生命周期管理**（10 年有效期 + 无法吊销）毁掉了它的实际安全性。

</details>


## 2. Activity A11 Part 2：What IEEE 802.1X Does and Does Not Give

### Activity D — Capability Matrix

Complete the grid with `✓` (gives it), `✗` (does not), or `W` (weak):

| Mechanism | Controls who can join | Hides data on the cable or radio link | Detects changes to data on the link | Protects data all the way to the server |
| :--- | :---: | :---: | :---: | :---: |
| **802.1X on a wired switch port** | | | | |
| **WPA3-Enterprise (802.1X + Wi-Fi encryption)** | | | | |
| **MACsec (IEEE 802.1AE) on switch links** | | | | |
| **TLS between application and server** | | | | |
| **MAC address filtering** | | | | |

<details>
<summary>参考解答</summary>

| Mechanism | Join | Hide | Detect | End-to-End | 关键说明 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **802.1X wired** | `✓` | `✗` | `✗` | `✗` | 认证通过后打开交换机端口，之后数据仍**明文传输**。 |
| **WPA3-Enterprise** | `✓` | `✓` | `✓` | `✗` | 802.1X 握手派生会话密钥用于 Wi-Fi 空口加密与完整性保护，但保护在 **AP 处终止**。 |
| **MACsec** | `✓*` | `✓` | `✓` | `✗` | `*` 密钥经由 802.1X 协商；属于**逐跳 (Hop-by-Hop)** 链路加密，数据在每台交换机内部会解密转发。 |
| **TLS** | `✗` | `✓` | `✓` | `✓` | 端到端保护应用载荷的机密性与完整性（但不控制谁能接入局域网，且 IP/流量大小仍可见）。 |
| **MAC filtering** | `W` | `✗` | `✗` | `✗` | MAC 地址在链路帧中明文可见，极易伪造克隆，不是真正的身份认证。 |

</details>

### Activity E — The Attacker's View at Lotus Textiles

Lotus Textiles has **802.1X on every office switch port** and nothing else. Payroll data travels from staff PCs to a local payroll server in the building, and to a cloud payroll service.

For each attacker, decide **YES** or **NO**: can this attacker read payroll traffic? If **YES**, name one control that would stop it.

| # | Attacker |
| :-: | :--- |
| **1** | A visitor plugs a laptop into an empty socket in the meeting room. |
| **2** | A visitor puts a small hub between an employee's PC and the wall socket. The employee's PC has already authenticated. |
| **3** | Malware runs on an employee's laptop, which has authenticated normally. It uses ARP poisoning to redirect a colleague's traffic. |
| **4** | A contractor attaches a tap to the cable between the floor switch and the core switch in the wiring cupboard. |
| **5** | An attacker on the internet path between the office and the cloud payroll service. |

<details>
<summary>参考解答</summary>

| # | Can Read? | 原因 | 有效阻断措施 |
| :-: | :---: | :--- | :--- |
| **1** | **NO** | 端口在认证通过前保持关闭，这正是 802.1X 的本职工作。 | 已由 802.1X 阻断。 |
| **2** | **YES** | 员工 PC 认证后端口已打开，而有线 802.1X 不加密帧内容，串接集线器即可明文抓包。 | 在接入链路启用 **MACsec (802.1AE)**（仅靠单主机端口模式仍不加密）。 |
| **3** | **YES** | 该笔记本是已授权终端，802.1X 只在接入时查验一次，之后完全信任。 | 访问薪酬服务器启用 **TLS**（使被重定向流量呈密文），辅以网络分段、DAI 与终端防护。 |
| **4** | **YES** | 802.1X 仅作用于边缘接入端口，楼层到核心的上联链路仍是明文。 | 上联链路启用 **MACsec**，或业务全程使用 **TLS** 端到端加密。 |
| **5** | **YES** | 流量离开企业局域网进入公网后，802.1X 完全不起作用。 | 到云端薪酬服务全程使用 **TLS (HTTPS)**。 |

</details>

### Activity F — Fix the Board's Statement

A network manager at Harbour Freight tells the board: _"Our new 802.1X system keeps all office data secret."_

Choose the **smallest set of additions** from the menu below that would make the manager's statement true, and **rewrite the statement in one sentence** so that it is accurate for 802.1X alone.

- **A**: MACsec on every wired link
- **B**: WPA3-Enterprise on the wireless network
- **C**: TLS for every application, including traffic to cloud services
- **D**: Longer passwords for 802.1X login
- **E**: MAC address filtering on every port
- **F**: More VLANs to separate departments
- **G**: EAP-TLS (certificates) instead of PEAP (passwords)

<details>
<summary>参考解答</summary>

- **最小补全组合**：**`A + B + C`**（或若能保证所有内部应用均强制走 TLS，则 **`B + C`** 亦可，此时 `A` 提供额外元数据与非 TLS 流量保护）。
  - `A` 和 `B` 加密办公室有线与无线链路，`C` 提供端到端及出网至云端的加密。
- **常见干扰项辨析**：
  - **`D`、`E`、`G` 都是陷阱**：它们改进的只是**准入认证强度**，完全不提供数据加密（尤其是 `G` 最具迷惑性：换用 EAP-TLS 证书登录认证更强，但认证通过后的业务流量依然是明文）。
  - **`F` (更多 VLAN)**：只做逻辑隔离，不加密；在 Trunk 上联口搭线窃听依然能读取所有 VLAN 的明文。
- **一句话准确改写**：
  > _"802.1X ensures that only authenticated devices can connect to our office network; it does not encrypt the data they send."_

</details>


## 3. Activity A06：Classify the Malware

**Task**: For each case, answer BOTH: **how did it spread**, and **what was the payload**?

_Spread_: `virus` · `worm` · `Trojan` · `drive-by download` · `phishing / social engineering` · `malvertising`  
_Payload_: `keylogger / spyware` · `ransomware` · `cryptominer` · `rootkit` · `remote access tool (RAT) / backdoor` · `none`

- **(a)** A user opens an email attachment that looks like an invoice. It installs software that records their keystrokes.
- **(b)** A flaw in a file-sharing service lets code copy itself to every machine on the network within twenty minutes. No user does anything.
- **(c)** A free video-editing tool downloaded from a search advert works exactly as advertised, and also mines cryptocurrency.
- **(d)** Software installed on a server hides its own processes from the task manager and from antivirus scans.
- **(e)** Code spreads through the network automatically, then encrypts every file it can reach and demands payment.
- **(f)** A visit to a compromised news site exploits an out-of-date browser plug-in and installs a remote access tool.
- **Reflection**: What is the **one** difference between a worm and a virus?

<details>
<summary>参考解答</summary>

| 小题 | 传播方式 (Spread) | 载荷 (Payload) | 关键线索 |
| :---: | :--- | :--- | :--- |
| **(a)** | **Phishing / social engineering** + **Trojan** | **Keylogger / spyware** | 伪装成发票的邮件附件诱骗点击；记录击键。 |
| **(b)** | **Worm** | **None**（题目未提及额外破坏载荷） | 利用文件共享漏洞、**无需任何用户交互**自动在网络内自我复制。 |
| **(c)** | **Trojan** + **Malvertising** | **Cryptominer** | 通过搜索广告下载，具备正常视频剪辑功能掩护，暗中挖矿。 |
| **(d)** | 未指明（已安装在服务器上） | **Rootkit** | 隐藏自身进程以躲避任务管理器与杀毒软件检测。 |
| **(e)** | **Worm** | **Ransomware** | 经典复合体（如 WannaCry）：自动网络传播 + 加密文件勒索赎金。 |
| **(f)** | **Drive-by download** | **RAT / backdoor** | 访问被攻陷的正常新闻网站即触发过期插件漏洞静默安装远程控制工具。 |

**Reflection**：
- **病毒 (Virus)** 需要依附于宿主文件/程序，并依赖**用户交互**（如运行受感染程序、打开宏文档）才能传播；**蠕虫 (Worm)** 是独立程序，能够利用网络漏洞**无需用户交互**自动跨主机自我复制传播。

</details>


## 4. Activity A07：Which Property, Which Defence?

**Goals**: `confidentiality` · `integrity` · `availability` · `authenticity` · `accountability` · `non-repudiation`

For each attack, name the **security goal violated** and the **single most effective defence**:

- **(a)** An attacker floods a company's web server with traffic from a botnet until customers cannot reach it.
- **(b)** An attacker on the same wireless network poisons ARP and relays all traffic through their laptop.
- **(c)** An attacker steals a session cookie from an unprotected connection and uses it to act as that user.
- **(d)** An attacker forges a DNS reply so users of a resolver are directed to a server they control.
- **(e)** Every administrator shares one account, so when a database is deleted nobody can tell who did it.
- **(f)** A worm spreads across a flat internal network and encrypts every file it reaches.

<details>
<summary>参考解答</summary>

| 小题 | 违背的安全目标 | 最有效单一防御 | 理由 |
| :---: | :--- | :--- | :--- |
| **(a)** | **Availability** | **上游 DDoS 流量清洗 / CDN + 速率限制** | 在源站带宽或连接池被耗尽前丢弃僵尸网络洪泛流量。 |
| **(b)** | **Confidentiality + Integrity**（及 Authenticity） | **端到端 TLS (或无线客户端隔离 + DAI)** | 即使链路层流量被 ARP 欺骗劫持，TLS 仍保证攻击者无法读取或篡改内容。 |
| **(c)** | **Confidentiality + Authenticity**（会话劫持） | **全站强制 HTTPS (TLS) + Cookie 设置 `Secure` / `HttpOnly`** | 加密传输通道使窃听者无法从明文连接中窃取 Session Cookie。 |
| **(d)** | **Integrity + Authenticity** | **DNSSEC**（对 DNS 记录做数字签名验证） | 解析器可验证应答是否由权威域名服务器签发，直接拒绝伪造应答。 |
| **(e)** | **Accountability**（追责性） | **为每位管理员分配独立个人账号 + 不可篡改审计日志** | 将每次操作绑定到唯一自然人身份，杜绝共享账号导致无法溯源。 |
| **(f)** | **Availability**（及 Integrity） | **网络分段 + 离线不可变备份**（或及时补丁修复漏洞） | 分段阻止蠕虫在扁平内网横向蔓延，离线备份保证加密后可完整恢复。 |

</details>


## 5. Activity A08：Diagnose Four Incidents

**Task**: For each incident: name the **attack**, name the **security goal lost**, and give the **single change that would most likely have prevented it**.

- **(A)** A finance officer receives an email from the Head of School's address about an urgent invoice for a new supplier. The bank details differ from the ones on file. She pays it. No malware is found anywhere.
- **(B)** A student search page shows results as `"You searched for: <term>"`. An attacker sends a classmate a link containing a script in the search term. The classmate clicks it and their session is taken over.
- **(C)** A researcher's laptop is compromised by an email attachment. Within four hours, files on six departmental servers are encrypted. Every user had a drive mapped to all six.
- **(D)** A reporting page builds its database query by pasting in a filter value from the URL. An attacker retrieves the entire student table.

<details>
<summary>参考解答</summary>

| Incident | 攻击名称 | 受损安全目标 | 最有效单一根治措施 |
| :---: | :--- | :--- | :--- |
| **A** | **商业邮件欺诈 / 鱼叉式钓鱼 (BEC / Spear Phishing)**（配合邮件地址伪造） | **Authenticity**（及资金完整性） | **流程控制**：规定任何供应商银行账户变更必须通过已知号码**电话二次人工核验**（技术辅助：部署 SPF/DKIM/DMARC）。 |
| **B** | **反射型跨站脚本攻击 (Reflected XSS)** | **Confidentiality + Authenticity**（会话被劫持） | **对所有回显到 HTML 的用户输入执行上下文敏感的输出编码 (Output Encoding)**（辅以 Cookie `HttpOnly` 与 CSP）。 |
| **C** | **勒索软件 (Ransomware)**（由钓鱼附件投递并借过度共享权限扩散） | **Availability**（及数据 Integrity） | **最小权限原则 (Least Privilege) + 网络/共享访问隔离**（不应让普通用户默认挂载全部六台部门服务器的可写共享盘；并配离线备份）。 |
| **D** | **SQL 注入 (SQL Injection)** | **Confidentiality**（窃取整张学生表） | **使用参数化查询 / 预编译语句 (Parameterised Queries / Prepared Statements)**，彻底分离代码逻辑与用户数据。 |

</details>
