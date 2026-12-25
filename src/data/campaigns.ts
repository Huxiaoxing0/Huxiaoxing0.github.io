// Each id identifies a fixed grid position. Replace its content in place when featuring a new study.
export interface Campaign {
  id: string; image: string; category: string; name: string; alt: string;
  source: string; brand: string; research?: string;
}
export const campaigns: readonly Campaign[] = [
  { id: 'membership', image: 'starbucks', category: '会员运营',
    brand: '星巴克', name: '星巴克 · 星享俱乐部', alt: '星巴克星享俱乐部会员海报，展示星星兑换与到店消费场景',
    source: 'https://www.starbucks.com.cn/about/news/system-upgrade/' },
  { id: 'coupon', image: 'meituan-coupons', category: '优惠券',
    brand: '美团', name: '美团 · 18神券节', alt: '美团18神券节品牌联合活动，展示餐饮品牌与优惠券权益',
    research: 'research-meituan-coupons', source: 'https://socialbeta.com/campaign/24116' },
  { id: 'draw', image: 'jd-draw', category: '互动抽奖',
    brand: '金士顿', name: '金士顿 × 京东618', alt: '金士顿京东618活动的大转盘抽奖与无人机、优惠券等奖品',
    source: 'https://news.mydrivers.com/1/839/839644.htm' },
  { id: 'referral', image: 'luckin-referral', category: '邀请裂变',
    brand: '瑞幸', name: '瑞幸 · 邀好友赢奖励', alt: '瑞幸邀请好友活动页，展示3.8折饮品券与好友邀请进度',
    source: 'https://www.youzan.com/news/article/18193785.html' },
  { id: 'benefits', image: 'mcdonalds', category: '消费权益',
    brand: '麦当劳', name: '麦当劳 × 饿了么', alt: '麦当劳与饿了么联名活动，展示随餐赠送的掌上游戏机',
    source: 'https://socialbeta.com/campaign/16450' },
  { id: 'flash', image: 'jd-flash', category: '限时秒杀',
    brand: '京东', name: '京东11.11 · 月黑风高', alt: '京东11.11月黑风高限时抢购海报，展示百款爆品1元抢的活动规则',
    source: 'https://www.woshipm.com/share/6126139.html' },
  { id: 'points', image: 'starbucks-points', category: '积分兑换',
    brand: '星巴克', name: '星巴克 · 星星兑换', alt: '星巴克星星兑换活动，展示49星兑换商品与真实消费场景',
    source: 'https://socialbeta.com/campaign/19060' },
  { id: 'collect', image: 'qianchuan-multiplication', category: 'AI 营销',
    brand: '抖音电商', name: '抖音电商 · 千川·乘方', alt: '抖音电商千川·乘方发布图，千策、千意和千寻环绕蓝色晶体',
    research: 'qianchuan-multiplication', source: 'https://www.csdn.net/article/2025-12-16/155986058' },
];
