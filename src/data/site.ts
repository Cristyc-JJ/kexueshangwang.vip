export const SITE = {
  name: '科学上网',
  domain: 'https://kexueshangwang.vip',
  titleSuffix: '科学上网',
  description:
    '科学上网提供2026及2027科学上网指南、机场推荐、梯子推荐、科学上网工具、机场套餐对比、Clash及小火箭客户端教程，帮助用户了解网络服务与选择合适的机场订阅。',
  language: 'zh-CN',
  primaryBrandSlug: 'bianyuan-jiedian',
  verifiedDate: '2026-12-17',
  editorialPolicy:
    '本站所有品牌资料、套餐价格与线路说明均标明信息来源与核验日期；未取得可靠一手数据的字段明确标注“待核验”。商业推广链接均规范标注 rel="sponsored noopener noreferrer"。',
} as const;

export interface NavItem {
  label: string;
  href: string;
  children?: { label: string; href: string; desc?: string }[];
}

export const PRIMARY_NAV: NavItem[] = [
  { label: '首页', href: '/' },
  {
    label: '科学上网',
    href: '/guide/',
    children: [
      { label: '如何科学上网', href: '/guide/', desc: '设备、工具与服务完整入门路径' },
      { label: '2027科学上网', href: '/2027/', desc: '面向2027年的网络工具与选购策略' },
      { label: '2026科学上网', href: '/2026/', desc: '2026年度网络环境与技术演进回顾' },
      { label: '科学上网FAQ', href: '/faq/', desc: '高频问题去重问答库' },
    ],
  },
  {
    label: '机场推荐',
    href: '/airport/',
    children: [
      { label: '机场推荐总览', href: '/airport/', desc: '12家收录品牌与核心选购维度' },
      { label: '2027机场推荐', href: '/airport/2027/', desc: '2027年度机场选购重点与避坑指南' },
      { label: '2026机场推荐', href: '/airport/2026/', desc: '2026年度机场市场格局与套餐盘点' },
      { label: '机场与套餐对比', href: '/compare/', desc: '12家品牌全量套餐横向对比表' },
    ],
  },
  {
    label: '梯子推荐',
    href: '/ladder/',
    children: [
      { label: '梯子推荐专题', href: '/ladder/', desc: '梯子、VPN与机场服务差异与选购' },
      { label: '稳定机场推荐', href: '/recommend/stable/', desc: '专线与抗晚高峰稳定性筛选' },
      { label: '便宜梯子推荐', href: '/recommend/cheap/', desc: '低门槛月付/年付入门方案' },
      { label: '性价比机场', href: '/recommend/value/', desc: '单位GB成本与可用性平衡方案' },
    ],
  },
  {
    label: '科学上网榜单',
    href: '/ranking/',
    children: [
      { label: '综合推荐榜', href: '/ranking/', desc: '按场景、预算与技术架构分类榜单' },
      { label: '高速机场推荐', href: '/recommend/high-speed/', desc: '大带宽与专线传输选购专题' },
      { label: 'AI机场选购', href: '/recommend/ai/', desc: 'ChatGPT / Claude / Gemini 适配指南' },
      { label: 'IPLC/IEPL专线榜', href: '/recommend/iplc/', desc: '国际专线架构解析与服务对比' },
    ],
  },
  {
    label: '科学上网工具',
    href: '/tools/',
    children: [
      { label: '工具与客户端总览', href: '/tools/', desc: '科学上网工具分类与官方来源辨识' },
      { label: '全平台客户端大全', href: '/clients/', desc: 'Windows / macOS / iOS / Android' },
      { label: 'Clash 机场指南', href: '/recommend/clash/', desc: 'Mihomo / Clash Verge Rev 适配说明' },
      { label: '小火箭机场指南', href: '/recommend/shadowrocket/', desc: 'iOS Shadowrocket 订阅与规则说明' },
    ],
  },
  {
    label: '使用教程',
    href: '/articles/',
    children: [
      { label: '深度文章中心', href: '/articles/', desc: '核心支柱指南、专题与评测文章' },
      { label: '第一阶段：认识概念', href: '/guide/#stage-1', desc: '代理、VPN、机场与节点基础' },
      { label: '第三阶段：客户端配置', href: '/clients/', desc: '全平台客户端安装与订阅导入' },
      { label: '第五阶段：故障排查', href: '/articles/troubleshooting-guide/', desc: '超时、DNS与速度异常诊断' },
    ],
  },
  {
    label: '品牌评测',
    href: '/brands/',
    children: [
      { label: '12家品牌图鉴', href: '/brands/', desc: '独立品牌档案与资料核验清单' },
      { label: '主推：边缘节点', href: '/brands/bianyuan-jiedian/', desc: 'IEPL/IPLC专线与全周期套餐核验档案' },
      { label: '套餐数据库', href: '/compare/', desc: '按月付/年付/一次性分类检索' },
    ],
  },
  { label: '网络百科', href: '/wiki/' },
  { label: '实用工具', href: '/lab-tools/' },
];

