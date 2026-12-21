export const site = {
  name: '增长手记',
  purpose: '把营销经验沉淀为方法论，让知识产生复利',
  englishName: 'GROWTH FIELDNOTES',
  description: '聚焦用户拉新、存量运营与用户促活。沉淀增长营销知识、项目实践、商业研究与 AI 营销探索。',
  author: 'Huxiaoxing0',
  github: 'https://github.com/Huxiaoxing0',
  repository: 'https://github.com/Huxiaoxing0/Huxiaoxing0.github.io',
  startYear: 2026,
};

// Mirror only the public folder names. Building the site never reads the private vault.
export const domains = [
  { id: 'strategy', number: '01', title: '营销基础' },
  { id: 'growth', number: '02', title: '增长与用户运营' },
  { id: 'martech', number: '03', title: 'Martech 技术体系' },
  { id: 'measurement', number: '04', title: '数据与实验' },
  { id: 'social', number: '05', title: '内容与社媒营销' },
  { id: 'risk', number: '06', title: '营销风控与合规' },
  { id: 'ai', number: '07', title: '营销与AI' },
  { id: 'industry', number: '08', title: '行业生态与案例' },
  { id: 'practice', number: '09', title: '工作实践' },
  { id: 'reading', number: '10', title: '书单与资源' },
  { id: 'commerce', number: '11', title: '营销业务系统' },
  { id: 'engineering', number: '12', title: 'Java工程与可靠性' },
] as const;

export type DomainId = (typeof domains)[number]['id'];
export const contentTypes = { note: '知识笔记', playbook: '方法清单', case: '项目实践', research: '商业研究', review: '复盘手记' } as const;
interface Section { href: string; label: string; icon: string; description: string; types: readonly (keyof typeof contentTypes)[]; topic?: DomainId }
export const nav: readonly Section[] = [
  { href: '/map/', label: '知识地图', icon: 'map', description: '按目录阅读营销笔记', types: ['note', 'playbook'] },
  { href: '/cases/', label: '项目实践', icon: 'case', description: '项目需求与业务实践', types: ['case'] },
  { href: '/research/', label: '商业研究', icon: 'case', description: '基于公开资料研究成熟品牌的营销机制', types: ['research'] },
  { href: '/ai/', label: 'AI 营销', icon: 'sparkles', description: '探索 AI 在增长营销中的实际应用', types: [], topic: 'ai' },
  { href: '/books/', label: '书架', icon: 'books', description: '阅读记录与思考', types: [] },
  { href: '/archive/', label: '复盘手记', icon: 'calendar', description: '日常、月度与阶段总结', types: ['review'] },
];
