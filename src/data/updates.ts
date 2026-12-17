export interface UpdateLogItem {
  date: string;
  type: '工程上线' | '品牌核验' | '内容更新' | '工具上线';
  title: string;
  detail: string;
  relatedUrl: string;
}

export const UPDATE_LOGS: UpdateLogItem[] = [
  {
    date: '2026-12-17',
    type: '工程上线',
    title: 'kexueshangwang.vip「科学上网」旗舰版 V1.0 正式构建上线',
    detail: '完成“未来网络科学实验室”原创视觉系统、双层导航、首页22个功能区、Astro 静态架构与全站 SEO/Pagefind 检索体系。',
    relatedUrl: '/',
  },
  {
    date: '2026-12-17',
    type: '品牌核验',
    title: '完成12家收录机场品牌独立档案建立与首轮公开资料核验',
    detail: '收录边缘节点（唯一主推）、极连云、光年梯、速界、快狸、可信云、云界线、大佬云、环球梯、闪电鼠、榴莲云、神行加速共12家品牌，未核实字段明确标为“待核验”。',
    relatedUrl: '/brands/',
  },
  {
    date: '2026-12-17',
    type: '工具上线',
    title: '上线10个本地隐私优先的科学上网交互实用工具',
    detail: '包含月度流量估算器、机场套餐对比器、每GB成本计算器、月付年付比较器、线路知识比较器、客户端兼容性查询器、品牌筛选器、购买清单、故障诊断助手与实际成本计算器。',
    relatedUrl: '/lab-tools/',
  },
  {
    date: '2026-12-17',
    type: '内容更新',
    title: '发布80个网络科学百科词条与64条去重FAQ',
    detail: '覆盖基础概念、IEPL/IPLC专线、SS/VLESS/Trojan/Hysteria2协议、Clash/小火箭客户端分流与安全合规边界。',
    relatedUrl: '/wiki/',
  },
];
