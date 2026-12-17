export const WIKI_LONG_BATCH_2: Record<string, string> = {
  'shadowsocks-protocol': `
<h2>一、Shadowsocks 协议的定位与架构演进</h2>
<p>Shadowsocks（简称 SS）是一种基于 SOCKS5 语义改造的轻量级加密代理协议，核心设计目标是在保持低协议开销的同时，通过对称加密保护客户端与服务端之间的 TCP 字节流和 UDP 数据报。与需要完整 TLS 握手与证书体系的协议不同，Shadowsocks 省去了非对称密钥交换过程，双方预先共享主密钥（Pre-Shared Key，PSK），因此连接建立几乎不产生额外的往返延迟。</p>
<p>早期 Shadowsocks 采用流密码（如 RC4-MD5、AES-256-CFB）直接加密载荷，但由于缺少完整性校验，容易遭受比特翻转攻击与主动探测重放。社区随后全面废弃了流密码方案，转向基于 <strong>AEAD（Authenticated Encryption with Associated Data）</strong> 的加密标准，并进一步演化出 <strong>Shadowsocks 2022（2022-blake3 系列）</strong> 协议规范，从协议层彻底修补了重放与长度特征问题。</p>

<h2>二、SS-AEAD 与 Shadowsocks 2022 的报文结构</h2>
<p>在标准的 SS-AEAD TCP 会话中，客户端与服务端不再共享静态密钥直接加密，而是通过以下流程完成数据封装：</p>
<ul>
  <li><strong>Salt 与会话密钥派生</strong>：每次建立新连接时，发送端先生成一段随机盐值（16 或 32 字节），将其与预共享主密钥输入 <code>HKDF-SHA1</code> 算法，派生出仅用于当前连接的独立子密钥。Nonce 从 0 开始严格单调递增，确保相同明文每次发送的密文完全不同。</li>
  <li><strong>分段长度与认证标签</strong>：每个 TCP 数据块被拆分为“2 字节加密载荷长度 + 16 字节长度认证标签（Tag）+ 加密载荷 + 16 字节载荷认证标签”。接收方必须先校验长度标签，再解密载荷并校验载荷标签，任何字节篡改都会导致立即断开。</li>
  <li><strong>地址封装格式（ATYP）</strong>：首个解密后的载荷以 SOCKS5 风格携带目标地址信息，包含 1 字节地址类型（<code>0x01</code> IPv4、<code>0x03</code> 域名、<code>0x04</code> IPv6）、变长目标地址以及 2 字节大端序端口号。</li>
</ul>
<p>针对早期 SS-AEAD 缺乏时间戳校验、Salt 缓存内存随时间膨胀的缺陷，<strong>Shadowsocks 2022</strong> 引入了 BLAKE3 密钥派生、强制基于 Unix 时间戳的防重放窗口（误差超过 30 秒直接丢弃）以及固定长度头部填充，显著提升了抗重放与抗特征分析能力。</p>

<h2>三、UDP 转发与无状态会话表机制</h2>
<p>除了 TCP 字节流，现代网络应用（如在线语音、游戏与 QUIC 网页）高度依赖 UDP 转发。在 SS-AEAD 模式下，每一个独立的 UDP 数据报都会重新生成随机 Salt 并派生一次性加密密钥，随后将 ATYP 目标地址与载荷整体加密后直接发出，服务端收到后无需维护复杂的连接状态即可独立解密转发。不过，为了避免每个 UDP 包重复映射不同的源端口，服务端仍需在内存中维护一张短时 NAT 会话表（通常超时时间为 60 至 300 秒），用于将目标服务器返回的 UDP 响应包精准回传至对应的客户端隧道。</p>

<h2>四、专线环境下的性能优势与适用边界</h2>
<p>在 IEPL 或 IPLC 等跨境二层专线架构中，数据包经过国内入口机后通过内网专用通道送往海外落地机，不经过公网国际出口的深度包检测队列。在这种低丢包、抗探测需求较低的传输环境下，Shadowsocks 的工程优势十分突出：</p>
<ul>
  <li><strong>极低的 CPU 与内存开销</strong>：省去 TLS 证书验证和复杂状态机，在路由器（OpenWrt）或低功耗移动端上能够以极低功耗跑满百兆乃至千兆带宽。</li>
  <li><strong>零额外握手延迟</strong>：首包即可携带目标地址与业务数据（类似 0-RTT），配合 AEAD 硬件加速（AES-NI / ARMv8 Crypto），吞吐效率极高。</li>
</ul>

<h2>五、常见配置误区与排查要点</h2>
<p>许多用户误以为 Shadowsocks 协议“已经过时且不安全”，实际上安全性取决于加密套件与使用场景。将 <code>aes-128-gcm</code> 或 <code>chacha20-ietf-poly1305</code> 部署在专线或中转入口后，其机密性与完整性依然可靠。相反，若在公网裸连环境中继续使用已被淘汰的 <code>aes-256-cfb</code> 或 <code>rc4-md5</code>，则极易触发阻断。此外，部署 Shadowsocks 2022 时必须确保客户端与服务端系统时间同步，否则会因时间戳校验失败导致连接静默丢弃；同时部分中转机场会在入口限制单端口并发或关闭 UDP 中继，遇到语音卡顿或游戏无法联机时需先核对节点是否开启 UDP 转发。</p>
`,

  'vless-protocol': `
<h2>一、VLESS 的设计哲学与无状态特性</h2>
<p>VLESS（V2Ray Lightweight）是 Xray/V2Ray 生态中用于替代早期 VMess 的下一代轻量级传输协议。它的核心工程思想是“职责分离”：协议本身不捆绑任何对称加密算法，也不强制依赖系统时间同步，仅负责高效的用户鉴权与目标地址传递，将机密性与抗审查能力完全交由外层的 TLS 或 REALITY 安全层承担。这一设计彻底精简了协议状态机，使单核处理高并发连接的效率显著提升。</p>
<p>这种设计直接解决了“TLS 套内层加密”造成的双重加解密开销（即所谓 TLS-in-TLS 问题），在高并发机场服务器与高吞吐自建节点上能够显著降低 CPU 占用并提升单连接吞吐上限。此外，无状态架构意味着服务端无需为每个用户维护动态时间窗口与复杂的辅助 ID 散列表，内存占用随在线用户数呈线性极低增长，大幅提升了单机承载能力。</p>

<h2>二、协议报文结构与 XTLS Vision 流控</h2>
<p>VLESS 的请求头结构极为紧凑，客户端建立外层安全连接后，发送的第一个数据包即包含以下字段：</p>
<ul>
  <li><strong>版本号（1 字节）</strong>：当前固定为 <code>0x00</code>。</li>
  <li><strong>UUID（16 字节）</strong>：用于服务端鉴权的 128 位用户唯一标识符。</li>
  <li><strong>附加信息（Addons）</strong>：1 字节长度指示及对应 Protobuf 编码的扩展参数（例如流控指令 <code>flow</code>）。</li>
  <li><strong>指令与目标地址</strong>：1 字节指令位（<code>0x01</code> TCP、<code>0x02</code> UDP、<code>0x03</code> Mux），随后是 2 字节端口、1 字节地址类型及变长地址，紧接着便是真实业务载荷。</li>
</ul>
<p>当在 TLS 隧道内部再传输浏览器自身的 HTTPS 流量时，外层 TLS 记录的长度分布与握手时序仍可能暴露“隧道嵌套”特征。为此，Xray 为 VLESS 引入了 <strong>XTLS Vision（<code>xtls-rprx-vision</code>）</strong> 流控机制。Vision 会在内层 TLS 握手阶段对数据包长度进行随机填充以抹平长度特征，并在检测到内层加密握手完成后，通过特殊标记通知服务端后续载荷可转为直接透传处理，从而兼顾抗特征识别与极高的转发效率。即便外层运行在非对称网络环境下，Vision 也能通过精准控制缓冲区刷新时机来防止大小包特征粘连。</p>

<h2>三、外层传输组合与典型应用场景</h2>
<p>由于自身不带加密，VLESS 必须与传输安全层组合使用，主流工程搭配包括：</p>
<ul>
  <li><strong>VLESS + REALITY + Vision</strong>：当前公网直连自建节点的主流组合，无需自备域名与证书，抗主动探测能力极强。</li>
  <li><strong>VLESS + TLS + WebSocket / gRPC</strong>：适合需要经过 Cloudflare 等 CDN 进行流量中转清洗的架构，兼容性好。</li>
  <li><strong>VLESS + TCP + TLS</strong>：传统直连或中转方案，配置简单，但需要服务端持有有效域名与 CA 证书。</li>
</ul>

<h2>四、多路复用（Mux）与回落（Fallback）支持</h2>
<p>在高并发网页加载场景下，如果客户端与服务端未启用 HTTP/2 或 QUIC 传输，每次请求新建一条 TLS 连接会带来可观的握手耗时。VLESS 支持配合 Xray 的 <code>mux.cool</code> 或 Sing-box 的 <code>multiplex</code>（如 smux/h2mux）将多条短连接复用到少数长连接中；但需注意，开启 <code>xtls-rprx-vision</code> 流控时<strong>严禁同时启用外部 Mux</strong>，因为 Vision 依赖单条原生连接的状态机来识别内层 TLS 握手结束时机，强行叠加多路复用会导致流控失效并引发断流。在服务端架构上，VLESS+TLS 同样支持完善的 <code>fallback</code> 分流配置，能够将非代理的普通 HTTPS 访问平滑转交本地 Nginx 站点处理。</p>

<h2>五、配置陷阱与安全禁忌</h2>
<p>使用 VLESS 时最严重的错误是在传输安全选项设为 <code>none</code> 的情况下直接暴露在公网使用，这相当于明文传输目标域名与业务数据，极易被拦截与窃听。只有在可信内网专线隧道内部（如纯内网落地对接）才允许省略外层 TLS。另外，开启 <code>xtls-rprx-vision</code> 流控时，外层传输协议必须为裸 TCP 配合 TLS 或 REALITY，若错误地将其与 WebSocket 或 gRPC 混用，客户端或服务端会直接报错拒绝启动；同时客户端与服务端填写的 UUID 字符串必须完全一致且符合标准 128 位格式，多出空格或大小写异常均会导致鉴权静默失败，排查时可先开启客户端调试日志核对握手阶段返回的状态码。</p>
`,

  'vmess-protocol': `
<h2>一、VMess 协议的历史背景与加密架构</h2>
<p>VMess 是 Project V（V2Ray）最早推出的核心原创代理协议，设计初衷是打造一种无固定协议特征、抗重放且自带加密验证的通信标准。与 Shadowsocks 依赖静态预共享密钥不同，VMess 将身份认证信息、会话密钥与传输指令全部封装在加密的指令头中，使外部观察者看到的数据流近似于随机字节流，从而在早期网络环境下展现出极强的抗特征识别能力。</p>
<p>早期版本的 VMess 依赖 <code>alterId</code> 参数生成多个动态辅助 ID，通过 MD5 散列结合系统时间完成认证。然而这种早期认证机制在固定时间窗口内存在被特征探测与重放的风险，社区随后推出了 <strong>VMess AEAD</strong> 强制升级，彻底淘汰了基于 MD5 的旧版认证头。同时，早期文档中常见的“动态端口（detour）”特性也因架构复杂且极易触发防火墙端口异常告警而被现代部署全面弃用。</p>

<h2>二、时间同步校验与 AEAD 认证流程</h2>
<p>VMess 最具辨识度的机制是<strong>基于 UTC 系统时间的动态认证</strong>。客户端与服务端在建连前无需进行额外的明文握手，工作流程如下：</p>
<ul>
  <li><strong>AuthID 生成</strong>：客户端获取当前精确的 UTC 时间戳（精确到秒），结合用户 UUID 与随机校验值，通过 AES 加密与 CRC32 校验生成 16 字节的 AuthID。</li>
  <li><strong>指令头封装</strong>：紧随 AuthID 之后的是经过 AES-128-GCM 加密的变长指令头长度及指令头主体，其中包含随机生成的本次会话专属请求密钥（Request Key）、初始化向量（IV）、安全选项（如 AES-128-GCM、ChaCha20-Poly1305 或 Auto）以及目标地址信息。</li>
  <li><strong>服务端时间窗口校验</strong>：服务端收到首包后，会在当前 UTC 时间前后约 <strong>90 秒至 120 秒</strong> 的滑动窗口内尝试匹配并解密 AuthID。匹配成功则解密指令头并提取本次会话密钥，否则直接丢弃连接。</li>
</ul>
<p>一旦进入正式数据传输阶段，所有 TCP 载荷都会被切分为独立的数据块，并由指令头中协商的 AEAD 算法逐块加密校验。每个数据块同样包含加密长度前缀与认证标签，同时支持可选的随机填充（Padding）以打乱固定数据包长度分布，降低流媒体与网页特征被统计分析的风险。</p>

<h2>三、与 VLESS 的对比及当前生态定位</h2>
<p>在现代代理生态中，VMess 的使用占比正逐步让位于 VLESS，主要原因在于架构冗余：当 VMess 运行在“WebSocket + TLS”之上时，外层 TLS 已经完成了机密性与完整性保护，VMess 内部再执行一次 AES-GCM 或 ChaCha20 加密会造成不必要的 CPU 浪费；且每次建连都需要遍历时间窗口做认证计算，在高并发场景下性能略逊于无状态的 VLESS。不过，如果 VMess 仅运行在无 TLS 加密的裸 TCP 或 HTTP 伪装之上（如早期内网中转场景），其自带的 AEAD 加密层依然能独立提供完整的端到端数据保护。</p>
<p>尽管如此，部分存量机场节点与传统软路由固件依然保留 VMess 节点以兼容老旧客户端。在配置现代 VMess 节点时，应确保 <code>alterId</code> 严格设置为 <code>0</code>（以启用 AEAD 认证，避免退回易受重放攻击的旧版 MD5 认证头），加密方式建议设为 <code>auto</code>（由内核根据当前设备 CPU 是否支持 AES-NI 指令集自动选择 AES-128-GCM 或 ChaCha20-Poly1305）。</p>

<h2>四、典型故障排查：时钟偏差与 alterId 不匹配</h2>
<p>使用 VMess 协议最常见的隐性故障并非节点宕机，而是<strong>本地设备系统时间不准确</strong>。当电脑主板 CMOS 电池耗尽、虚拟机休眠唤醒未及时校准 NTP、或手动修改了系统时区与时间导致本地 UTC 时间与标准时间偏差超过 90 秒时，所有 VMess 节点都会表现为“测速超时、无法连接”，但同一机场的其他协议（如 SS 或 Trojan）却完全正常。遇到此类现象时，首先应检查并开启操作系统的自动网络时间同步。此外，若服务端强制开启了 VMess AEAD（要求客户端 <code>alterId</code> 必须为 0），而老旧客户端仍残留非零的 <code>alterId</code>（如 64），同样会导致握手阶段被服务端直接断开，此时只需在客户端将参数清零即可恢复。</p>
`,

  'trojan-protocol': `
<h2>一、Trojan 协议的伪装逻辑</h2>
<p>Trojan 协议的设计思路与传统加密代理截然不同：它不再试图通过随机化数据包来“隐藏特征”，而是选择直接融入互联网上占比最高的加密流量——标准 HTTPS（TLS over TCP 443）。在防火墙与中间路由器的视角下，一次完整的 Trojan 连接在握手阶段与浏览器访问普通 HTTPS 网站完全一致，因此不存在自定义握手包带来的异常指纹，也很难被传统的熵值统计检测算法误判。</p>
<p>由于外层直接依托标准 TLS 协议完成密钥协商与信道加密，Trojan 协议本身极其精简，仅负责在 TLS 隧道建立后的首包中完成密码校验与目标地址传递，不再重复实施内部加密。相比早期需要自定义二进制包头与复杂时间同步的代理协议，Trojan 几乎没有私有协议状态机包袱，因而服务端实现代码极其轻量，在高并发连接下内存占用极低。</p>

<h2>二、首包校验格式与 Fallback 回落机制</h2>
<p>Trojan 协议最核心的安全机制体现在“首包鉴权”与“主动探测回落（Fallback）”的配合：</p>
<ul>
  <li><strong>56 字节密码哈希</strong>：客户端在完成标准 TLS 1.2/1.3 握手后，发送的第一个数据包格式为：<code>SHA224(password)</code> 的 56 字节十六进制小写字符串 + <code>\r\n</code> + 1 字节命令（<code>0x01</code> TCP / <code>0x03</code> UDP）+ SOCKS5 地址格式 + <code>\r\n</code> + 实际请求载荷。</li>
  <li><strong>合法连接转发</strong>：服务端解密 TLS 流后读取前 58 字节，若哈希值与预设密码匹配且符合 CRLF 边界，则解析后续目标地址并建立代理转发。</li>
  <li><strong>Fallback 回落防探测</strong>：如果任何外部爬虫、扫描器或普通浏览器尝试连接该服务器的 443 端口，由于其发送的是标准 HTTP GET 请求而非正确的 56 字节哈希，Trojan 服务端不会直接断开或返回报错，而是将该原始请求无缝转发至后端运行的本地 Web 服务器（如 Nginx 或 Caddy），由 Web 服务器返回一个真实的静态网页或博客页面。</li>
</ul>
<p>这种设计使得服务端在面对主动探测时表现出与正常 HTTPS 网站毫无二致的行为，极大提高了节点存活周期。为了进一步增强隐蔽性，部分服务端还支持配置多路复用（Mux）或按 HTTP 路径区分不同后台站点，使主动扫描器在任何探测路径下均只能看到标准静态网页响应。</p>

<h2>三、硬件加速下的性能表现与多平台兼容性</h2>
<p>部分用户担心 Trojan 依赖完整 TLS 握手会导致速度慢于 Shadowsocks。实际上，现代桌面处理器（x86 支持 AES-NI）与主流手机 SoC（ARMv8 Crypto 扩展）均具备硬件级 AES-GCM 加解密指令集，TLS 对称加密的 CPU 损耗几乎可以忽略不计；仅在首次建立连接时，TLS 1.3 会比 SS 多出约 1 个 RTT 的握手时间，在启用长连接复用或中转线路下体感差异极微。</p>
<p>此外，Trojan 拥有极佳的生态通用性，从 Mihomo、Sing-box 到 Shadowrocket、v2rayN 等几乎所有现代客户端均原生支持，很少出现参数字段不兼容的问题。在传输层扩展上，Trojan 同样支持与 WebSocket 或 gRPC 结合以穿过 Cloudflare 等七层 CDN，实现 IP 被封后的中转救活，不过在直连与专线环境下仍以原生 TCP 配合 TLS 性能最优。</p>

<h2>四、证书校验、SNI 伪装与安全配置原则</h2>
<p>部署或使用 Trojan 节点时，客户端必须配置正确的 <code>sni</code>（Server Name Indication，通常与服务端证书绑定的域名一致）并保持证书校验开启。如果机场节点配置了中转入口 IP（即节点服务器地址填写的是国内中转机 IP），此时客户端必须显式将 <code>sni</code> 设为后端落地机证书对应的域名，否则 TLS 握手会因证书域名与 IP 不匹配而失败。部分机场为了节省域名成本使用自签证书或过期证书，并在订阅中下发 <code>skip-cert-verify: true</code>。虽然这样能够勉强连通，但彻底破坏了 TLS 防止中间人攻击（MITM）的基石，使攻击者能够轻易伪造证书窃取代理流量。生产与日常使用中，应尽量选择具备正规 CA 证书的节点并关闭跳过证书验证选项，同时定期核对服务端域名证书续期状态。</p>
`,

  'reality-protocol': `
<h2>一、REALITY 解决了什么痛点</h2>
<p>在传统“VLESS + TLS”或“Trojan”方案中，服务端管理者必须拥有一个独立域名，并为其申请受信任的 CA 证书，同时在服务器上部署 Nginx 等伪装网站以应对主动探测。这不仅增加了维护成本，还可能因为域名本身信誉度低、备案状态异常或证书特征（如 Let's Encrypt 批量签发特征）而暴露节点身份。</p>
<p><strong>REALITY</strong> 由 Xray 核心团队推出，本质上是一套全新的传输安全层协议。它允许代理服务器在<strong>不购买域名、不申请 TLS 证书、不搭建本地伪装网页</strong>的前提下，直接“借用”互联网上高信誉真实网站（如微软、苹果、亚马逊或知名科技站点）的 TLS 证书特征，从而从根源上消除自建节点的 TLS 指纹异常与域名备案审查风险。</p>

<h2>二、X25519 密钥协商与精准流量透传原理</h2>
<p>REALITY 并非简单的反向代理，而是深度改造了 TLS 1.3 握手过程，其核心认证与抗探测机制如下：</p>
<ul>
  <li><strong>SessionID 隐藏认证</strong>：客户端与服务端预先共享一对 X25519 公私钥（客户端持有公钥 <code>public-key</code> 与可选的 <code>short-id</code>）。在发起连接时，客户端使用 <strong>uTLS</strong> 模拟真实浏览器发出 TLS ClientHello，并在标准的 32 字节 <code>SessionID</code> 字段中写入由 X25519 协商密钥加密后的时间戳与客户端版本号。</li>
  <li><strong>真实证书借用与校验</strong>：合法客户端收到服务端返回的 TLS ServerHello 与真实目标网站的证书链时，底层并不去校验证书私钥签名（因为服务端没有该大厂网站的私钥），而是利用预先约定的 X25519 私钥计算共享密钥并验证服务端回传的加密响应，确认对端为真实代理服务器。</li>
  <li><strong>非法流量透明转发</strong>：如果主动探测工具、普通浏览器或未携带合法加密 SessionID 的请求连接到该服务器的 443 端口，REALITY 服务端会立刻退化为一个纯透明的四层 TCP 转发器，将探测流量原封不动地转发给配置好的目标真实站点（<code>dest</code>，如 <code>www.apple.com:443</code>），并将该真实站点的证书与网页原样回传。</li>
</ul>
<p>对于外部观察者而言，探测该 IP 的 443 端口返回的正是目标大厂货真价实的权威证书链与网页内容，从而无法将其与正常的 CDN 边缘节点区分开来。同时，即使探测者发起重放攻击或篡改握手字节，服务端也能准确识别并继续透传给真实站点，彻底杜绝了通过报错行为差异反推代理身份的侧信道漏洞。</p>

<h2>三、关键参数配置与选型约束</h2>
<p>配置 REALITY 时，目标伪装站点（<code>dest</code> 与 <code>server-names</code>）的挑选至关重要，必须满足以下工程条件：支持 <strong>TLS 1.3</strong>、支持 <strong>H2（HTTP/2）</strong>、禁止出现强制重定向跳转他站、且该目标站与代理服务器之间的物理网络延迟尽可能低（建议同地区同机房邻近 IP），否则探测回落时的握手延迟异常会暴露转发行为。</p>
<p>此外，服务端生成的 <code>short-id</code>（1 至 8 字节十六进制字符串）可进一步缩小合法客户端的认证范围，防止他人蹭用或枚举探测；而客户端配置中必须启用 uTLS 指纹伪装（如 <code>chrome</code> 或 <code>firefox</code>），否则客户端本身发出的非浏览器 ClientHello 依然会触发风控或阻断。需要注意的是，REALITY 仅适用于裸 TCP 传输（常搭配 VLESS 与 <code>xtls-rprx-vision</code> 流控），不支持也不需要套在 WebSocket 或 CDN 之后使用，因为经过七层 CDN 代理后 TLS 握手会在边缘节点终结，无法透传端到端的临时公钥与认证 SessionID。</p>

<h2>四、直连与专线场景下的适用性评估</h2>
<p>REALITY 是目前公网直连自建 VPS 最具抗审查性价比的传输安全层。但在商业机场的 IEPL/IPLC 专线架构下，由于流量在进入国内入口机后即走内网私有通道跨境，并不暴露在公网特征审查之下，此时强行套用 REALITY 并不会比标准 Shadowsocks 或 Trojan 带来更高的速度，反而需要维护额外的指纹参数与目标站可用性监控。因此，应根据自身链路类型理性选择协议组合，避免无意义的协议参数堆砌。</p>
`,

  'hysteria2-protocol': `
<h2>一、Hysteria 2 的工程定位与设计背景</h2>
<p>在跨国公网直连（如普通 163 骨干网、CMI 或联通 4837）环境下，晚高峰往往伴随着高达 5% 至 15% 的随机丢包与超过 200ms 的高延迟。传统的 TCP 代理协议（包括 VLESS/Trojan）在遇到丢包时，会严格遵循 CUBIC 或 Reno 拥塞控制算法将发送窗口减半，导致单线程下载速度瞬间跌至几 Mbps，完全无法跑满本地百兆宽带。即便启用了操作系统底层的 BBR 拥塞控制，在持续高丢包的国际出口面前依然会触发保守退避。</p>
<p><strong>Hysteria 2</strong> 是一款基于 UDP（QUIC 协议族）开发的现代高速代理协议，专门针对高丢包、高延迟的劣质公网链路设计。它彻底重写了底层发包策略与伪装框架，旨在极端网络环境下榨干物理链路剩余带宽。与初代 Hysteria 相比，Hysteria 2 全面放弃了早期自定义协议头，转而深度贴合标准 HTTP/3 语义，在抗主动探测与多路复用稳定性上实现了质的飞跃。</p>

<h2>二、Brutal 拥塞控制与 HTTP/3 伪装机制</h2>
<p>Hysteria 2 的高性能与隐蔽性主要源于以下三项核心技术，它们分别解决了公网高丢包下的速率跌落、主动扫描探测识别以及单端口长连接限速问题：</p>
<ul>
  <li><strong>Brutal 拥塞控制算法</strong>：与标准 TCP“遇到丢包就降速”的退避逻辑不同，Brutal 允许用户明确声明本地与服务端的物理带宽上限（如上行 50Mbps、下行 200Mbps）。服务端会实时统计客户端反馈的当前丢包率 <code>loss</code>，并动态将发送速率提升至 <code>target_rate / (1 - loss)</code>，通过主动冗余补偿丢包来维持稳定的目标吞吐量，完全无视偶发丢包引起的降速惩罚。</li>
  <li><strong>MASQUE 风格 HTTP/3 伪装</strong>：Hysteria 2 的握手与认证过程严格遵循标准 HTTP/3 规范，客户端通过 QUIC 建立 TLS 1.3 加密信道后，向服务端发送标准的 HTTP/3 <code>POST /auth</code> 请求完成鉴权。若未通过鉴权，服务端可配置 <code>masquerade</code> 反向代理真实网站或返回标准 404 页面，使流量在外部特征上与访问支持 HTTP/3 的现代网站高度一致。</li>
  <li><strong>端口跳跃（Port Hopping）与 Salamander 混淆</strong>：针对部分运营商对单一固定 UDP 端口进行长连接限速（QoS）的策略，Hysteria 2 支持客户端在预设端口范围（如 <code>20000-50000</code>）内周期性动态切换源/目的端口，服务端通过防火墙 NAT 重定向统一收包；同时可选配 Salamander 对称混淆层，进一步打乱 QUIC 初始明文包头特征。</li>
</ul>

<h2>三、UDP 缓冲区调优、带宽协商与 BBR 回退</h2>
<p>在 Linux 服务器部署 Hysteria 2 时，如果系统默认的 UDP 接收/发送缓冲区过小（通常仅 200KB 左右），高并发下极易因内核丢包导致性能无法达标，通常需要通过 <code>sysctl</code> 将 <code>net.core.rmem_max</code> 和 <code>net.core.wmem_max</code> 提升至 16MB 以上，并同步优化网络队列长度。同时，客户端与服务端在握手认证阶段会双向协商各自声明的带宽上限（<code>up</code> 与 <code>down</code>），最终发包速率取双方声明的较小值。若客户端虚报远超物理宽带的数值，Brutal 会持续过载发包，反而加剧路由器队列拥堵与丢包恶化。</p>
<p>如果服务端或客户端任意一端未填写带宽限制参数，Hysteria 2 不会强行启用激进的 Brutal 发包，而是自动平滑回退至标准 <strong>BBR</strong> 拥塞控制算法，以保证基础的链路公平性与可用性；当与多个用户共享一台低带宽 VPS 时，管理员通常会在服务端设置全局单客户端带宽上限防止个别用户抢光资源。</p>

<h2>四、适用场景与潜在局限</h2>
<p>Hysteria 2 是公网直连 VPS 或移动 4G/5G 高丢包环境下改善流媒体播放与大文件下载的利器。但在校园网、部分企业内网或严格限制大流量 UDP 的运营商环境下，QUIC 流量可能遭遇直接丢弃或更严厉的 QoS 限速，此时即使开启端口跳跃也难以维持稳定吞吐；此外，在本身几乎零丢包的 IEPL 专线上使用 Hysteria 2，不仅无法发挥 Brutal 优势，反而可能因部分中转入口对 UDP 转发支持不佳而导致断流或频繁断线重连，因此建议配合节点组中的 TCP 协议节点互为备份。</p>
`,

  'tuic-protocol': `
<h2>一、TUIC 协议的架构目标</h2>
<p>TUIC（最初意为 Tunnels over QUIC）是一款专注于极低协议开销与高效多路复用的现代 UDP 代理协议。与 Hysteria 2 主打激进的 Brutal 暴力发包抢占带宽不同，TUIC 更强调忠实发挥标准 <strong>QUIC（RFC 9000）</strong> 协议的原生特性——包括 0-RTT 极速建连、无队头阻塞的独立流并发以及跨网络无缝迁移，力求在保持优雅拥塞控制的前提下，将连接建立延迟与多连接并发开销压至最低，避免在共享宽带环境中对其他实时业务造成拥塞挤压。</p>
<p>目前主流客户端（如 Mihomo、Sing-box）主要支持 <strong>TUIC v5</strong> 规范，该版本简化了认证头结构并全面采用 UUID 与密码认证。在架构定位上，TUIC 尤其适合需要高频并发打开几十个网页资源、或经常在移动蜂窝网络与无线局域网之间切换的日常用户，能够在保持标准拥塞控制公平性的同时提供丝滑的交互响应。</p>

<h2>二、原生多路复用与两种 UDP 中继模式</h2>
<p>传统基于 TCP 的代理协议如果需要多路复用（Mux），必须在加密隧道内部再额外实现一套应用层分帧协议（如 smux 或 yamux）。这种做法不仅增加代码复杂度，而且一旦外层单个 TCP 包丢失，内部所有复用的网页请求都会被卡住（即 TCP 队头阻塞）。TUIC 的工程优势体现在直接利用 QUIC 传输层自带的流调度能力：</p>
<ul>
  <li><strong>QUIC 原生流隔离</strong>：浏览器每发起一个新请求，TUIC 直接在已建立的 QUIC 连接上开启一条独立的双向流（Bidirectional Stream）。由于 QUIC 在 UDP 之上为每条流单独维护序号与重传，一条流的丢包完全不会阻塞同隧道内其他并发资源的加载。</li>
  <li><strong>0-RTT 握手与连接迁移</strong>：支持在二次连接时通过 TLS 1.3 Early Data 直接携带代理请求，实现 0-RTT 建连；同时依赖 QUIC 的 <code>Connection ID</code> 机制，当手机用户从家庭 Wi-Fi 走出门切换至 5G 蜂窝网络导致本地 IP 改变时，底层隧道无需重新握手即可平滑迁移。</li>
  <li><strong>Native 与 QUIC 双模 UDP 转发</strong>：在转发目标应用的 UDP 流量（如游戏、DNS、语音通话）时，TUIC 提供 <code>native</code>（利用 QUIC Datagram 扩展实现不可靠但零重传延迟的原生 UDP 透传）和 <code>quic</code>（利用单向流实现可靠有序传输）两种模式，按需平衡实时性与可靠性。</li>
</ul>

<h2>三、拥塞控制选择、0-RTT 权衡与心跳保活</h2>
<p>TUIC v5 服务端与客户端通常支持配置标准 <strong>BBR</strong>、<strong>CUBIC</strong> 或 <strong>NewReno</strong> 拥塞控制算法。对于路由质量较好但延迟略高的线路，推荐使用 BBR 算法以获得平滑且不伤及同链路其他业务的吞吐表现，尤其在夜间多设备共享带宽时更加友好。与 Hysteria 2 不同，TUIC 并不追求在极高丢包下强行以冗余发包抢占带宽，因此其发包曲线更加温和，在多设备共用家庭宽带时不易引发路由器缓冲膨胀（Bufferbloat）。</p>
<p>针对移动网络 NAT 超时回收较快的问题，TUIC 提供了 <code>heartbeat</code> 心跳间隔参数与 <code>reduce-rtt</code> 选项，用于在弱网与切换瞬间维持隧道活性。需要注意的是，开启 0-RTT 握手（<code>zero-rtt-handshake</code>）虽然能省去重连时的首包往返延迟，但在部分严苛的防火墙或负载均衡环境下，0-RTT 携带的数据包可能遭到丢弃，若遇建连后首屏偶发卡死可尝试关闭该选项以换取更高稳定性。</p>

<h2>四、客户端兼容性与部署注意事项</h2>
<p>需要注意的是，TUIC 协议在早期 v4 到 v5 的演进过程中发生了不兼容的协议格式变更（v4 使用单纯 Token 认证，v5 改为 UUID 加密码并重构了帧格式），且原版 Clash 内核早已停止更新并不支持 TUIC v5。用户若在订阅中看到 TUIC 节点却无法连接或报错，通常是因为仍在使用老旧内核客户端。务必升级至基于 <strong>Mihomo（Clash.Meta）</strong> 或 <strong>Sing-box</strong> 内核的现代客户端（如 Clash Verge Rev、v2rayN 新版或 Shadowrocket 最新版）。同时，受限于部分地区运营商对 UDP 流量的 QoS 策略，若在特定网络下发现 TUIC 断流，应备选基于 TCP/TLS 的协议作为回退；另外在自建服务端时，也需确保防火墙已正确放行对应的 UDP 端口并配置有效 TLS 证书或跳过验证选项。</p>
`,  'wireguard-protocol': `
<h2>一、WireGuard 的极简三层架构</h2>
<p>WireGuard 是一种工作在 OSI 第三层（网络层）的现代开源 VPN 协议，代码量精简至数千行（相比之下 OpenVPN 与 IPsec 代码量动辄数十万行），可直接编译进 Linux 内核主线运行。它彻底抛弃了传统 VPN 复杂的密码套件协商过程，通过创建三层虚拟网络接口（如 <code>wg0</code>）直接收发加密封装后的完整 IP 数据包，从而消除了用户态与内核态之间频繁拷贝数据包带来的性能损耗。</p>
<p>在代理与跨区访问生态中，WireGuard 不仅广泛用于企业内网组网与软路由互联，也是 Cloudflare WARP 等知名服务的核心底层隧道协议，经常在机场或自建架构中被用作落地出口的二次封装链路。同时，现代代理内核（如 Mihomo 与 Sing-box）也已原生支持将 WireGuard 作为一种标准出站协议直接在用户态运行，无需在宿主机额外安装独立客户端或内核模块即可实现分流接入。</p>

<h2>二、Noise 握手与 Cryptokey Routing 路由机制</h2>
<p>WireGuard 的安全性与高性能建立在两项核心工程设计之上：</p>
<ul>
  <li><strong>固定密码原语与 Noise_IKpsk2</strong>：WireGuard 不允许用户随意更换加密算法，强制锁定为 <code>Curve25519</code> 密钥交换、<code>ChaCha20-Poly1305</code> 认证加密、<code>BLAKE2s</code> 哈希与 <code>SipHash24</code> 散列。双方通过 1-RTT 的 <code>Noise_IKpsk2</code> 框架完成静音握手——只有携带正确公钥的数据包才会得到响应，对于未授权端口扫描完全静默不回包。</li>
  <li><strong>Cryptokey Routing（密码密钥路由）</strong>：WireGuard 将对等节点（Peer）的公钥与允许通行的 IP 网段（<code>AllowedIPs</code>）强制绑定。发送数据包时，内核根据目标 IP 查找对应公钥进行加密；接收数据包时，解密后必须校验源 IP 是否属于该公钥授权的 <code>AllowedIPs</code> 范围，从架构上杜绝了 IP 欺骗。</li>
</ul>
<p>此外，WireGuard 本身是完全无状态的（Stateless），没有传统 VPN 的连接维持负担，支持漫游（Roaming）特性——当客户端公网 IP 发生变化时，只要携带合法密钥发送新数据包，服务端会自动更新其端点地址。得益于极简的内核态数据路径，单台普通云服务器即可通过 WireGuard 轻松跑满万兆内网吞吐，且内存占用几乎可以忽略不计。</p>

<h2>三、MTU 封装开销、Keepalive 与分片卡顿排查</h2>
<p>由于 WireGuard 直接封装完整的三层 IP 包，外层需要额外增加 IPv4/IPv6 包头、UDP 包头以及 WireGuard 加密头与认证标签（IPv4 下额外开销约 60 字节，IPv6 下约 80 字节）。在标准以太网 1500 字节的 MTU 环境下，若未将 WireGuard 虚拟接口的 MTU 调低至 <strong>1420</strong>（PPPoe 拨号宽带环境通常需进一步降至 <strong>1280–1412</strong>），大尺寸 TCP 数据包在公网传输时极易触发分片丢失，典型症状为“能 Ping 通域名、网页标题能加载，但图片或大文件传输卡死”。</p>
<p>同时，由于 WireGuard 本身不发送多余的维持报文，当客户端位于家庭路由器或运营商级 NAT（CGNAT）之后时，如果超过两分钟没有业务流量，NAT 网关就会回收 UDP 端口映射导致远端无法主动回包。因此，作为客户端接入时必须在配置中添加 <code>PersistentKeepalive = 25</code>，每 25 秒发送一次空心跳包以维持 NAT 隧道活性。此外，在多节点组网场景下，若两个对等端配置的 <code>AllowedIPs</code> 网段发生重叠冲突，路由表将拒绝加载或引发数据包转发错乱，规划内网子网时务必严格隔离地址段。</p>

<h2>四、公网直连的 QoS 局限与混淆衍生方案</h2>
<p>WireGuard 报文头部前 4 字节具有固定的消息类型标识（如 <code>0x01</code> 握手初始化、<code>0x04</code> 数据传输），且基于固定端口发送长流 UDP 数据包，这使得运营商防火墙与 QoS 策略能够极其轻易地识别出 WireGuard 流量特征，在晚高峰对其实施严厉限速甚至阻断。因此，<strong>原生 WireGuard 极不适合直接用于公网跨境直连</strong>。工程上通常需将其部署在 IEPL 专线内部、作为落地机的 Cloudflare WARP 出口（以获取清洁住宅感 IP 解锁流媒体与 AI），或使用支持垃圾包填充、随机握手间隔与魔改包头的 <strong>AmneziaWG</strong> 等混淆衍生协议来规避特征识别；也可以在公网入口前再嵌套一层 TCP 伪装隧道，以牺牲少量包头开销换取稳定的跨境连通性。</p>
`,

  'aead-encryption': `
<h2>一、从流密码漏洞到 AEAD 认证加密</h2>
<p>早期网络代理协议普遍采用单纯的对称流密码（如 RC4、AES-CFB）对传输载荷进行加密。这类算法只解决了“机密性（Confidentiality）”问题，却完全缺乏“完整性（Integrity）”与“真实性（Authenticity）”校验。攻击者无需破解密钥，只需在公网中间路径截获密文并翻转特定位置的比特，或者反复重放截获的握手包，就可以诱导代理服务端向特定目标发起异常请求，或通过观察服务端返回错误的速度与连接断开时机实施侧信道探测攻击，从而精准识别出代理服务器身份。</p>
<p><strong>AEAD（Authenticated Encryption with Associated Data，关联数据认证加密）</strong> 正是为彻底解决上述缺陷而确立的现代密码学标准，目前已成为 TLS 1.3、Shadowsocks、VMess AEAD 及 WireGuard 等几乎所有现代协议的强制安全基石。</p>

<h2>二、AEAD 的核心工作原理：密文与 Tag 绑定</h2>
<p>AEAD 算法在加密明文时，不仅接收密钥（Key）、一次性随机数（Nonce）和明文（Plaintext），还可以接收一段无需加密但需要防止篡改的<strong>关联数据（AAD，例如数据包长度或协议版本号）</strong>。算法同步输出两项结果：</p>
<ul>
  <li><strong>加密后的密文（Ciphertext）</strong>：保证窃听者无法还原原始数据内容。</li>
  <li><strong>固定长度的认证标签（Authentication Tag，通常为 16 字节）</strong>：通过消息认证码算法对密文、AAD 与 Nonce 进行密码学绑定。</li>
</ul>
<p>接收方在收到数据包后，会先利用相同密钥与 Nonce 重新校验认证标签。只要密文或关联数据在传输途中被篡改了哪怕 1 个比特，标签校验就会立即失败，接收端直接丢弃数据包并终止连接，绝不会将受损明文送入上层协议解析器。这种“先认证后解密（或同步认证解密）”的机制，从数学层面彻底封堵了针对代理长度前缀的填充预言攻击与密文篡改诱导漏洞。</p>

<h2>三、AES-GCM 与 ChaCha20-Poly1305 的硬件选型</h2>
<p>在代理客户端与服务端配置中，最常遇到的两种 AEAD 套件各有明确的硬件适配边界：</p>
<ul>
  <li><strong>AES-128-GCM / AES-256-GCM</strong>：结合了 AES 计数器模式加密与 GHASH 多项式认证。现代 x86 处理器普遍内置 <code>AES-NI</code> 指令集与 <code>PCLMULQDQ</code> 硬件加速指令，中高端 ARMv8 芯片也具备 Crypto 扩展。在这些平台上，AES-GCM 的加解密吞吐量可达每秒数 GB，CPU 占用极低；其中 128 位与 256 位在当前计算能力下均具备极高安全性，128 位轮数更少、性能略优。</li>
  <li><strong>ChaCha20-Poly1305</strong>：采用 ARX（加、循环移位、异或）纯软件友好运算，不依赖特定硬件加密指令集，且天然免疫基于查找表的缓存计时侧信道攻击。对于没有 AES 硬件加速的低端 MIPS/ARMv7 路由器（如老旧 OpenWrt 固件）或部分入门级移动设备，ChaCha20-Poly1305 的实际转发速度往往数倍于纯软件模拟的 AES-GCM。</li>
</ul>
<p>在部分嵌入式软路由测试中，如果强行在无硬件指令集的芯片上配置 <code>aes-256-gcm</code>，单核跑满 50Mbps 就可能使 CPU 负载飙升至 100%，切换为 <code>chacha20-ietf-poly1305</code> 后带宽可立即恢复至百兆以上。这也是为何现代客户端在配置 <code>auto</code> 加密时，会自动探测当前 CPU 特性并动态挑选最优套件的工程原因。对于普通用户而言，在日常选购路由器或部署自建节点前，只需通过系统指令确认处理器是否具备硬件加密加速，即可避免因加密算法错配引发的隐性网速瓶颈。</p>

<h2>四、Nonce 唯一性与 Salt 轮换禁忌</h2>
<p>所有 AEAD 算法的安全性都建立在一个绝对前提之上：<strong>同一密钥下绝对不能重复使用相同的 Nonce（Number used once）</strong>。一旦发生 Nonce 重用，攻击者便可通过异或运算直接还原出明文甚至伪造 Poly1305/GHASH 认证密钥，导致整条加密隧道的机密性与完整性彻底崩塌。因此，规范的代理协议都会在每次新建连接时通过随机 Salt 派生独立会话子密钥，并严格递增计数器生成 Nonce，切忌自行魔改跳过随机盐值逻辑或关闭重放窗口校验；同时客户端与服务端也应及时升级到支持最新 AEAD 规范的内核版本，彻底禁用已被证明不安全的流密码选项。</p>
`,

  'tls-handshake': `
<h2>一、TLS 1.3 握手演进与 1-RTT 优势</h2>
<p>传输层安全协议（TLS）是现代 HTTPS 通信以及 Trojan、VLESS+TLS、HTTPS 代理等伪装型协议的底层信任基石。在传统的 TLS 1.2 中，客户端与服务端完成一次完整加密信道建立通常需要 <strong>2-RTT</strong>（两轮往返）：首轮协商版本与加密套件，次轮交换 ECDHE 公钥并验证证书。这在跨国高延迟链路上会显著拖慢首屏加载时间，例如往返 200ms 的美西节点仅握手阶段就会耗费接近半秒钟。</p>
<p><strong>TLS 1.3（RFC 8446）</strong> 彻底重构了握手状态机，将其压缩至 <strong>1-RTT</strong>，显著提升了跨境加密建连效率：</p>
<ul>
  <li><strong>ClientHello 预猜密钥份额</strong>：客户端在发送第一条 <code>ClientHello</code> 消息时，直接附带最常用的椭圆曲线（如 X25519）临时公钥（<code>key_share</code>），省去等待服务端挑选手摇曲线的往返。</li>
  <li><strong>握手消息全程加密</strong>：服务端收到请求后，只需回复一次 <code>ServerHello</code>（携带服务端公钥）即可立即计算出握手密钥，随后紧跟的服务器证书、证书验证（CertificateVerify）与 Finished 消息全部在加密状态下发。不仅缩短了延迟，还隐藏了服务器证书信息，防止中间设备通过证书明文直接识别域名。</li>
  <li><strong>强制前向保密（PFS）</strong>：TLS 1.3 彻底移除了 RSA 静态密钥传输与 CBC 等弱加密套件，所有会话均采用临时 ECDHE 密钥交换，即使服务器长期私钥未来不幸泄露，历史截获的加密流量也无法被解密。</li>
</ul>

<h2>二、ALPN 协商与 0-RTT Early Data 机制</h2>
<p>在 <code>ClientHello</code> 的扩展字段中，<strong>ALPN（Application-Layer Protocol Negotiation）</strong> 用于向服务端声明客户端希望在 TLS 隧道内运行的上层应用协议，常见值包括 <code>h2</code>（HTTP/2）、<code>http/1.1</code> 与 <code>h3</code>（HTTP/3 over QUIC）。代理客户端配置 ALPN 时必须与服务端反代或内核配置匹配，例如走 gRPC 传输时通常需要协商 <code>h2</code>，而 WebSocket 握手则通常依赖 <code>http/1.1</code>；若两端协商结果不一致，前置反向代理会直接拒绝转发连接。</p>
<p>TLS 1.3 还支持通过会话票据（Session Ticket）实现 <strong>0-RTT Early Data</strong>，允许客户端在重连的首包中直接携带业务数据。然而 0-RTT 数据不具备抗重放保护，且部分中转节点或安全网关默认拒绝 Early Data，因此在代理场景下除非协议明确适配（如 TUIC 或 WS Early Data），否则不应盲目开启。此外，在长连接复用场景下，合理利用 TLS 会话恢复能够显著降低频繁建连时的非对称密码运算负载，提升服务端整体并发能力。</p>

<h2>三、SNI 明文暴露与 ECH 技术</h2>
<p>尽管 TLS 1.3 加密了证书，但标准的 <code>ClientHello</code> 中的 <strong>SNI（Server Name Indication）</strong> 字段依然是明文传输的，以便负载均衡器在解密前决定下发哪张域名证书。中间防火墙正是通过读取明文 SNI 来实施域名阻断或连接重置（RST）。为此，IETF 推出了 <strong>ECH（Encrypted Client Hello）</strong> 标准，利用 DNS HTTPS 记录提前获取服务端公钥，将真实 SNI 加密隐藏在外部公开的通用外层 SNI（如 Cloudflare 公共域名）之中，目前正逐步在现代浏览器与代理内核中普及，成为抵御基于 SNI 精确嗅探的关键演进方向。</p>
<p>在代理场景中，部分用户会在客户端将 SNI 修改为其他大型网站域名（即所谓“Domain Fronting / 域前置”或 SNI 伪装），但现代主流 CDN（如 Cloudflare）已普遍在边缘节点校验 SNI 与内部 HTTP Host 请求头是否一致，不一致则直接返回 403 错误，因此单纯修改 SNI 已无法在常规 CDN 上生效，必须配合后端合法证书或 REALITY 等新型机制使用。</p>

<h2>四、skip-cert-verify 的安全隐患</h2>
<p>在部分机场配置文件中常能见到 <code>skip-cert-verify: true</code> 参数，它会指示客户端跳过对服务端 TLS 证书链与域名的合法性校验。虽然此举能勉强绕过自签证书、过期证书或证书域名不匹配导致的连接报错，但也彻底丧失了身份验证能力——任何中间人都可以伪造一张任意证书截获并解密您的全部代理流量。如果节点确实使用了自签证书，更安全的替代方案是将该证书的公钥指纹（Certificate Pinning）直接写入客户端配置，而非全局关闭证书校验；此外，在核对节点故障时，也应养成先排查本地时间与系统根证书是否过期、再检查远程端口连通性的严谨习惯。</p>
`,

  'utls-fingerprint': `
<h2>一、TLS 指纹识别原理：从 JA3 到 JA4</h2>
<p>即使代理流量完整运行在标准 TLS 1.3 加密信道之上，防火墙或高风控 CDN（如 Cloudflare WAF）依然能够通过分析握手最初那条未加密的 <code>ClientHello</code> 数据包，准确判断发起连接的是 Chrome 浏览器还是 Go/Python 编写的代理程序。这种技术被称为 <strong>TLS 客户端指纹识别</strong>。由于 <code>ClientHello</code> 消息在密钥协商完成前必须以明文形式发送，其内部字段的组合顺序成为识别客户端软件身份的极佳静态特征。</p>
<p>最经典的 <strong>JA3 指纹</strong> 会按顺序提取 <code>ClientHello</code> 中的五个字段：TLS 版本号、支持的加密套件列表、扩展（Extensions）列表、椭圆曲线列表以及椭圆曲线点格式，拼接后计算 MD5 哈希值。而新一代 <strong>JA4 指纹</strong> 进一步纳入了 ALPN、SNI 存在性以及对扩展字段排序后的精确哈希，连 Chrome 浏览器为了抗指纹化而随机打乱扩展顺序的机制也能被细粒度刻画。由于同一版本真实浏览器在全球拥有数以亿计的正常用户，安全网关极少敢直接封杀主流浏览器的标准指纹，这就为客户端伪装提供了天然的掩护伞。</p>
<p>由于 Go 语言标准库 <code>crypto/tls</code>（Mihomo、Sing-box、Xray 的底层开发语言）生成的加密套件顺序与扩展集合非常固定且与任何主流浏览器都截然不同，如果代理内核直接用标准库发起 TLS 握手，在严格审查或高风控环境下极易被直接识别拦截。更进一步，部分风控系统还会将客户端的 TLS 指纹与 HTTP <code>User-Agent</code> 请求头进行交叉比对，一旦发现宣称是桌面 Chrome 的请求却携带了非浏览器 TLS 指纹，便会立刻触发拦截或要求完成高难度人机验证。</p>

<h2>二、uTLS 的工作机制与浏览器特征复刻</h2>
<p><strong>uTLS</strong> 是对 Go 标准 TLS 库的深度改造封装，核心功能是在底层精确篡改并重排 <code>ClientHello</code> 报文结构，使其与真实桌面或移动浏览器发出的字节流完全吻合：</p>
<ul>
  <li><strong>加密套件与扩展精确对齐</strong>：内置了 Chrome、Firefox、Safari、Edge、iOS、Android 等主流客户端不同历史版本的完整指纹模板。</li>
  <li><strong>GREASE 注入</strong>：现代 Chrome 会在加密套件和扩展中随机插入保留的无效标识值（GREASE，Generate Random Extensions And Sustain Extensibility）以防止中间设备僵化，uTLS 同样会按 Chrome 的规则生成合法的 GREASE 值。</li>
  <li><strong>ALPN 与密钥份额同步模拟</strong>：准确模拟目标浏览器的压缩算法、签名算法（Signature Algorithms）以及 KeyShare 曲线选择。</li>
</ul>

<h2>三、uTLS 在 REALITY 与高风控站点中的应用</h2>
<p>在 <strong>VLESS + REALITY</strong> 架构中，uTLS 几乎是强制必选项（如配置 <code>client-fingerprint: chrome</code>）。因为 REALITY 的伪装目标往往是苹果、微软等大型站点，若客户端发出的握手特征显示为 Go 程序却去请求这些网站，极易引发异常检测。同样，在直连 Cloudflare 边缘节点或通过 CDN 中转时，匹配主流浏览器指纹也能显著降低触发 403 拦截或人机验证的概率。</p>
<p>此外，现代代理内核（如 Mihomo、Sing-box）还支持将指纹参数设为 <code>randomized</code>（在每次建连时从内置主流浏览器模板中随机选取一种），或指定特定的 <code>safari</code>、<code>ios</code>、<code>edge</code> 等标签以贴合当前运行设备的真实操作系统特征。例如在 iPhone 端配置 Safari 指纹、在 Windows 桌面端配置 Chrome 或 Edge 指纹，能够使连接行为在大数据流量模型下显得更加自然。</p>

<h2>四、指纹配置的常见误区与 ALPN 冲突</h2>
<p>使用 uTLS 时并非“随便填一个指纹就能更安全”，工程上需注意以下两点禁忌：首先，切勿填入内核版本不支持的伪造字符串或已过时的旧版浏览器指纹（如极老的 Chrome 58），这反而会因为缺少现代 TLS 1.3 扩展而在海量现代流量中显得格格不入；其次，在需要协商特定 ALPN（如 gRPC 必须使用 <code>h2</code>，而普通 WebSocket 握手往往要求 <code>http/1.1</code>）的传输层中，所选指纹模板必须原生支持对应的 ALPN 扩展且不可被强行覆盖破坏结构，否则极易因协商参数冲突导致握手阶段直接重置断开。同时，随着浏览器大版本持续迭代，定期升级客户端内核以同步最新指纹库同样十分重要。</p>
`,

  'websocket-transport': `
<h2>一、WebSocket 传输的协议原理与抓包特征</h2>
<p><strong>WebSocket（RFC 6455）</strong> 是一种在单个 TCP 连接上进行全双工通信的应用层协议。在科学上网代理架构中，WebSocket 常与 TLS 组合（即 WSS，WebSocket Secure），作为 VMess、VLESS 或 Trojan 的底层传输载体。即便服务端不部署独立的网页内容，仅通过前置 Nginx 反向代理即可将一条指定路径的 WebSocket 流量无缝转发至后端代理进程，同时其余普通网页路径照常返回正常博客或企业展示页面，兼具良好的隐蔽性与运维部署便捷性，是早期穿透审查最经典的承载方案之一。</p>
<p>一次标准的 WebSocket 代理连接建立过程如下：客户端首先通过标准 TLS 完成加密握手，随后在加密信道内发送一条看似普通的 <code>HTTP/1.1 GET</code> 请求，并在请求头中携带 <code>Connection: Upgrade</code>、<code>Upgrade: websocket</code> 以及随机生成的 <code>Sec-WebSocket-Key</code>。服务端校验路径（Path，例如 <code>/ws-tunnel</code>）与 Host 请求头无误后，返回状态码 <code>101 Switching Protocols</code>。此后，该连接便从无状态的 HTTP 请求-响应模式永久切换为双向持续传输二进制数据帧（Binary Frame）的长连接，用于透传代理协议载荷。由于整个升级过程完全符合标准浏览器前端与后端建立实时推送通道的规范，各类七层网关均会将其视为合法长连接予以放行。</p>

<h2>二、穿透 CDN 与企业 HTTP 代理的核心价值</h2>
<p>尽管 WebSocket 的协议开销高于裸 TCP，但它在特定网络拓扑中具备不可替代的穿透能力与高可用性：</p>
<ul>
  <li><strong>兼容七层 CDN 中转（如 Cloudflare）</strong>：绝大多数商业 CDN 仅支持代理标准 HTTP/HTTPS 与 WebSocket 流量，无法直接转发自定义的原始 TCP 字节流。当自建 VPS 的公网 IP 不幸被阻断或遭遇严重绕路时，将域名接入 Cloudflare 并开启代理转发（Proxied），后端采用 <code>VLESS/VMess + WS + TLS</code>，即可借助 CDN 的全球边缘节点中转流量，恢复节点连通性；配合优选边缘 IP 策略，还能在一定程度上改善部分宽带的晚高峰直连速度，有效降低丢包率。</li>
  <li><strong>穿透受限企业内网</strong>：许多企业或校园防火墙仅放行通过 HTTP 网关的 80/443 标准网页流量，基于 WebSocket 的升级握手能够顺利通过绝大多数七层反向代理（Nginx/Caddy/Envoy）与网关设备，极大拓展了受限环境下的出站可用性与隧道穿透能力。</li>
</ul>

<h2>三、Early Data 0-RTT 优化与头部开销</h2>
<p>标准 WebSocket 在 TLS 握手之后还需等待一次完整的 HTTP Upgrade 往返（1-RTT）才能开始发送代理数据。为了消除这额外的 1-RTT 延迟，Xray 与 Mihomo/Sing-box 内核均支持 <strong>WebSocket Early Data</strong>（通常在路径后附加参数如 <code>?ed=2048</code>）。客户端会将代理协议的最初 2048 字节以内的数据载荷进行 Base64 编码，直接塞入 HTTP Upgrade 请求的 <code>Sec-WebSocket-Protocol</code> 请求头中随握手包一并发出，从而节省一次往返时间，使首屏网页加载与 API 响应的起手速度更加干脆。</p>
<p>但需注意，部分前置反向代理（如配置不当的 Nginx）或 CDN 对单条 HTTP 请求头的长度限制较为严苛，如果设定的 <code>ed</code> 阈值过大导致请求头超长，服务器会直接返回 <code>400 Bad Request</code> 或 <code>431 Request Header Fields Too Large</code> 报错，此时应将阈值调小或关闭 Early Data。同时，由于 RFC 6455 规范要求客户端发送给服务端的每一帧 WebSocket 数据都必须使用 4 字节随机掩码（Masking Key）进行异或混淆并封装帧头，在大流量吞吐时会带来轻微的额外字节开销与 CPU 异或计算负担。</p>

<h2>四、专线与直连场景的选型取舍与常见故障</h2>
<p>如果您的节点无需经过 Cloudflare 等七层 CDN 中转，或者本身运行在稳定的 IEPL/IPLC 专线之上，<strong>不建议将 WebSocket 作为首选传输层</strong>。因为 WS 基于 HTTP/1.1，缺乏类似 HTTP/2 或 QUIC 的原生多路复用能力，每个新连接都要重新经历一次 TLS 与 HTTP Upgrade 握手；在没有 CDN 刚需的场景下，裸 TCP 配合 TLS/REALITY 或 Shadowsocks 能够提供更低的延迟与更少的连接建立开销。另外，自建 Nginx 反代 WebSocket 时若忘记转发 <code>Upgrade</code> 与 <code>Connection</code> 请求头，或未调大 <code>proxy_read_timeout</code>，会导致长连接在静默 60 秒后频繁断开。同时，在配置 Cloudflare CDN 中转时，务必确认域名对应的 SSL/TLS 加密模式已正确设为全加密，避免边缘节点与源站之间发生循环重定向或握手协议不兼容报错。</p>
`,

  'grpc-transport': `
<h2>一、gRPC 传输架构与 HTTP/2 多路复用</h2>
<p><strong>gRPC</strong> 是基于 <strong>HTTP/2（RFC 7540）</strong> 标准构建的高性能远程过程调用框架。在代理传输领域，开发者利用 gRPC 双向流（Bidirectional Streaming）接口来承载代理数据包，使其成为继 WebSocket 之后又一种能够顺利穿过七层反向代理与 CDN 节点的现代传输方式。由于现代微服务架构广泛采用 gRPC 作为内部与跨云通信标准，经过标准 TLS 封装后的 gRPC 流量在企业边界网关与骨干网监控视角下高度贴近正常云原生业务请求流量，不易触发异常协议告警。</p>
<p>与 WebSocket 基于 HTTP/1.1（每条代理请求通常对应一条独立 TCP 连接，或依赖外部 Mux 库）不同，gRPC 传输层天然继承了 HTTP/2 的核心能力，在多流并发场景下表现尤为突出：</p>
<ul>
  <li><strong>单连接多流并发（Multiplexing）</strong>：客户端与服务端只需维护一条（或少量几条）底层的 TLS + TCP 长连接，浏览器同时发起的数十个网页资源请求会被切分为独立的二进制帧，在同一个 HTTP/2 连接内交错并发传输，彻底省去了频繁新建 TCP 与 TLS 握手的时间开销，显著降低了高延迟线路上的首屏渲染等待。</li>
  <li><strong>HPACK 头部压缩与标准路径路由</strong>：gRPC 请求以标准 <code>POST /&lt;ServiceName&gt;/Tun</code> 路径发送，携带 <code>content-type: application/grpc</code> 请求头，能够完美接入 Nginx（<code>grpc_pass</code>）、Caddy 等支持 HTTP/2 的前置 Web 服务器，实现多服务同端口共存分流与低开销头部传输。</li>
</ul>

<h2>二、Gun 模式与 Multi 模式的差异</h2>
<p>在客户端配置 gRPC 传输时，常会遇到内核参数差异，主要体现在流复用策略与服务名路径匹配上：标准 gRPC（在 Xray/Mihomo 中有时对应 <code>gun</code> 实现）默认允许将多条代理隧道的请求复用到同一条底层的 HTTP/2 TCP 连接中；而部分客户端支持的 <code>multiMode</code>（多路并发模式）则进一步优化了多流调度与突发连接表现。在连接 Cloudflare 等支持 HTTP/2 回源的 CDN 时，开启 gRPC 传输能够显著减少短连接密集型网页的加载卡顿，同时由于其请求路径可自定义为任意 <code>ServiceName</code>，多租户或同机多服务共存时也更易于通过反代路由隔离。</p>

<h2>三、TCP 队头阻塞局限与 CDN 兼容条件</h2>
<p>虽然 HTTP/2 解决了应用层请求之间的排队等待，但它底层依然承载在单一的 TCP 连接之上。一旦公网链路的丢包率升高，底层 TCP 协议栈为了保证字节流绝对有序，会暂停向上层 HTTP/2 交付后续数据包直到丢包重传成功——这意味着<strong>单个 TCP 丢包会同时卡住该连接内所有正在并发加载的流（即 TCP 队头阻塞，HoL Blocking）</strong>。因此，在丢包率较高的劣质公网直连环境下，单连接 gRPC 的抗丢包体感有时反而不如多条独立的 TCP 连接，这也是现代高丢包场景逐步转向 QUIC 的重要原因。</p>
<p>此外，通过 CDN 使用 gRPC 时必须注意三项前提：一是 CDN 服务商控制台必须开启 gRPC 支持开关（如 Cloudflare 网络设置中的 gRPC 选项）且回源加密模式设为严格全加密（Full Strict），否则边缘节点会直接丢弃 HTTP/2 二进制流；二是若服务端使用 Nginx 反代 gRPC，必须配置专用的 <code>grpc_pass</code> 指令而非普通的 <code>proxy_pass</code>，并确保关闭缓冲以免响应卡顿；三是部分老旧机场中转面板或精简版路由器内核可能尚未完整适配 gRPC 路径参数，导入前需先核验内核版本，避免节点列表显示正常但实际建连全部超时。</p>

<h2>四、适用场景与闲置保活调优</h2>
<p>gRPC 传输最适合搭配 VLESS 或 Trojan，用于需要经过 Cloudflare CDN 清洗流量、或存在大量高并发短连接请求（如开发文档检索、多图网页加载）且底层线路丢包率较低的场景；若底层链路丢包严重，则应优先切换至基于 UDP 的 Hysteria 2 或多连接方案。同时，由于 CDN 与前置反代服务器常会主动清理长时间静默的 HTTP/2 连接，配置 gRPC 时建议合理设置 <code>idle_timeout</code> 与 <code>health_check_timeout</code> 心跳保活参数，避免连接突然假死，并在客户端尽量开启与服务端一致的压缩与多路并发选项，以维持稳定的长连接池复用率。</p>
`,

  'quic-hysteria': `
<h2>一、QUIC 协议如何重塑现代传输层</h2>
<p>长期以来，互联网传输层几乎被 TCP 与 UDP 垄断：TCP 可靠但存在严重的握手延迟（TCP + TLS 需 2–3 RTT）与队头阻塞，且拥塞控制算法写死在操作系统内核中难以快速迭代；UDP 轻量无阻塞却缺乏可靠重传与加密能力。<strong>QUIC（RFC 9000，HTTP/3 的底层协议）</strong> 在 UDP 之上用用户态代码重新实现了可靠传输、流控、多路复用，并将 <strong>TLS 1.3 加密深度内嵌进传输握手本身</strong>。由于所有控制帧与包号均经过加密，中间网络设备无法像对待传统 TCP 那样轻易篡改窗口或伪造 RST 复位包中断连接。</p>
<p>这种架构革新催生了 Hysteria 2、TUIC 等新一代高性能代理协议，它们直接利用 QUIC 的三大原生工程特性来解决跨境代理痛点，同时避免了早年代理协议需要额外叠加第三方多路复用库的架构复杂性与队头阻塞隐患：</p>
<ul>
  <li><strong>1-RTT 与 0-RTT 极速建连</strong>：QUIC 将传输层握手与 TLS 1.3 密钥交换合并，首次连接仅需 1-RTT 即可开始加密传输，会话恢复时甚至支持 0-RTT，大幅降低跨国高延迟链路的建连等待。</li>
  <li><strong>流级无队头阻塞（Stream Independence）</strong>：一个 QUIC 连接内可以并行开启多条独立数据流。某条流的数据包丢失仅触发该流的重传，同一隧道内的其他网页请求与 API 调用完全不受影响。</li>
  <li><strong>基于 Connection ID 的连接迁移</strong>：QUIC 不再以“源 IP + 源端口 + 目的 IP + 目的端口”四元组作为连接唯一标识，而是使用独立的 64 位 <code>Connection ID</code>。当移动设备在 Wi-Fi 与 4G/5G 基站间切换导致本地 IP 变更时，隧道会话无需断开重连即可无缝延续。</li>
</ul>

<h2>二、用户态拥塞控制的灵活性与代价</h2>
<p>因为 QUIC 运行在应用进程的用户态而非操作系统内核态，代理软件开发者无需修改 Linux 内核即可自由部署或魔改拥塞控制算法（例如 Hysteria 2 的 Brutal 算法、TUIC 可选的 BBR 算法）。但这种灵活性也伴随更高的 CPU 开销：传统 TCP 传输可以享受网卡硬件的 TSO/GSO 分段卸载与零拷贝优化，而用户态 QUIC 每次收发包都需频繁跨越用户态与内核态边界完成 UDP 系统调用与加解密，在千兆级极高吞吐下对服务器与终端 CPU 算力要求明显高于 TCP 协议。因此，在低功耗嵌入式路由器上运行 QUIC 类协议时，需关注 CPU 占用率防止出现硬件算力瓶颈而导致延迟剧烈抖动。</p>

<h2>三、国内运营商与防火墙的 UDP QoS 现实</h2>
<p>尽管 QUIC 在协议理论上全面领先 TCP，但在国内复杂的公网与局域网环境下，基于 UDP 的代理协议面临严峻的网络策略挑战，部署前需充分评估当地链路环境：</p>
<ul>
  <li><strong>晚高峰 UDP 限速与丢包（QoS）</strong>：部分宽带运营商骨干网在出口拥堵时，会优先保障普通网页 TCP 443 流量，对持续大流量的海外 UDP 端口实施队列降级、限速（如单流锁死在几 Mbps）甚至间歇性丢包。部分地区运营商甚至会对长时间持续发包的单一 UDP 五元组触发阻断，必须依赖端口跳跃（Port Hopping）周期性更换目的端口才能维持连通，否则单连接吞吐会断崖式下跌。</li>
  <li><strong>企业内网与校园网拦截</strong>：许多公司安全网关、高校校园网或公共 Wi-Fi 为防范 P2P 下载与非授权隧道，会直接封锁除 DNS（53 端口）和特定端口外的所有出站 UDP 流量，导致 QUIC/Hysteria 2/TUIC 节点彻底无法连通。</li>
</ul>

<h2>四、工程部署与内核调优建议</h2>
<p>部署 QUIC 类代理服务端时，除了调大 Linux 系统的 <code>rmem_max</code> / <code>wmem_max</code> UDP 缓冲区以及适当放宽文件描述符上限外，还应注意在路由器或云服务器安全组中放行对应的 UDP 端口段（尤其是启用了端口跳跃范围时）。在客户端配置层面，必须保持“TCP 与 UDP 协议双备份”的习惯：日常以 Hysteria 2 或 TUIC 应对公网高丢包环境，同时在策略组中保留 Trojan 或 VLESS+REALITY（TCP）节点，以便在遭遇严格 UDP 封锁的办公网络或酒店 Wi-Fi 中随时无感切换，保障关键业务的连续可用性。</p>
`,  'mihomo-kernel': `
<h2>一、Mihomo（Clash.Meta）内核的生态演进</h2>
<p>在原版 Clash 内核于 2023 年底停止开源维护后，社区开发者接力维护的分支 <strong>Clash.Meta（现正式更名为 Mihomo）</strong> 迅速成为桌面端与软路由领域事实上的标准代理内核。目前包括 Clash Verge Rev、FlClash、Mihomo Party 以及新版 v2rayN 在内的主流客户端，底层均以 Mihomo 作为核心转发引擎。其开源代码库保持着高频的版本迭代，能够快速响应新出现的网络审查特征与操作系统网络栈更新（如 macOS 与 Windows 新版驱动适配）。</p>
<p>相较于停留在旧时代的原版 Clash 内核，Mihomo 不仅全面补齐了 <strong>VLESS、REALITY、Hysteria 2、TUIC v5、Shadowsocks 2022 与 WireGuard</strong> 等现代协议，还在流量嗅探（Sniffer）、规则集格式（MRS 二进制规则）以及 TUN 协议栈性能上进行了大量深度重构。同时，Mihomo 支持对节点配置进行细粒度的传输层调优（如开启 TCP KeepAlive、指定底层拨号网卡接口以及配置多路复用 Mux 策略），使其能够从容应对桌面端、移动热共享及企业软路由等复杂网络环境。</p>

<h2>二、数据包全链路处理流程</h2>
<p>理解 Mihomo 的内部数据流转顺序，是排查所有分流异常与 DNS 故障的关键所在，完整链路如下：</p>
<ol>
  <li><strong>入站接收（Inbound）</strong>：由本地 Mixed 混合端口（同时监听 HTTP 与 SOCKS5）或虚拟网卡 TUN 接口接收操作系统送来的连接请求与数据包。</li>
  <li><strong>流量嗅探（Sniffer）</strong>：当设备通过 TUN 仅以纯 IP 形式发起连接（如无域名直连或未使用 Fake-IP）时，Sniffer 模块会读取首包中的 TLS SNI 或 HTTP Host 字段，将纯 IP 还原为真实域名，确保后续域名规则依然有效，并能自动修正部分应用缓存旧 IP 导致的误分流问题。</li>
  <li><strong>规则引擎匹配（Rule Engine）</strong>：按配置文件 <code>rules</code> 从上至下的顺序逐条匹配域名（GeoSite/MRS）、IP-CIDR（GeoIP）或进程名（Process-Name），决定连接走 <code>DIRECT</code>、<code>REJECT</code> 还是某个策略组。</li>
  <li><strong>策略组选路与出站（Outbound）</strong>：若命中代理策略组，内核根据当前选中节点或测速结果建立对应协议隧道并转发载荷。</li>
</ol>

<h2>三、TUN 协议栈、统一延迟与并发测速机制</h2>
<p>在开启 TUN 虚拟网卡模式时，Mihomo 提供了三种底层协议栈选项（<code>stack</code>）：<code>system</code>（调用操作系统原生网络栈，吞吐最高但部分系统下兼容性需调优）、<code>gvisor</code>（Google 开源的用户态网络栈，兼容性与跨平台稳定性极佳，适合容器或复杂虚拟网络）以及 <code>mixed</code>（TCP 走 system、UDP 走 gvisor 的混合模式，兼顾 TCP 高吞吐与 UDP 稳定性，是当前桌面端默认推荐选项）。用户若在特定游戏或内网环境下遇到 UDP 断流，可尝试切换协议栈类型对比测试。</p>
<p>在节点测速与拨号并发方面，Mihomo 引入了两项实用优化：一是 <code>unified-delay: true</code>（统一延迟），开启后内核会先完成外层代理握手，再单独统计发送 HTTP 204 请求到收包的时间，从而消除不同加密协议首包握手差异，让自动测速选优（<code>url-test</code>）更真实地反映链路本身延迟；二是 <code>tcp-concurrent: true</code>，当目标域名同时解析出多个 IPv4/IPv6 地址时，内核会并发发起连接并抢先采用最快握手成功的通道，有效避免单 IP 不可达或 IPv6 绕路带来的首包卡顿。此外，<code>find-process-mode</code> 支持在桌面端按需开启或关闭本地进程检索，进一步平衡分流灵活性与资源占用。</p>

<h2>四、软路由适配与旧版 Clash 内核混用故障</h2>
<p>除了桌面客户端，Mihomo 也是 OpenWrt 软路由生态（如 OpenClash、Nikki）的核心引擎，配合 <code>geodata-mode</code> 与二进制 <code>.mrs</code> 规则集，能在百元级 ARM 路由器上流畅跑满千兆分流。在家庭网络中充当旁路由网关时，Mihomo 还能接管电视盒子与游戏主机流量并内置 NTP 对时与独立加密 DNS 服务。相反，用户日常遇到的“机场订阅导入后大量节点消失”或“提示配置文件语法错误无法启动”，绝大多数源于仍在使用基于原版 Clash 内核的老旧软件（如早已停更的 Clash for Windows 旧版）。原版内核无法解析 VLESS、Hysteria2 或 <code>mrs</code> 规则集字段，遇到此类现代订阅时要么直接报错退出，要么静默丢弃所有新协议节点。升级至基于 Mihomo 内核的现代开源客户端即可彻底解决。</p>
`,

  'singbox-kernel': `
<h2>一、Sing-box 的定位与全栈模块化设计</h2>
<p><strong>Sing-box</strong> 是由同一生态核心开发者从零设计的新一代通用代理平台，采用 Go 语言编写，以纯 JSON 作为配置驱动。与 Clash 系列“以代理分流 YAML 为中心”的设计思路不同，Sing-box 将整个网络代理栈拆解为五个高度解耦的独立模块：<code>inbounds</code>（入站）、<code>outbounds</code>（出站）、<code>route</code>（路由规则）、<code>dns</code>（独立 DNS 引擎）以及 <code>experimental</code>（实验与缓存/API 接口）。这种清晰的模块边界避免了不同功能间的隐式耦合，使排查复杂网络流向变得直观可控。</p>
<p>这种工程架构使得 Sing-box 既可以作为桌面与移动端全能客户端内核（如 iOS 端的 Sing-box 官方客户端、Android 端的 SFM / NekoBox、全平台 Hiddify），也可以作为服务端多协议网关运行在 Linux VPS 上。由于所有模块共用同一套高性能异步网络调度器与内存池，Sing-box 在同时承载多个入站端口与复杂跨协议链式出站时，依然能够保持极低的上下文切换损耗与稳定的延迟抖动控制表现。</p>

<h2>二、极致的内存控制与独立 DNS 路由</h2>
<p>Sing-box 在嵌入式软路由（如低内存 OpenWrt 路由器）与移动端平台上备受推崇，核心原因在于其严苛的内存控制、紧凑的二进制结构与高效的规则检索效率：</p>
<ul>
  <li><strong>iOS 50MB 内存红线适配</strong>：苹果 iOS 系统对第三方 <code>NetworkExtension</code> 后台进程施加了极其严格的 50MB 物理内存上限，一旦超限系统会直接强杀进程导致断网。Sing-box 通过精简数据结构与推出 <strong>Rule-Set（<code>.srs</code> 二进制规则集）</strong>，将传统的数十 MB 文本/DAT 规则加载内存压缩至仅几 MB，在 iOS 与低配路由器上运行极其稳健。</li>
  <li><strong>独立的 DNS 路由模块</strong>：在 Sing-box 中，DNS 解析不再是附属于规则的简单开关，而是拥有独立于流量路由之外的 <code>dns.rules</code> 树。工程师可以精细定义“国内域名走阿里/腾讯 DoH、海外域名走 Cloudflare DoH 或 Fake-IP、特定流媒体域名走专用解锁 DNS”，彻底杜绝 DNS 泄漏与分流错乱；同时配合原生内置的 Clash API 兼容接口，用户依然可以使用 Yacd 或 Metacubexd 等可视化面板实时监控节点状态与连接流向。</li>
</ul>

<h2>三、Inbound Sniff、出站链式代理与现代协议全覆盖</h2>
<p>在协议支持维度，Sing-box 原生覆盖了 VLESS（含 Vision）、REALITY、Hysteria 2、TUIC v5、Shadowsocks 2022、WireGuard、SSH 隧道乃至 ShadowTLS 等几乎所有现代协议。同时，新版 Sing-box 将协议嗅探（<code>sniff</code>）与域名解析策略深度集成进路由动作（Route Action）中，支持按协议类型（如识别到 QUIC、BitTorrent、STUN 或 TLS SNI）直接执行劫持 DNS、直连或拒绝动作。这种统一路由动作模型避免了早期配置中入站嗅探与出站规则相互割裂的冗余设计，使配置结构更加紧凑，也显著降低了多条规则串联时的内存复制开销。</p>
<p>在多跳组网方面，Sing-box 为所有出站节点统一提供了通用的 <code>detour</code>（前置绕行）字段。只需将落地节点（例如一条用于解锁 AI 的美国静态家宽 WireGuard 或 SOCKS5 节点）的 <code>detour</code> 字段指向前置专线机场节点，即可在内核内部零外部依赖地完成“本地 → 专线入口 → 专线出口 → 落地节点 → 目标网站”的多层链式代理封装，且支持跨协议任意组合，同时还能在出站层独立绑定多路复用与 TLS 分片参数以应对复杂弱网环境。</p>

<h2>四、配置生态差异与版本迁移注意事项</h2>
<p>Sing-box 最大的上手门槛在于<strong>配置语法与 Clash YAML 完全不通用</strong>，且由于软件处于快速迭代期，不同大版本（如 1.8 到 1.10 及 1.11+）之间对废弃字段的清理极其果断（例如早期出站 <code>dns</code> / <code>block</code> 特殊出站类型已被新版路由动作 <code>action: reject</code> 与 <code>hijack-dns</code> 取代，旧版规则中的 <code>geosite</code> 内置字段也已全面迁移为外置 <code>rule_set</code>）。旧版配置文件在新内核中往往会直接报错拒绝启动。普通用户若想使用 Sing-box 客户端，需确认机场后端是否原生提供适配最新内核版本的“Sing-box 订阅格式”，或借助同步维护的现代转换模板生成合法 JSON 配置；对于自建用户，则建议使用 <code>sing-box check</code> 命令先行校验配置文件语法后再部署重启。</p>
`,

  'clash-verge-rev': `
<h2>一、Clash Verge Rev 的技术栈与架构优势</h2>
<p><strong>Clash Verge Rev</strong> 是目前 Windows、macOS 与 Linux 桌面端最主流的开源图形化代理客户端，由社区在原 Clash Verge 项目基础上持续迭代维护。与早期基于 Electron 框架开发的客户端（打包体积动辄上百 MB、后台静默内存占用常超过 300MB）不同，Clash Verge Rev 采用 <strong>Tauri（Rust 后端 + 系统原生 WebView 前端）</strong> 架构重构，不仅安装包体积精简至十几 MB，而且在长时间挂机运行下的内存泄漏风险大幅降低。</p>
<p>借助 Rust 的高性能系统调度与轻量级 WebView 渲染，Clash Verge Rev 在保持现代化界面交互的同时，大幅降低了桌面闲置内存占用与冷启动时间。软件本身作为 GUI 调度壳，通过 Sidecar 机制在后台拉起并管理 <strong>Mihomo（Clash.Meta）</strong> 内核进程，并通过本地 RESTful API 与内核实时同步流量监控、实时连接列表与日志流。此外，软件原生支持深色主题、多语言界面、系统托盘快捷切换节点与策略组，以及云端 WebDAV 配置备份，极大提升了跨设备同步个人自定义规则的便利性。</p>

<h2>二、服务模式（Service Mode）与免提权 TUN</h2>
<p>在 Windows 与 macOS 操作系统中，创建三层虚拟网卡（TUN 模式）并修改系统全局路由表需要管理员（Administrator / Root）最高权限。如果每次启动客户端都弹出烦人的 UAC 提权确认框，或者以管理员身份运行整个 GUI 导致无法拖拽文件进浏览器，都会严重影响日常体验与系统安全性。</p>
<p>Clash Verge Rev 通过内置的 <strong>Clash Verge Service（系统级后台守护服务）</strong> 优雅地解决了这一工程痛点：用户只需在设置中首次授权安装该系统服务，此后即便桌面 GUI 界面以普通用户权限运行，也能通过进程间通信安全地请求后台服务拉起高权限 Mihomo 内核开启 TUN 虚拟网卡，实现开机静默自启与无缝切换。对于多用户共用电脑或追求软件运行安全性的环境，这种前后端权限分离架构也比直接以管理员身份运行整个网页渲染界面更加规范。</p>

<h2>三、Profiles 订阅管理、Merge 覆写与内核热切换</h2>
<p>除了基础的导入订阅与节点测速外，Clash Verge Rev 提供了极度灵活的本地配置覆写（Profiles Enhancement）能力，无需每次更新机场订阅后手动重新修改 YAML 文件：</p>
<ul>
  <li><strong>全局扩展配置（Merge）</strong>：允许用户通过 YAML 片段追加或覆盖机场下发的 DNS、TUN 开关或自定义规则（<code>prepend-rules</code>），每次更新订阅时自动合并生效。</li>
  <li><strong>JavaScript 扩展脚本（Script）</strong>：支持编写标准 JS 函数动态遍历修改机场节点列表、按正则批量重命名或注入自定义策略组，非常适合高阶玩家进行精细化分流治理。</li>
  <li><strong>内核版本自由切换</strong>：在软件设置中支持一键切换 Mihomo 正式版（Release）与最新开发测试版（Alpha），既保证了日常使用的稳定性，又方便技术用户第一时间体验新协议补丁。</li>
</ul>
<p>同时，软件内置了实时连接监控、WebSocket 实时日志分级过滤与分流规则命中测试器，遇到某网页打不开时只需在“连接（Connections）”面板搜索域名，即可一眼看出该请求究竟走了哪条规则、分配到了哪个节点以及是否存在 DNS 解析异常，甚至可以直接手动一键断开异常卡死的旧连接。</p>

<h2>四、官方获取渠道核验与防假冒规范</h2>
<p>由于代理客户端拥有接管全机流量的最高权限，近年来搜索引擎中充斥着大量植入木马、窃取钱包或劫持流量的仿冒“中文官网”与第三方破解打包站。获取 Clash Verge Rev 时，必须严格核验并仅从其官方 GitHub Releases 仓库下载对应系统架构（如 Windows x64 / arm64、macOS Apple Silicon / Intel）的安装包，切勿通过非官方网盘或广告推广链接下载；下载后亦可核对官方发布的 SHA256 校验值以确保安装包未被二次篡改。在日常版本升级时，建议优先使用软件内置的官方更新通道或自行前往仓库核对发布日志，避免在未知来源站点下载所谓的“整合去广告绿色版”。</p>
`,

  'shadowrocket-client': `
<h2>一、Shadowrocket 的平台定位与系统架构</h2>
<p><strong>Shadowrocket</strong>（中文社区俗称“小火箭”）是苹果 iOS 与 iPadOS 平台上最具代表性的规则代理客户端，同时原生兼容搭载 Apple Silicon（M 系列芯片）的 macOS 桌面设备。在苹果生态高度封闭的沙盒机制下，Shadowrocket 以极小的安装包体积、极高的稳定性以及几乎全栈式的协议支持，成为移动端科学上网的标杆工具。其一次买断的授权模式与长期紧跟社区前沿协议的更新节奏，使其在苹果用户群体中拥有极高的装机率。</p>
<p>在底层实现上，Shadowrocket 严格遵循苹果官方的 <strong>NetworkExtension（<code>NEPacketTunnelProvider</code>）</strong> 框架。开启连接时，系统会在内核创建一条独立的 <code>utun</code> 虚拟网络接口，将全机流量引导至该扩展进程进行规则匹配、DNS 解析与加密封装转发。同时，软件还提供了本地代理共享开关，允许同局域网下的其他设备将网关或 HTTP 代理指向该 iPhone/iPad 的局域网地址以临时共享节点网络。</p>

<h2>二、50MB 内存红线与本地规则引擎</h2>
<p>iOS 操作系统对后台运行的 NetworkExtension 扩展进程设置了极其严苛的 <strong>50MB 物理内存硬限制</strong>，一旦内存泄漏或加载了过于庞大的规则集超出阈值，系统内核会立即强杀隧道进程（表现为顶部 VPN 图标突然消失断网）。Shadowrocket 凭借其高度优化的 C/Objective-C 底层网络引擎，在加载数万条域名规则、开启 Fake-IP 与 TLS 嗅探的情况下，依然能将内存控制在安全水位线以下，长时间息屏待机也能保持连接不断。</p>
<p>协议支持方面，Shadowrocket 紧跟社区前沿，原生支持 Shadowsocks（含 SS 2022）、VMess、VLESS（含 Vision）、Trojan、REALITY、Hysteria 2、TUIC v5、WireGuard 以及链式代理（前置代理跳转），且支持导入标准兼容格式的多规则配置与 <strong>模块（Module）</strong> 复写（如去广告、域名重写与 MITM 脚本）。对于拥有多个机场订阅的用户，Shadowrocket 同样允许将多个独立订阅按文件夹分组管理，并开启并发延迟测速或故障转移策略组，在手机端即可完成以往需要桌面端才能实现的精细分流。</p>

<h2>三、连通性测试口径与按需连接自动化</h2>
<p>许多刚接触小火箭的用户常对测速数字感到困惑，根源在于软件设置中的“连通性测试方式”存在三种截然不同的测量口径：</p>
<ul>
  <li><strong>TCP</strong>：仅测试本地设备到节点服务器 IP 端口的三次握手耗时。在专线或国内中转机场环境下，这仅仅测出了“本地到国内入口机”的延迟，即便节点落地机已彻底断网，TCP 测试依然会显示 20ms 绿字。</li>
  <li><strong>CONNECT</strong>：建立代理隧道并向测试目标发起 HTTP CONNECT 握手，但未完整下载响应体。</li>
  <li><strong>URL</strong>：通过节点完整发起一次真实的 HTTP 请求（如访问 <code>gstatic.com/generate_204</code>）并等待返回状态码。只有选择 <strong>URL 测试模式</strong>，测出的毫秒数才真正包含跨境链路、加密握手与落地机出口的完整可用性。</li>
</ul>
<p>在日常省电与自动化方面，Shadowrocket 完整支持 iOS 系统的“按需连接（On Demand）”与苹果“快捷指令（Shortcuts）”联动。用户可以配置“连入家庭特定 Wi-Fi 时自动断开代理（例如家中有软路由透明代理）”，而在切换至蜂窝网络或公共 Wi-Fi 时自动拉起隧道，避免双重代理导致网速折损与电池无谓消耗。</p>

<h2>四、正版获取规范与国区仿冒风险</h2>
<p>受限于地区合规政策，正版 Shadowrocket 早已从中国大陆区 App Store 下架，仅在美区、港区、日区等海外 App Store 正常售卖。当前国区商店中搜索“小火箭”出现的同名或高仿图标软件，全都是借机诱导内购订阅或内置恶意广告的仿冒垃圾应用。用户切勿在国区下载此类仿冒品，也不要轻信他人共享的来历不明 Apple ID（避免设备被远程锁定），应使用个人注册的海外区 Apple ID 购买正版。安装完成后，可通过定期导出完整本地配置与规则备份至 iCloud 或加密网盘，防止更换新手机时丢失长期积累的自定义规则与模块。</p>
`,

  'v2rayn-client': `
<h2>一、v2rayN 的多内核调度器架构</h2>
<p><strong>v2rayN</strong> 是 Windows（以及通过 .NET 跨平台支持的 Linux 与 macOS）平台上历史最悠久、技术自由度最高的开源代理前端之一。与早期仅绑定单一 V2Ray 核心不同，现代版本的 v2rayN 已经演化为一个强大的<strong>多内核统一调度器</strong>：用户可以在同一套图形界面中，自由选择由 <strong>Xray-core</strong>、<strong>Mihomo（Clash.Meta）</strong> 或 <strong>Sing-box</strong> 来实际执行流量转发，甚至支持按节点协议类型自动指派最擅长的内核进程协同工作。</p>
<p>软件本身不负责数据包加解密，而是根据用户选定的节点协议、路由规则与 TUN 开关，动态生成对应内核格式的临时配置文件（如 Xray JSON 或 Sing-box JSON），随后在后台拉起核心进程完成网络接管，并将实时日志与流量统计回显至界面。对于习惯自行购买海外 VPS 搭建节点的技术用户而言，v2rayN 提供了直观的表单编辑器与分享链接/二维码一键导入导出功能，能够快速核对 UUID、Flow、Fingerprint 与 PublicKey 等关键参数。</p>

<h2>二、真连接延迟与路由规则精细控制</h2>
<p>v2rayN 在工程调试与自建节点验证场景中具有独特优势，主要体现在两项核心功能上：</p>
<ul>
  <li><strong>区分“TCP Ping”与“测试真连接延迟”</strong>：v2rayN 允许分别执行纯 TCP 端口探测与真实的代理 HTTP 204 探测（真连接延迟）。排查自建节点故障时，如果 TCP Ping 正常但真连接返回 <code>-1</code> 或超时，往往能立刻定位到是 UUID 错误、TLS 证书不匹配、系统时间偏差或远端防火墙拦截，而非服务器宕机。</li>
  <li><strong>灵活的内置路由与自定义配置</strong>：v2rayN 内置了开箱即用的国内外分流路由集合（如绕过大陆与局域网模式），同时也支持导入自定义路由 JSON 规则或直接指定使用完整的第三方核心配置文件，方便开发者验证 Xray 最新的实验性传输参数（如刚发布的 XHTTP 或特定流控补丁）。</li>
</ul>

<h2>三、三种系统代理状态、局域网共享与 TUN 接管</h2>
<p>在日常使用中，v2rayN 底部状态栏提供了清晰的“系统代理”切换选项：“清除系统代理”会彻底关闭浏览器系统代理接管；“自动配置系统代理”会向 Windows 注册表写入本地混合监听端口（默认通常为 <code>10808</code> SOCKS5 与 <code>10809</code> HTTP）；而“不改变系统代理”则适合配合浏览器插件（如 SwitchyOmega）或开启软件内置的 <strong>Enable TUN</strong> 虚拟网卡模式使用（注意开启 TUN 需以管理员权限运行或配置提权服务）。</p>
<p>此外，v2rayN 还支持一键开启“允许来自局域网的连接”，将本地代理端口绑定至 <code>0.0.0.0</code>。配合同一局域网内的手机、平板或游戏主机（如 Switch/PS5）手动填写电脑的局域网 IP 与端口，即可让不方便安装客户端的设备共享电脑端的加密代理与规则分流能力，在家庭多设备临时调试时非常实用。对于需要长期挂机稳定运行的用户，软件还支持设置开机自动启动、静默最小化至系统托盘以及按流量或时间自动切换备用路由策略。</p>

<h2>四、发行包版本差异与常见端口冲突</h2>
<p>新手从 GitHub 下载 v2rayN 时最容易踩的坑是下载了不含内核的“基础版压缩包（如仅数 MB 的纯前端包）”，解压运行后发现所有节点均无法启动并提示找不到核心文件。首次安装建议直接下载包含完整内核的发行包（如带 <code>With-Core</code> 标识的压缩包），或按提示通过软件内“检查更新”下载对应内核。同时，v2rayN 基于 .NET 运行时开发，部分精简版 Windows 系统若缺少对应版本的 .NET Desktop Runtime，启动时会弹出运行库缺失提示，需按指引安装官方运行库。</p>
<p>此外，若电脑上同时安装了其他代理软件或之前异常崩溃导致旧核心进程残留，极易出现本地 <code>10808</code> 端口被占用的报错，此时在任务管理器结束残留内核进程或更换本地监听端口即可恢复；若长期使用中发现订阅更新失败，可先检查软件设置的更新代理通道是否被错误指向了已失效的端口。</p>
`,

  'system-proxy': `
<h2>一、系统代理模式的底层实现机制</h2>
<p><strong>系统代理（System Proxy）</strong> 是桌面端代理客户端最基础、对操作系统侵入最小的工作模式。开启后，客户端会在本地回环地址（<code>127.0.0.1</code>）监听一个或多个代理端口（例如 Mihomo 默认的 <code>7890</code> Mixed 端口，同时支持 HTTP CONNECT 与 SOCKS5 协议），随后调用操作系统 API 修改网络配置，向所有应用程序广播：“请将网络请求先发往此本地端口”。由于无需安装内核级虚拟网卡驱动，也不会改写物理网卡路由表，系统代理在公司受限办公电脑或追求零网络栈干扰的轻量浏览场景中尤为安全可靠。</p>
<p>在不同操作系统中，这一广播机制的具体载体如下：</p>
<ul>
  <li><strong>Windows</strong>：修改当前用户注册表路径 <code>HKCU\Software\Microsoft\Windows\CurrentVersion\Internet Settings</code> 下的 <code>ProxyEnable</code>（设为 1）、<code>ProxyServer</code>（填入 <code>127.0.0.1:7890</code>）以及 <code>ProxyOverride</code>（绕过列表，如内网段和 <code>&lt;local&gt;</code>）。</li>
  <li><strong>macOS</strong>：通过 <code>networksetup</code> 命令针对当前活跃的网络接口（如 Wi-Fi 或以太网）分别写入 Web 代理（HTTP）、安全 Web 代理（HTTPS）与 SOCKS 代理设置。</li>
</ul>

<h2>二、为什么浏览器有效而命令行/游戏无视系统代理</h2>
<p>系统代理本质上只是一份<strong>“礼貌性的应用层建议”</strong>，操作系统内核网络栈并不强制执行它。现代浏览器（Chrome、Edge、Safari）以及遵循系统网络库的软件会主动读取上述注册表或系统设置，从而顺利通过代理访问海外网页。此外，部分跨平台框架（如基于 Electron 开发的桌面聊天工具或代码编辑器）通常提供独立的网络设置开关，若发现其未跟随系统代理，可在软件内部设置中显式勾选“使用系统代理”或手动填入本地代理端口。</p>
<p>然而，大量开发者工具与桌面应用默认<strong>忽略系统代理设置</strong>，直接向网卡发起直连请求，典型代表包括：Windows CMD/PowerShell、macOS 终端中的 <code>curl</code> / <code>git</code> / <code>npm</code> / <code>pip</code>、部分 Python 脚本、Docker 容器引擎以及绝大多数网络游戏客户端。因此，“开启系统代理后网页能上谷歌，但终端拉取 GitHub 代码依然超时”是最常见的工程误区，排查时切勿误以为节点本身已失效。</p>

<h2>三、终端环境变量、Bypass 绕过列表与 PAC 脚本</h2>
<p>在不开启 TUN 虚拟网卡的情况下，若想让命令行工具走代理，最标准的做法是在终端会话或配置文件（如 <code>.zshrc</code> 或 PowerShell Profile）中注入环境变量：</p>
<ul>
  <li><code>export http_proxy=http://127.0.0.1:7890</code></li>
  <li><code>export https_proxy=http://127.0.0.1:7890</code></li>
  <li><code>export all_proxy=socks5://127.0.0.1:7890</code></li>
</ul>
<p>对于本地开发场景，同样建议合理维护系统代理的<strong>绕过列表（ProxyOverride / Bypass）</strong>，将 <code>localhost</code>、<code>127.*</code>、<code>10.*</code>、<code>192.168.*</code> 等局域网与本地回环地址排除在代理之外，避免调试本地 Web 服务或公司内网 Git 仓库时流量被错误送入代理端口导致报错。此外，早期客户端常提供基于 <strong>PAC（Proxy Auto-Config）</strong> 的自动代理脚本模式，通过一段本地 JavaScript 函数 <code>FindProxyForURL(url, host)</code> 让浏览器自行判断走直连还是代理。但在现代客户端中，由于分流决策已全部下沉至客户端本地规则引擎（且支持规则集与 Fake-IP），固定端口指向本地客户端的方式已基本取代传统的复杂 PAC 脚本。</p>

<h2>四、异常退出导致断网与 UWP 应用沙盒限制</h2>
<p>使用系统代理最常见的故障是：软件未正常退出（如直接强制断电或任务管理器杀掉客户端主进程），导致系统注册表里的 <code>127.0.0.1:7890</code> 开关未被清理复位。此时重新开机后，浏览器仍试图把所有请求发往已无人监听的 7890 端口，表现为“微信能用但所有网页全部提示代理服务器无响应”。只需在系统网络设置中手动关闭代理开关，或重新打开并正常退出一次客户端即可恢复。另外在 Windows 系统中，部分微软商店 UWP 应用受限于“网络隔离（Loopback Exemption）”沙盒机制，默认禁止访问本地 <code>127.0.0.1</code> 回环端口，遇到此类软件无法联网时需使用客户端内置的“UWP 回环解除”工具或直接切换为 TUN 模式。同时，若局域网内其他电脑或企业内网管理策略强制下发了组策略锁死代理设置，系统代理开关可能会在几秒后被自动重置，此时亦需改用虚拟网卡模式。</p>
`,

  'tun-mode': `
<h2>一、TUN 虚拟网卡的工作原理</h2>
<p><strong>TUN（Network TUNnel）模式</strong> 是工作在 OSI 第三层（网络层）的全局/分流接管方案，能够彻底解决“系统代理对终端、游戏和部分桌面软件无效”的痛点。开启 TUN 模式后，代理客户端会借助驱动（Windows 下为 <code>wintun.dll</code>，macOS/Linux 下为内核原生 <code>utun</code>/<code>tun</code> 接口）在操作系统中创建一张真实的虚拟网卡。对于所有运行在该设备上的应用而言，这张虚拟网卡与物理网卡在接口形态上毫无区别，因此无论应用是否支持 HTTP/SOCKS5 代理协议，其发出的全部 TCP 与 UDP 流量都会被强制接管。</p>
<p>随后，客户端自动修改操作系统的路由表（<code>auto-route</code>），插入两条覆盖全网的精准路由规则：<code>0.0.0.0/1</code> 与 <code>128.0.0.0/1</code>（两者合起来恰好覆盖整个 IPv4 地址空间，且子网掩码前缀长度大于默认的 <code>0.0.0.0/0</code>，因此在路由表最长前缀匹配中优先级更高，又不会直接破坏原有的物理网卡默认网关记录）。由此，设备上<strong>任何进程</strong>发出的 IP 数据包都会被操作系统内核强制送入虚拟网卡。在 IPv6 双栈环境下，内核同样会注入相应的 <code>::/1</code> 与 <code>8000::/1</code> 路由条目（或按配置拦截 IPv6 流量），确保双栈请求均处于规则控制之下。</p>

<h2>二、用户态协议栈重组、DNS 劫持与流量转发</h2>
<p>进入虚拟网卡的是原始的三层 IP 数据包，而代理隧道通常需要发送四层的 TCP 流或 UDP 数据报。因此，代理内核必须运行一套协议栈（如 Mihomo/Sing-box 中的 <code>gVisor</code>、<code>System</code> 或 <code>Mixed</code> 栈）将这些原始 IP 包重组还原为 TCP/UDP 会话，提取目标 IP 与端口（或结合 Sniffer 嗅探 TLS SNI 域名），再交由规则引擎决定是走远端代理节点，还是直接绑定物理出口网卡（<code>auto-detect-interface</code>）直连放行。</p>
<p>同时，由于部分软件（如终端或游戏）会绕过系统 DNS 设置直接向外部 53 端口发送明文 UDP DNS 查询，TUN 模式通常配合 <code>dns-hijack: ["any:53"]</code> 使用——即把所有发往任意 IP 53 端口的 DNS 数据包在虚拟网卡层强行拦截并转交给代理内核内部的 DNS 引擎处理，从而在接管全机流量的同时彻底杜绝本地 DNS 泄漏。需要注意的是，如果浏览器的“安全 DNS（DoH）”功能处于开启状态，浏览器会跳过 53 端口直接通过 HTTPS 443 端口向外部 DoH 服务器发起解析，此时需确保对应 DoH 域名也被规则正常接管或干脆关闭浏览器自带 DoH 交由 TUN 统一调度。</p>

<h2>三、与系统代理叠加及路由环路隐患</h2>
<p>在实际使用中，TUN 模式与系统代理模式通常<strong>只需开启其一</strong>。虽然现代客户端在同时开启两者时能正常处理本地回环，但若配置不当或叠加了多款 VPN/加速器软件，极易引发路由异常：</p>
<ul>
  <li><strong>Docker / WSL2 与局域网访问冲突</strong>：在 Windows 下使用 WSL2 或 Docker Desktop 时，虚拟网卡的路由劫持有时会拦截宿主机与虚拟机之间的内部通信网段（如 <code>172.16.0.0/12</code> 或 <code>192.168.0.0/16</code>），需要在配置中确认私有网段已正确排除（<code>route-exclude-address</code>）。</li>
  <li><strong>物理网卡绑定防环路</strong>：若代理客户端发往远端服务器的加密流量没有绕过虚拟网卡本身（未设置路由排除或未绑定真实物理网卡接口），数据包就会再次掉进 TUN 网卡形成死循环，导致瞬间断网与 CPU 飙升。</li>
</ul>

<h2>四、权限要求、进程分流与 MTU 调优</h2>
<p>由于创建虚拟网卡和改写系统路由表属于高危内核级操作，桌面端开启 TUN 模式必须具备管理员权限（通常通过 Clash Verge Service 等后台服务静默提权，或以管理员身份运行客户端）。开启 TUN 后，客户端还能够准确获取发起每条连接的本地进程名或安卓应用包名，从而实现类似“仅让某款游戏或终端走节点、微信与网盘进程强制直连”的精准进程级分流。若开启 TUN 后发现能打开普通网页但上传大文件或访问特定站点卡死，可适当将 TUN 接口的 <code>mtu</code> 从默认 9000/1500 调低至 <strong>1400–1420</strong>，以避免叠加封装后在宽带 PPPoE 链路上产生分片丢包；同时在 macOS 或 Windows 休眠唤醒后若偶发虚拟网卡假死，重启一次 TUN 开关即可重建路由表。</p>
`,  'rule-routing': `
<h2>一、规则分流引擎的“自上而下短路求值”原则</h2>
<p><strong>规则分流（Rule Mode）</strong> 是现代科学上网客户端最核心的日常工作模式。与传统 VPN 不加区分地接管所有流量不同，规则模式允许客户端内置一个本地路由引擎，依据目标域名、IP 网段、端口或发起请求的进程名称，自动实现“国内网站直连、海外服务走代理、特定 AI/流媒体走指定地区节点”的精细化调度。</p>
<p>几乎所有主流内核（Mihomo、Sing-box、Shadowrocket）的规则匹配均严格遵循<strong>自上而下、首个命中即终止（First-Match）</strong>的短路求值原则。配置列表中越靠前的规则优先级越高；一旦某条请求命中了第 3 条规则，引擎就会立即执行该规则指定的策略并停止继续向下匹配，因此精细化的特例规则（如特定进程直连或指定域名走美国节点）必须放在通用兜底规则之前。同时，这种短路特性也意味着将高频访问的国内规则前置，能够有效减少整体规则树的平均遍历次数。</p>

<h2>二、核心规则类型与匹配顺序陷阱</h2>
<p>在实际配置文件中，工程师常组合使用以下几类基础规则，其性能开销与触发时机各有差异：</p>
<ul>
  <li><strong>域名类规则（<code>DOMAIN</code>、<code>DOMAIN-SUFFIX</code>、<code>DOMAIN-KEYWORD</code>）</strong>：完全在内存中进行字符串或前缀树比对，匹配速度最快且无需发起外部网络查询。建议优先将精确匹配（<code>DOMAIN</code>）和后缀匹配（<code>DOMAIN-SUFFIX</code>）置于顶部，尽量少用全字扫描的关键词匹配（<code>DOMAIN-KEYWORD</code>），以防误伤正常域名。</li>
  <li><strong>规则集引用（<code>RULE-SET</code> / <code>GEOSITE</code>）</strong>：将成千上万条归类好的域名（如 OpenAI、GitHub、Microsoft 或 CN 国内域名）打包为外部规则集或二进制集合，既保持配置文件整洁，又能通过定期自动更新保持规则时效性。</li>
  <li><strong>IP 网段类规则（<code>IP-CIDR</code>、<code>GEOIP</code>）</strong>：按目标 IP 地址归属段进行匹配。但需特别注意：如果客户端收到的请求是域名形式且尚未解析出真实 IP，遇到 <code>IP-CIDR</code> 或 <code>GEOIP</code> 规则时，内核就会被迫暂停匹配并<strong>现场触发一次本地 DNS 解析</strong>以获取目标 IP，这不仅会增加数十至数百毫秒的首包延迟，还可能引发本地 DNS 泄漏。</li>
</ul>

<h2>三、no-resolve 参数的工程价值</h2>
<p>为了解决上述域名请求提前触发 DNS 解析的问题，现代规则语法普遍为 IP 类规则提供了 <code>no-resolve</code> 修饰符（常见于国内网段规则如 <code>GEOIP,CN,DIRECT,no-resolve</code>）。加上 <code>no-resolve</code> 后，当纯域名请求经过该规则时，内核发现当前尚无 IP 结果，会直接跳过该 IP 规则继续向下匹配（最终交由兜底规则送往远端落地机解析 IP）；只有当客户端收到的本身就是纯 IP 连接（例如 P2P 软件或直连 IP 的游戏）时，才会触发该 IP 规则匹配。这在 Fake-IP 模式下尤为关键，能够防止客户端为每一条海外域名请求额外消耗一次本地真实 DNS 查询往返。</p>

<h2>四、进程规则、组合条件与 MATCH 兜底逻辑</h2>
<p>除了域名与 IP 维度的匹配，现代代理内核在开启 TUN 模式后还支持基于本机发起连接的进程名称（<code>PROCESS-NAME</code>，如 <code>curl.exe</code> 或 <code>Code.exe</code>）或进程路径进行直接分流，甚至可以通过逻辑与/或/非组合规则（<code>AND</code> / <code>OR</code> / <code>NOT</code>）精细控制诸如“仅当目标为海外 IP 且端口为 443 时走高速节点，大流量 BT 端口直接拒绝”的复杂策略。不过，由于获取本地进程名需要查询操作系统套接字表，高频并发下会带来轻微 CPU 消耗，在纯系统代理模式或远端路由器环境下通常不启用进程规则。</p>
<p>规则列表的最后一行固定为兜底规则（在 Clash/Mihomo 中写为 <code>MATCH,Proxy</code>，在 Shadowrocket 中写为 <code>FINAL</code>），用于接管所有未被前面任何一条规则命中的未知流量。当前主流配置主要分为“白名单思维（前面放行所有已知国内域名与国内 IP，最后 <code>MATCH</code> 全部走代理）”与“黑名单思维（仅代理已知被墙域名，最后 <code>MATCH</code> 走直连）”。对于需要流畅访问大量海外新兴 AI 与开发文档的用户，白名单思维的防漏判稳定性远高于黑名单。</p>
`,

  'global-vs-direct': `
<h2>一、三种核心出站模式的行为边界</h2>
<p>几乎所有代理客户端的主界面顶部都提供三个核心模式切换按钮：<strong>规则（Rule）</strong>、<strong>全局（Global）</strong> 与 <strong>直连（Direct）</strong>。理解它们在内核路由层的真实行为差异，是避免日常使用卡顿与流量异常消耗的基础。</p>
<p>在 <strong>规则模式（Rule）</strong> 下，内核会严格逐行执行配置文件中的分流规则树；而在 <strong>全局模式（Global）</strong> 下，内核直接跳过所有 <code>rules</code> 分流规则（部分客户端仅保留极少数的局域网私有 IP 旁路），将所有外部请求一股脑转发至 <code>GLOBAL</code> 策略组当前选定的节点。至于 <strong>直连模式（Direct）</strong>，内核同样跳过代理分流，将所有请求直接交由本地物理网卡发出（<code>DIRECT</code>），完全不消耗机场节点的海外转发流量。</p>

<h2>二、长期开启全局模式的四大副作用</h2>
<p>不少新手误以为“开启全局模式代表所有软件都能科学上网、速度更快”，长期将客户端锁定在 Global 模式，这在实际使用中会引发一系列负面问题：</p>
<ul>
  <li><strong>国内站点延迟暴涨</strong>：访问淘宝、微信、B站或公司内网系统时，数据包必须先绕道海外节点（例如日本或美国）再绕回国内服务器，物理往返延迟瞬间从 20ms 暴涨至 200ms 以上，视频加载与网页打开反而明显变慢。</li>
  <li><strong>付费流量无谓消耗</strong>：刷高清国内长视频、下载国内网盘或系统更新包全部走海外机场流量计费，若节点带有 2× 或 3× 高倍率，套餐流量会在极短时间内耗尽。</li>
  <li><strong>触发金融与账号异地风控</strong>：国内网银、支付宝、政务平台或游戏账号突然检测到登录出口 IP 位于海外数据中心，极易触发安全验证、限制交易甚至临时冻结风险。</li>
</ul>

<h2>三、直连模式与“完全退出软件”的区别</h2>
<p>很多用户疑惑：既然直连模式不走代理，它和直接退出代理客户端有什么不同？事实上，在直连模式下，<strong>客户端内核依然在接管本地网络入口（系统代理端口或 TUN 网卡）</strong>，所有请求依然经过客户端内置的 DNS 模块处理与连接日志记录，只是最终出站动作统一设为 <code>DIRECT</code>。</p>
<p>因此，直连模式的真正工程用途是“在保留客户端日志监控与自定义加密 DNS 的前提下，临时验证纯本地宽带连通性”；如果遇到本地网络彻底异常或需要彻底释放虚拟网卡，仍需关闭 TUN/系统代理开关或退出软件。对于需要排查网页加载缓慢究竟是本地宽带波动还是代理节点故障的用户，切换至直连模式观察实时连接日志是一种非常高效的方法。</p>

<h2>四、全局模式的正确排障用法与误区澄清</h2>
<p>在标准运维排障流程中，全局模式唯一推荐的使用场景是<strong>“分流规则盲区定位”</strong>：当您发现某个冷门海外科研网站在规则模式下始终打不开或提示地区受限，怀疑是本地分流规则漏判导致该域名走了直连时，可以临时切换至全局模式刷新页面（注意在 Clash/Mihomo 中需同时检查 <code>GLOBAL</code> 策略组里选中的具体节点，而非只看规则策略组）。若全局模式下立刻恢复正常，即可百分之百确定是规则集缺失，随后在规则中添加一条该域名的后缀规则即可切回规则模式长期使用。</p>
<p>此外，不少用户误以为“全局模式能够解决命令行或游戏不走代理的问题”。实际上，决定哪些软件的流量能进入客户端的是<strong>系统代理与 TUN 模式的接管范围</strong>，而非规则/全局/直连这三个路由模式开关；如果终端本身没有配置代理环境变量且未开启 TUN 模式，即便切到全局模式，命令行流量依然不会经过客户端。因此，日常保持在“规则模式”配合按需开启的虚拟网卡，才是兼顾效率与安全的最优解。</p>
`,

  'fake-ip': `
<h2>一、Fake-IP 机制的核心痛点解决</h2>
<p>在传统代理工作流中，本地浏览器输入一个域名后，必须先向 DNS 服务器发起查询并等待真实 IP 返回，才能发起 TCP 握手与代理转发。即使配置了国内直连或加密 DoH，一旦查询海外域名时遇到本地运营商 DNS 污染，或者跨国查询海外 DoH 耗时超过 200ms，整个网页的首屏打开就会被严重拖慢，甚至因拿到被污染的假 IP 而导致后续代理分流失败，在高频加载多域名现代网页时体感尤为明显。</p>
<p><strong>Fake-IP 机制</strong> 通过彻底颠覆本地 DNS 解析流程，将“本地等待真实解析”变为“0ms 瞬间虚拟应答，远端落地按需解析”，成为 Mihomo、Sing-box 与 Shadowrocket 默认推荐的高效 DNS 方案，同时从根本上消除了跨国查询时的本地解析超时风险。</p>

<h2>二、RFC 2544 保留网段与双端映射原理</h2>
<p>Fake-IP 的工作流程由客户端内置的 DNS 劫持服务器与内存映射表协同完成：</p>
<ol>
  <li><strong>拦截与瞬间返回虚拟 IP</strong>：客户端在本地监听 DNS 请求（通常为 <code>198.18.0.1</code> 或本地 53/1053 端口）。当浏览器查询 <code>github.com</code> 时，客户端并不向互联网发送任何 DNS 查询包，而是立即从 IANA 专门为基准测试保留的私有网段 <code>198.18.0.0/16</code> 中按顺序分配一个虚拟 IP（例如 <code>198.18.0.15</code>），以低于 1 毫秒的速度直接返回给浏览器。</li>
  <li><strong>维护本地 LRU 映射表</strong>：客户端在内存中将 <code>198.18.0.15 ↔ github.com</code> 这对映射关系写入最近最少使用（LRU）缓存表。</li>
  <li><strong>域名随首包送往远端解析</strong>：紧接着浏览器向 <code>198.18.0.15:443</code> 发起 TCP 连接，数据进入代理内核（如 TUN 网卡）。内核识别到目标属于 <code>198.18.0.0/16</code> 网段，立刻查表将其还原为原始域名 <code>github.com</code>，匹配域名规则后将<strong>域名字符串本身</strong>通过加密隧道发送给海外落地节点。最终由海外落地机在当地以低延迟、无污染的方式解析出真实 IP 并发起访问。</li>
</ol>
<p>如果该域名在分流规则中命中了 <code>DIRECT</code>（如国内网站），客户端内核则会在本地向预设的国内真实 DNS（如 <code>223.5.5.5</code>）发起解析并直连访问。更值得注意的是，部分现代内核还支持在配置文件中将国内域名加入 <code>fake-ip-filter</code>，使得国内网站从一开始就绕过虚拟 IP 分配机制，直接返回真实的国内 CDN 边缘 IP，从而进一步降低国内视频与网盘服务的本地解析误差。</p>

<h2>三、fake-ip-filter 排除列表与持久化缓存</h2>
<p>并非所有软件都能完美适配虚拟 IP。某些特定的桌面客户端、局域网硬件服务、Windows 网络状态检测域名（如 <code>msftconnecttest.com</code>）、苹果系统推送服务、NTP 时间校准域名以及部分强依赖真实 IP 进行 P2P 打洞的游戏或语音软件，如果拿到了 <code>198.18.x.x</code> 假地址就会出现异常报错或登录失败。因此，完善的配置文件必须维护一份 <code>fake-ip-filter</code> 排除列表，强制要求列表内的域名绕过 Fake-IP 分配，直接由本地真实 DNS 返回真实 IP。</p>
<p>另外，为了防止客户端重启后内存中原有的虚拟 IP 映射表丢失导致正在运行的程序（如长连接聊天软件）因旧 IP 失效而短暂断网，现代内核（如 Mihomo 与 Sing-box）普遍支持开启 <code>store-fake-ip: true</code>，将 Fake-IP 映射表持久化写入本地缓存数据库（<code>cache.db</code>），即使软件重启也能无缝延续原有映射关系；同时用户还可以在配置中自由调整 <code>fake-ip-range</code> 网段边界，避免与公司 VPN 占用的私有地址发生冲突。</p>

<h2>四、关闭客户端后的浏览器 DNS 缓存残留</h2>
<p>Fake-IP 最常见的新手困惑发生在“关闭代理软件之后”：由于浏览器（如 Chrome 内部 DNS 缓存）或操作系统缓存了刚才分配的 <code>198.18.0.15</code>，当用户突然退出代理软件直接上网时，浏览器仍试图连接这个已无人接管的保留虚拟 IP，导致短时间内部分网页打不开。通常只需等待几十秒缓存过期、重启浏览器、或手动清理操作系统 DNS 缓存（在 Windows 终端执行 <code>ipconfig /flushdns</code>）即可立即恢复正常访问。此外，由于 Fake-IP 返回的是虚拟地址，在本地终端执行 <code>ping</code> 或 <code>nslookup</code> 时也会看到 <code>198.18.x.x</code> 响应，属于正常机制设计而非节点故障。</p>
`,

  'redir-host': `
<h2>一、Redir-Host 模式的工作流程</h2>
<p>与通过虚拟地址绕过本地解析的 Fake-IP 相对，<strong>Redir-Host（重定向主机）</strong> 是最为传统且贴近标准网络协议栈的真实 DNS 解析模式。在 Redir-Host 模式下，当操作系统或浏览器发起域名解析请求时，代理客户端内置的 DNS 模块会切实向配置好的上游 DNS 服务器发起真实查询，等待上游返回真实的公网 IPv4/IPv6 地址，再将该真实 IP 原封不动地交给本地应用程序。正因如此，系统日志与抓包工具中看到的每一条目标地址均与互联网实际服务器 IP 一一对应，非常便于进行传统的连通性审计。</p>
<p>由于应用程序拿到的是货真价实的远端服务器 IP，任何强校验 IP 真实性、或需要在本地直接计算路由拓扑的软件都能保持百分之百的原生兼容性，完全不会出现 Fake-IP 带来的虚拟网段冲突或软件退出后缓存失效的问题。对于网络工程师排查特定域名的 CDN 调度节点归属或验证 DNS 污染是否已清除而言，Redir-Host 模式提供的真实 IP 反馈也更具直观参考价值。</p>

<h2>二、真实解析带来的延迟与污染挑战</h2>
<p>Redir-Host 的工程代价主要集中在“解析速度”与“防污染”两个维度，配置不当会直接影响网页打开体验：</p>
<ul>
  <li><strong>首包等待延迟</strong>：每次访问未命中缓存的新域名，客户端都必须完整等待上游 DNS 服务器的响应回来后，浏览器才能发起 TCP 连接。如果配置的上游海外 DoH（DNS over HTTPS）直连延迟高达 250ms，那么每次打开新网页的起步阶段就会白白多出 0.25 秒以上的阻塞。</li>
  <li><strong>本地 DNS 污染导致 GeoIP 误判</strong>：如果配置文件中错误地将运营商默认明文 53 端口 DNS 设为了海外域名的解析上游，一旦返回被污染的虚假海外 IP 或国内回环 IP，客户端后续依据 <code>GEOIP</code> 进行规则分流时就会发生严重误判，甚至导致海外网站彻底断网。</li>
</ul>

<h2>三、结合流量嗅探（Sniffer）修正分流决策</h2>
<p>为了弥补 Redir-Host 在纯 IP 层面的路由盲区（例如某些应用缓存了旧 IP 直接发起连接，或者多域名共享同一个 Cloudflare CDN IP 导致无法单靠 IP 区分站点），现代内核（Mihomo 与 Sing-box）均在 Redir-Host 模式下强烈建议开启 <strong>Sniffer（流量嗅探）</strong>，并配合域名覆盖参数使用。</p>
<p>当 TCP 连接到达代理内核时，Sniffer 会暂存首包并解析 TLS 握手中的 <code>SNI</code> 字段或 HTTP 明文头中的 <code>Host</code> 字段，提取出真实的访问域名，随后用该域名重新匹配一次 <code>DOMAIN</code> / <code>GEOSITE</code> 规则，并在必要时覆盖原始目标地址进行代理转发，从而大幅提升 Redir-Host 模式的分流准确率。需要留意的是，对于非 HTTP/TLS 的自定义二进制私有协议，Sniffer 可能无法提取域名特征，此时仍需依赖底层的 IP-CIDR 或 GeoIP 规则完成兜底路由。</p>

<h2>四、适用场景与上游加密 DNS 配置规范</h2>
<p>在以下工程场景中，Redir-Host 往往比 Fake-IP 更具优势：家庭旁路由/透明网关环境下需要服务电视盒子（Apple TV、安卓 TV）、智能家居硬件或部分不兼容虚拟 IP 的游戏主机时；以及本地开发环境需要频繁查询内网域名并校验真实 IP 归属时；此外，当用户希望在本地直接利用 <code>ping</code> 或 <code>traceroute</code> 查看真实解析出来的目标站点 IP 时，也必须处于 Redir-Host 模式下，以便准确判断当地网络运营商的实际路由走向。</p>
<p>部署 Redir-Host 时，DNS 配置必须严格遵循“国内外分流解析（Nameserver-Policy / Fallback）”原则：将国内域名指定由阿里/腾讯加密 DoH（如 <code>https://dns.alidns.com/dns-query</code>）就近极速解析，以便精准返回国内 CDN 就近边缘节点 IP 避免跨省绕路；而将非国内域名或 Fallback 组交由通过代理隧道访问的海外加密 DoH/DoT（如 Cloudflare 或 Google DNS）解析，同时开启 <code>respect-rules: true</code> 确保上游查询本身也遵守分流规则，彻底避免明文 DNS 暴露于公网或污染回落。对于存在多级路由转发的复杂家庭局域网，还应确认上级主路由未强行劫持 53 端口返回错误响应。</p>
`,

  'geosite-geoip': `
<h2>一、GeoSite 与 GeoIP 数据库的工程作用</h2>
<p>在规则分流模式下，代理客户端之所以能够在本地毫秒级判断成千上万个网站是该走国内直连还是海外代理，核心依赖两套离线规则数据库：<strong>GeoSite（域名分类集合）</strong> 与 <strong>GeoIP（IP 网段归属集合）</strong>。前者记录了按服务商、国家地区或用途分类的域名后缀树，后者则精确刻画了全球各自治系统与国家分配的 CIDR 地址段，二者共同构成了自动化智能分流的基础底座。</p>
<p>由于全球互联网存在海量域名与不断变动的 IP 地址段，用户不可能手动在配置文件中逐条维护几万行域名列表。社区开源项目（如 V2Fly <code>domain-list-community</code> 与 MaxMind <code>GeoLite2</code> / <code>IP2Location</code>）通过自动化脚本持续收集并分类整理出标准化的集合文件，客户端启动时一次性加载进内存，即可通过极简语法（如 <code>GEOSITE,cn,DIRECT</code> 或 <code>GEOSITE,openai,AI-Proxy</code>）完成庞大规则集的调用。此外，许多规则库还针对中国大陆宽带环境专门剔除了已知存在严重污染或跨境路由异常的海外 CDN 网段，从而显著提高国内直连规则的准确性。</p>

<h2>二、数据格式演进：MMDB、DAT 与二进制 MRS / SRS</h2>
<p>随着规则集体积膨胀以及路由器/移动端对内存的严苛限制，Geo 数据库的存储格式经历了三次重要迭代：</p>
<ul>
  <li><strong>MaxMind MMDB（<code>Country.mmdb</code>）</strong>：早期 Clash 生态广泛使用的 GeoIP 二进制树格式，专为高并发 IP 前缀查找优化，查询耗时在微秒级别，但仅支持 IP 不支持域名。</li>
  <li><strong>V2Ray DAT（<code>geoip.dat</code> / <code>geosite.dat</code>）</strong>：基于 Protobuf 序列化的打包文件，早期 Xray/V2Ray 与 Mihomo 均直接加载。但随着域名数量突破十万级，解析完整 <code>geosite.dat</code> 在内存中的反序列化对象开销动辄达到 30MB–60MB，极易触发 iOS 或低配硬路由的内存溢出。</li>
  <li><strong>新一代二进制前缀树（Mihomo <code>.mrs</code> 与 Sing-box <code>.srs</code>）</strong>：专门针对代理内核优化的紧凑二进制规则集格式。客户端无需一次性把庞大的全量 <code>.dat</code> 文件全部读入内存，而是按需加载单个子集（如仅加载 <code>cn.mrs</code> 与 <code>openai.mrs</code>），配合基数树（Radix Tree）与布隆过滤器，将内存占用压降至数 MB 级别，且冷启动速度提升数倍。</li>
</ul>

<h2>三、数据库过期与国内镜像拉取失败排查</h2>
<p>GeoSite 与 GeoIP 属于静态离线快照，而互联网基础设施处于动态变化之中。如果客户端长期关闭了数据库自动更新（例如超过半年未更新 <code>GeoIP</code> 或 <code>GeoSite</code>），就会频繁出现两类隐性故障：</p>
<ul>
  <li><strong>新上线 AI 或海外服务漏判直连</strong>：例如某 AI 平台启用了全新域名或更换了边缘节点，旧版数据库未收录该域名，导致请求直接走本地直连被拦截。</li>
  <li><strong>国内云厂商/CDN 新购 IP 段误走代理</strong>：国内游戏公司或视频平台扩充了新 BGP 机房 IP 段，若旧版 GeoIP 尚未将其划归 <code>CN</code>，可能导致国内大流量下载误走海外节点消耗机场流量。</li>
</ul>
<p>在初次安装客户端或更新数据库时，若由于默认下载源托管在 GitHub 而导致本地直连拉取超时，客户端往往会因缺少 Geo 数据库而无法正常启动内核。此时可通过配置配置文件中的 <code>geox-url</code> 指向可信的镜像加速地址，或先临时导入基础节点连接成功后再触发更新。对于软路由或无图形界面的 Linux 服务端用户，亦可直接通过定时脚本从上游开源仓库下载校验后的最新规则文件并触发内核热重载。</p>

<h2>四、更新策略与精简库选型建议</h2>
<p>在现代客户端（如 Clash Verge Rev）的设置中，建议将 Geo 数据库的自动更新周期设为每周一次（如 <code>geo-auto-update: true</code>，间隔 168 小时），并优先在配置中使用社区维护的精简版国内/常用分类集合（或 <code>.mrs</code> / <code>.srs</code> 远程规则集），避免在低内存设备上盲目加载包含全球所有冷门网站的全量臃肿数据库，从而在分流精准度与系统资源消耗间取得最佳平衡。如果发现某个特定新上线域名仍未被最新数据库收录，只需在个人规则顶部手动补充一条 <code>DOMAIN-SUFFIX</code> 规则即可快速兜底。</p>
`,

  'subconverter': `
<h2>一、订阅转换器的核心原理与应用场景</h2>
<p>不同机场服务商后端面板输出的默认订阅格式往往有限（例如仅提供 Clash YAML、Base64 通用节点列表或 V2RayN 链接），而用户手中的设备可能五花八门——桌面端使用 Clash Verge Rev，iPhone 使用 Shadowrocket 或 Surge，软路由运行 Sing-box。<strong>订阅转换（Subconverter）</strong> 正是为此而生的格式翻译中间件。</p>
<p>其标准工作流程为：转换后端（通常基于 C++ 编写的高性能 <code>subconverter</code> 引擎或 Cloudflare Workers 轻量重构版）接收用户传入的源订阅 URL，下载并解析其中的所有节点协议参数（服务器、端口、UUID/密码、传输方式等），随后拉取一份预设的 <strong>INI 远程规则模板</strong>（包含策略组分组正则、去广告与分流规则集引用），最终动态渲染并输出目标客户端所需的原生配置文件，同时还能自动过滤掉节点名中的流量提示或维护公告等无效条目。</p>

<h2>二、常见 URL 参数与自定义规则模板</h2>
<p>一条标准的订阅转换 API 请求通常包含若干关键查询参数，理解这些参数有助于自主排查转换异常：</p>
<ul>
  <li><code>target</code>：指定输出目标格式，如 <code>clash</code>（通用 Clash/Mihomo YAML）、<code>surge&ver=4</code>、<code>quanx</code> 或 <code>singbox</code>。</li>
  <li><code>url</code>：经过 URL 编码（URLEncode）处理的原始机场订阅链接，支持用竖线 <code>|</code> 拼接多条不同机场的订阅实现节点聚合。</li>
  <li><code>config</code>：指定远程 INI 分流规则模板地址（如社区经典的 ACL4SSR 规则模板），决定生成后的策略组结构与分流粒度。</li>
  <li><code>emoji</code>、<code>udp</code>、<code>scv</code>：控制是否在节点名称前自动添加国旗 Emoji、是否强制开启 UDP 转发支持，以及是否跳过证书验证。</li>
</ul>
<p>需要注意的是，传统原版 C++ Subconverter 对部分最新协议（如 VLESS+REALITY、Hysteria 2、TUIC v5）及新版 Sing-box JSON 模板的支持存在滞后，若转换后发现新协议节点丢失，需确认所选转换后端已升级至支持 Meta/Sing-box 的分支版本（或使用基于 Workers 的现代转换引擎）。</p>

<h2>三、第三方公共转换接口的严重安全隐患</h2>
<p>搜索引擎上存在大量免费开放的“在线订阅转换网站”，这是科学上网领域最容易被忽视的高危安全漏洞。当您将个人机场订阅链接粘贴进陌生第三方转换网页并点击生成时，您的<strong>完整订阅链接（包含专属认证 Token）会以明文形式发送至该网站服务器</strong>。</p>
<p>恶意站点运维者完全可以在后台日志中批量收割用户的订阅链接，进而盗刷您的机场流量、甚至利用订阅中的节点信息关联用户行为。此外，恶意转换后端还可以在返回的配置文件中暗中植入恶意分流规则，将特定银行或加密货币域名劫持至攻击者控制的节点。更隐蔽的风险在于，部分公共转换服务可能会缓存生成后的配置文件片段，若链接意外被搜索引擎爬虫收录，将导致个人节点凭据完全暴露在互联网上。</p>

<h2>四、本地或自建转换的安全最佳实践</h2>
<p>如果确实需要跨客户端转换配置，最安全的做法是<strong>完全摆脱陌生公共转换站</strong>：一是优先确认机场官方面板是否已原生支持下发所需格式（现代机场面板普遍内置了多客户端订阅输出适配）；二是使用本地运行的转换工具（如将开源 Subconverter 二进制程序直接运行在本地电脑 <code>127.0.0.1:25500</code>，转换完成后复制离线配置文件或利用本地接口更新，全程订阅 Token 不出本机）；三是利用个人名下的 VPS 通过 Docker 私有部署带访问鉴权的转换服务，并定期在机场面板重置轮换订阅 Token。</p>
<p>此外，如果您的目的仅仅是在机场原有节点基础上微调几条分流规则或修改 DNS 设置，如今完全无需大费周章使用 Subconverter 重新生成整份配置，直接利用现代客户端（如 Clash Verge Rev 的 Merge/Script 覆写功能或 Shadowrocket 的本地模块）在本地非破坏性地叠加规则，既安全又省心，还能保留机场原生的流量统计信息与节点更新通知。</p>
`,

  'clash-config': `
<h2>一、Clash / Mihomo 配置文件的三大核心结构</h2>
<p>无论是机场直接下发的 YAML 订阅，还是用户手动编写的本地配置，一份完整的 Clash/Mihomo 配置文件本质上都围绕三个核心数组段构建：<strong><code>proxies</code>（节点池）</strong>、<strong><code>proxy-groups</code>（策略组）</strong> 与 <strong><code>rules</code>（分流规则）</strong>。理解三者之间的引用关系，就能看懂并自主调优绝大多数客户端配置。</p>
<p>其中，<code>proxies</code> 定义了每一个具体远端服务器的物理连接参数；<code>rules</code> 负责判定流量归属；而位于二者之间的 <code>proxy-groups</code> 则是整个分流体系的大脑——它不直接定义服务器地址，而是通过逻辑调度算法将 <code>proxies</code> 里的多个节点组织起来，供 <code>rules</code> 按业务场景调用。合理的分层嵌套架构能够让用户将“流媒体解锁”“AI 专属出口”与“日常高速节点”彻底解耦，实现互不干扰的精细化控制。</p>

<h2>二、四大策略组类型与适用场景深度对比</h2>
<p>在现代配置文件中，<code>proxy-groups</code> 主要包含四种核心调度类型，各自针对不同的网络运维需求：</p>
<ul>
  <li><strong><code>select</code>（手动选择）</strong>：最基础的开关组，完全由用户在客户端界面手动点击切换当前使用的节点或嵌套子策略组（例如顶层的“节点选择”组、以及按地区拆分的“香港节点”“美国节点”子组）。</li>
  <li><strong><code>url-test</code>（自动测速选优）</strong>：客户端按设定的 <code>interval</code>（如每 300 秒）向组内所有节点并发发送 HTTP 204 测速请求，自动将流量切换至当前延迟最低的节点。工程上务必合理配置 <strong><code>tolerance</code>（延迟容差，推荐 50ms–100ms）</strong>：只有当另一节点的延迟比当前节点低出至少 50ms 以上时才触发切换，从而防止网络轻微波动导致节点在几个相近线路间频繁“横跳”引发账号会话中断。</li>
  <li><strong><code>fallback</code>（故障转移 / 高可用备援）</strong>：按配置文件中节点的排列顺序严格优先使用第一个可用节点；只有当首节点连续测速超时失联时，才顺延切换至第二个备用节点。非常适合对 IP 地区稳定性要求极高、不希望频繁变动出口 IP 的 AI 对话或远程桌面场景。</li>
  <li><strong><code>load-balance</code>（负载均衡）</strong>：按轮询（round-robin）或基于目标域名/IP 的一致性哈希（consistent-hashing）将并发请求分散到多个节点上。<strong>切忌在日常主力策略组中盲目使用轮询模式</strong>，因为同一个网站的不同资源请求若从不同地区/不同出口 IP 发出，极易触发银行、流媒体及 AI 平台的异常风控拦截。</li>
</ul>

<h2>三、proxy-providers 远程集合与健康检查</h2>
<p>对于同时订阅了多家机场或自建了大量节点的高阶用户，将所有节点硬编码写死在 <code>proxies</code> 中极难维护。现代 Mihomo 强烈推荐使用 <strong><code>proxy-providers</code>（代理集合提供者）</strong> 机制：主配置文件只需声明远程订阅 URL 与本地缓存路径，内核便会按独立周期自动拉取节点列表，并支持通过正则表达式（<code>filter</code>）自动将节点按“香港|HK”、“日本|JP”、“美国|US”动态归类进不同的地区策略组，同时配合独立 <code>health-check</code> 持续剔除失效节点，从而彻底实现“节点列表与分流规则模板彻底分离”的工程化管理。</p>

<h2>四、YAML 语法缩进与常见解析陷阱</h2>
<p>手动编辑 Clash 配置文件时，超过八成的报错源于 YAML 格式本身对空白字符的严格要求：YAML <strong>绝对禁止使用 Tab 制表符缩进</strong>，必须统一使用空格（通常为 2 个空格对齐）；数组元素短横线 <code>- </code> 后必须紧跟至少一个空格；包含特殊符号（如 <code>@</code>、<code>:</code>、<code>*</code>）的节点名称或域名规则应当用单引号或双引号包裹。每次修改后，建议借助客户端内置的 YAML 校验或日志面板确认无语法错误后再重载内核。</p>
<p>此外，在编写自定义 <code>proxy-groups</code> 时务必避免形成<strong>策略组循环引用</strong>（例如策略组 A 包含策略组 B，而策略组 B 又引用了策略组 A）或引用了拼写错误、不存在的节点名称，这类逻辑错误会导致内核在启动校验阶段直接拒绝加载整份配置文件。建议每次大规模调整结构前先保留一份可正常工作的配置副本作为回滚基准。</p>
`,
};
