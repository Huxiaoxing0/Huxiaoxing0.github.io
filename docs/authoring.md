# 内容维护手册

## 内容录入

所有文章放在 src/content/articles/ 下，支持任意深度的子目录。推荐使用 knowledge、projects、research、reviews 组织文件。网站只有一级知识分类，源文件的存储深度不会增加网页层级。

文章文件名全站唯一，采用英文小写、数字、短横线。避免更改已经发布的文件名。移动文件、修改标题、修改分类均保留地址。文件名相同的文章即使位于不同目录，构建也会失败。

可以使用 README 中的 new 命令创建草稿，也可以手动添加文件。

### 知识笔记

```yaml
---
title: 如何定义有效新客
type: note
topics: [growth, measurement]
published: 2026-12-18
draft: true
summary: 一句话说明这篇笔记回答的问题
---
```

方法清单的 type 填 playbook。topics 至少填一个，第一项决定主目录，其他项用于检索。

知识分类在 src/data/site.ts 的 domains 数组中维护。修改展示名称不会影响文章，已有 id 尽量保持稳定。

### 项目实践

```yaml
---
title: 退款成功后的退券规则
type: case
area: 优惠券
workedOn: 2025-09-15
published: 2026-12-18
draft: true
---
```

一条需求可以单独成篇。workedOn 表示真实的需求时间，决定时间列表的位置。published 表示记录发布日期，决定 RSS 的顺序。发布真实项目需要填写 workedOn。

当前项目文章是待补充的梳理框架，保留 sample 元数据用于维护和日期兼容。它不会被渲染为项目结果或个人业绩。补入可公开的真实经历后，移除 sample 并填写实际需求日期。

### 商业研究

```yaml
---
title: 会员权益如何促进复购
type: research
brand: 星巴克
area: 会员运营
published: 2026-12-18
draft: true
sources:
  - title: 公开资料标题
    url: https://www.starbucks.com.cn/
    published: 2024-06-20
---
```

发布前至少添加一条实际使用的公开来源，确认链接与资料日期。资料发布日期可省略。正文区分公开事实、自己的分析与尚未验证的问题。网页会自动展示来源列表，并使用独立的商业研究索引和阅读顺序。

活动发生时间在正文中交代，文章的 published 表示本次研究记录日期。首页活动的 research 字段可指向这篇文章，品牌必须相同。草稿阶段首页暂不添加链接。

### 复盘手记

```yaml
---
title: 这个月的活动复盘
type: review
period: 月度
published: 2026-12-18
draft: true
---
```

period 可填日常、月度或阶段。月度和阶段记录可以用结束日作为发布日期，无需额外的年、月目录配置。

### 书架

在 src/data/books.json 的数组中增加一条记录。

```json
{
  "id": "book-id",
  "title": "书名",
  "author": "作者",
  "date": "2026-12-18",
  "status": "读过",
  "takeaway": "阅读时记下的一条判断",
  "related": ["activity-brief"],
  "draft": true
}
```

id 同样使用英文小写、数字和短横线，并保持唯一。status 可填想读、在读、读过。takeaway、related 和 draft 可以省略。有心得或关联笔记时，书名可展开查看。书籍同时进入全站搜索。

## 通用字段

| 字段 | 作用 |
| --- | --- |
| title | 文章标题，必填 |
| type | note、playbook、case、research、review，必填 |
| published | 文章记录日期，采用 YYYY-MM-DD，必填 |
| draft | true 时不生成公开网页，默认 false |
| summary | 摘要，供文章开头、搜索与订阅使用 |
| tags | 自由标签数组，用于搜索 |
| related | 其他文章的文件名数组，不含 .md，用于内容关联校验及书架链接 |
| updated | 修订日期，不得早于 published |
| status | 阅读整理、个人推演、模拟验证、项目实践，可选 |

文章不显示延伸阅读。related 保留为内容关系字段，构建会检查引用是否存在。公开记录不能引用草稿。文章类型不影响它能否被书架关联。

日期只表达一天，使用 UTC 排序与显示，避免不同部署时区改变归档位置。同日记录按固定文章标识排序。更改内容时可补充 updated，保持 published 不变。

## 阅读与索引

知识地图、桌面左侧目录、移动目录和前后篇共用同一份内容与顺序。知识文章依次沿一级分类阅读，空目录自动跳过。案例、研究、复盘互不混入彼此的前后篇。

桌面目录保留展开状态与滚动位置，移动端通过知识目录按钮直接切换。浏览器存储不可用时仍可阅读与返回，原生目录和文末跳转无需脚本。搜索索引只在首次打开搜索时加载，后续输入复用已整理的数据。

## 发布范围与检查

将 draft 去掉或改为 false 后，该内容会自动进入对应栏目、搜索、订阅和站点地图。公开仓库的 Markdown 源文件始终可被查看，draft 只控制网站展示。私人资料、密钥与未经脱敏的工作文档不要放入本仓库。

发布前运行 npm run verify。测试会检查生成页面、导航顺序、站内链接和锚点、研究来源、首页研究关联、草稿隔离以及搜索输出。字段错误或无效引用会阻止发布，可根据报错定位到文件。

发布由 main 分支上的 GitHub Actions 完成。node_modules、dist、.astro、output、临时浏览器配置和 .env 已排除在版本管理之外。