export const TOPIC_BAR_NAV: { label: string; href: string }[] = [
  { label: '2027科学上网', href: '/2027/' },
  { label: '2026科学上网', href: '/2026/' },
  { label: '2027机场推荐', href: '/airport/2027/' },
  { label: '2026机场推荐', href: '/airport/2026/' },
  { label: '稳定机场', href: '/recommend/stable/' },
  { label: '便宜梯子', href: '/recommend/cheap/' },
  { label: '性价比机场', href: '/recommend/value/' },
  { label: '好用梯子', href: '/ladder/' },
  { label: '高速机场', href: '/recommend/high-speed/' },
  { label: 'AI机场', href: '/recommend/ai/' },
  { label: 'IPLC机场', href: '/recommend/iplc/' },
  { label: 'Clash机场', href: '/recommend/clash/' },
  { label: '小火箭机场', href: '/recommend/shadowrocket/' },
  { label: '新手入门', href: '/guide/' },
];

export interface SidebarGroup {
  title: string;
  links: { label: string; href: string }[];
}

export const SIDEBAR_KNOWLEDGE_NAV: SidebarGroup[] = [
  {
    title: '基础概念与入门',
    links: [
      { label: '如何科学上网（总指南）', href: '/guide/' },
      { label: '科学上网完整入门指南', href: '/articles/complete-beginner-guide/' },
      { label: '科学上网工具完整百科', href: '/articles/tools-encyclopedia/' },
      { label: '网络科学百科（80词条）', href: '/wiki/' },
    ],
  },
  {
    title: '购买指南与榜单',
    links: [
      { label: '机场推荐总览', href: '/airport/' },
      { label: '梯子推荐专题', href: '/ladder/' },
      { label: '科学上网推荐榜', href: '/ranking/' },
      { label: '机场与套餐对比表', href: '/compare/' },
      { label: '10个实用交互工具', href: '/lab-tools/' },
    ],
  },
  {
    title: '12家机场品牌',
    links: [
      { label: '边缘节点（唯一主推）', href: '/brands/bianyuan-jiedian/' },
      { label: '极连云', href: '/brands/jilianyun/' },
      { label: '光年梯', href: '/brands/guangnianti/' },
      { label: '速界', href: '/brands/sujie/' },
      { label: '快狸', href: '/brands/kuaili/' },
      { label: '可信云', href: '/brands/kexinyun/' },
      { label: '查看全部12家品牌 →', href: '/brands/' },
    ],
  },
  {
    title: '客户端与系统',
    links: [
      { label: '全平台客户端大全', href: '/clients/' },
      { label: 'Clash 机场指南', href: '/recommend/clash/' },
      { label: '小火箭 (Shadowrocket)', href: '/recommend/shadowrocket/' },
      { label: '客户端选购与使用', href: '/articles/client-selection-guide/' },
    ],
  },
  {
    title: '网络技术与排障',
    links: [
      { label: '科学上网线路技术大全', href: '/articles/line-technology-guide/' },
      { label: '网络代理故障排查大全', href: '/articles/troubleshooting-guide/' },
      { label: '安全与隐私指南', href: '/articles/security-privacy-guide/' },
      { label: '常见问题 FAQ', href: '/faq/' },
    ],
  },
];

export const KEYWORD_URL_MAP: { keyword: string; url: string; intent: string }[] = [
  { keyword: '科学上网', url: '/', intent: '品牌首页与全站导航中枢' },
  { keyword: '机场推荐', url: '/airport/', intent: '机场选购方法与12家收录总览' },
  { keyword: '梯子推荐', url: '/ladder/', intent: '梯子/VPN/机场差异与梯子选购' },
  { keyword: '科学上网推荐榜', url: '/ranking/', intent: '多维度榜单索引与分类筛选' },
  { keyword: '如何科学上网', url: '/guide/', intent: '五阶段分步入门教学中心' },
  { keyword: '科学上网工具', url: '/tools/', intent: '代理软件、协议与官方工具选型' },
  { keyword: '2027科学上网', url: '/2027/', intent: '面向2027年的选购策略与前瞻指南' },
  { keyword: '2026科学上网', url: '/2026/', intent: '2026年度技术与市场回顾' },
  { keyword: '2027机场推荐', url: '/airport/2027/', intent: '2027年度机场选购重点专题' },
  { keyword: '2026机场推荐', url: '/airport/2026/', intent: '2026年度机场套餐与格局汇总' },
  { keyword: '稳定机场推荐', url: '/recommend/stable/', intent: '抗晚高峰与专线稳定性专题' },
  { keyword: '便宜机场推荐', url: '/recommend/cheap/', intent: '低门槛月付/年付入门专题' },
  { keyword: '性价比机场', url: '/recommend/value/', intent: '每GB成本与综合可用性平衡专题' },
  { keyword: '高速机场推荐', url: '/recommend/high-speed/', intent: '高带宽与大吞吐传输专题' },
  { keyword: 'AI机场选购', url: '/recommend/ai/', intent: 'ChatGPT/Claude/Gemini 节点解锁专题' },
  { keyword: '品牌大全', url: '/brands/', intent: '12家收录机场独立档案库' },
  { keyword: '客户端大全', url: '/clients/', intent: 'Windows/macOS/iOS/Android 客户端中心' },
  { keyword: '机场与套餐对比', url: '/compare/', intent: '结构化套餐数据库与横向对比' },
  { keyword: '网络科学百科', url: '/wiki/', intent: '80个独立网络技术百科词条' },
  { keyword: '科学上网常见问题', url: '/faq/', intent: '去重FAQ问答知识库' },
];
