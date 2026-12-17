export interface BookSubChapter {
  label: string;
  href: string;
}

export interface BookChapter {
  num: string;
  roman: string;
  title: string;
  href: string;
  summary: string;
  subChapters: BookSubChapter[];
}

export const BOOK_CHAPTERS: BookChapter[] = [
  {
    num: '第一章',
    roman: 'I',
    title: '认识科学上网',
    href: '/guide/',
    summary: '分清客户端软件与节点订阅服务，建立正确的网络代理与合规认知。',
    subChapters: [
      { label: '五阶段完整教学中心', href: '/guide/' },
      { label: '科学上网完整入门指南', href: '/articles/complete-beginner-guide/' },
      { label: '科学上网是什么', href: '/wiki/kexueshangwang/' },
      { label: '客户端与订阅服务的区别', href: '/wiki/client-vs-subscription/' },
    ],
  },
  {
    num: '第二章',
    roman: 'II',
    title: '2026与2027科学上网',
    href: '/2027/',
    summary: '回顾2026年度技术演进，规划面向2027年的工具迁移与风险控制。',
    subChapters: [
      { label: '2027科学上网前瞻指南', href: '/2027/' },
      { label: '2026科学上网年度回顾', href: '/2026/' },
      { label: '2027机场推荐专题', href: '/airport/2027/' },
      { label: '2026机场推荐盘点', href: '/airport/2026/' },
    ],
  },
  {
    num: '第三章',
    roman: 'III',
    title: '机场推荐',
    href: '/airport/',
    summary: '12家收录品牌选购方法论与唯一主推品牌「边缘节点」专刊。',
    subChapters: [
      { label: '机场推荐总览', href: '/airport/' },
      { label: '边缘节点专属推荐', href: '/brands/bianyuan-jiedian/' },
      { label: '2027机场推荐', href: '/airport/2027/' },
      { label: '2026机场推荐', href: '/airport/2026/' },
    ],
  },
  {
    num: '第四章',
    roman: 'IV',
    title: '梯子推荐',
    href: '/ladder/',
    summary: '厘清商业VPN与机场订阅差异，避开低价倾销与仿冒软件陷阱。',
    subChapters: [
      { label: '梯子推荐专题', href: '/ladder/' },
      { label: '便宜梯子推荐', href: '/recommend/cheap/' },
      { label: '稳定机场推荐', href: '/recommend/stable/' },
    ],
  },
  {
    num: '第五章',
    roman: 'V',
    title: '科学上网推荐榜',
    href: '/ranking/',
    summary: '按稳定性、预算、性价比、带宽、AI解锁与专线架构分类呈现。',
    subChapters: [
      { label: '全站推荐榜总索引', href: '/ranking/' },
      { label: '稳定机场推荐', href: '/recommend/stable/' },
      { label: '性价比机场', href: '/recommend/value/' },
      { label: '高速机场推荐', href: '/recommend/high-speed/' },
      { label: 'AI机场选购', href: '/recommend/ai/' },
      { label: 'IPLC / IEPL专线榜', href: '/recommend/iplc/' },
    ],
  },
  {
    num: '第六章',
    roman: 'VI',
    title: '科学上网工具',
    href: '/tools/',
    summary: '代理内核选型、协议对比与10个本地隐私优先的实用计算工具。',
    subChapters: [
      { label: '科学上网工具中心', href: '/tools/' },
      { label: '10个实用交互工作台', href: '/lab-tools/' },
      { label: '科学上网工具完整百科', href: '/articles/tools-encyclopedia/' },
    ],
  },
  {
    num: '第七章',
    roman: 'VII',
    title: '机场品牌档案',
    href: '/brands/',
    summary: '12家收录品牌的独立档案、线路资料、限制说明与官方注册入口。',
    subChapters: [
      { label: '12家品牌档案大全', href: '/brands/' },
      { label: '边缘节点（唯一主推）', href: '/brands/bianyuan-jiedian/' },
      { label: '极连云', href: '/brands/jilianyun/' },
      { label: '光年梯', href: '/brands/guangnianti/' },
      { label: '大佬云', href: '/brands/dalaoyun/' },
    ],
  },
  {
    num: '第八章',
    roman: 'VIII',
    title: '套餐对比与选购',
    href: '/compare/',
    summary: '按月付、年付、一次性不限时分类检索38项结构化套餐与单价。',
    subChapters: [
      { label: '12家品牌套餐横向对比', href: '/compare/' },
      { label: '每GB流量成本计算器', href: '/lab-tools/#cost-per-gb' },
      { label: '月付年付成本比较器', href: '/lab-tools/#cycle-compare' },
    ],
  },
  {
    num: '第九章',
    roman: 'IX',
    title: '客户端使用教程',
    href: '/clients/',
    summary: 'Windows、macOS、iOS与Android正版客户端来源辨识与规则配置。',
    subChapters: [
      { label: '全平台客户端大全', href: '/clients/' },
      { label: 'Clash 机场指南', href: '/recommend/clash/' },
      { label: '小火箭 (Shadowrocket) 指南', href: '/recommend/shadowrocket/' },
      { label: '客户端选购与使用长文', href: '/articles/client-selection-guide/' },
    ],
  },
  {
    num: '第十章',
    roman: 'X',
    title: '网络技术百科',
    href: '/wiki/',
    summary: '80个独立网络科学词条，系统解析IEPL、IPLC、BGP、TLS与分流机制。',
    subChapters: [
      { label: '网络科学百科（80词条）', href: '/wiki/' },
      { label: '科学上网线路技术大全', href: '/articles/line-technology-guide/' },
      { label: '安全与隐私指南', href: '/articles/security-privacy-guide/' },
    ],
  },
  {
    num: '第十一章',
    roman: 'XI',
    title: '网络故障排查',
    href: '/articles/troubleshooting-guide/',
    summary: '针对节点超时、订阅失败、DNS泄漏与命令行代理的系统排查手册。',
    subChapters: [
      { label: '网络代理故障排查大全', href: '/articles/troubleshooting-guide/' },
      { label: '交互式故障诊断助手', href: '/lab-tools/#troubleshooter' },
      { label: 'DNS 泄漏百科词条', href: '/wiki/dns-leak/' },
    ],
  },
  {
    num: '第十二章',
    roman: 'XII',
    title: '常见问题与附录',
    href: '/faq/',
    summary: '64条去重高频问答、全站术语索引、修订记录与网站地图。',
    subChapters: [
      { label: '常见问题 FAQ（64问）', href: '/faq/' },
      { label: '更新记录与核验日志', href: '/updates/' },
      { label: '全站HTML网站地图', href: '/sitemap/' },
      { label: '站内全文检索', href: '/search/' },
    ],
  },
];
