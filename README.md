# 增长手记

个人增长营销知识库，使用 Astro、TypeScript 与 Markdown，完整静态构建并部署到 GitHub Pages。

## 日常使用

AI 协作写作可使用 [增长手记写作 Skill](.agents/skills/growth-fieldnotes/SKILL.md)。[常用提示词](.agents/skills/growth-fieldnotes/references/prompts.md) 覆盖商业研究、AI 营销、笔记、项目、复盘、书架、修订与首页推荐。

使用 Node.js 24，版本记录在 .nvmrc。首次运行安装锁定依赖。

```sh
npm ci
npm run dev
```

新增内容可以直接写 Markdown，也可以生成一篇默认不发布的草稿。

```sh
npm run new -- note effective-new-user --title "如何定义有效新客" --topic growth
npm run new -- note ai-coupon-review --title "用 AI 检查优惠券规则" --topic ai
npm run new -- case coupon-refund --title "退款后的退券规则" --area 优惠券
npm run new -- research member-benefits --title "会员权益研究" --brand 星巴克 --area 会员运营
npm run new -- review monthly-review --title "本月工作复盘" --period 月度
npm run new -- book reading-record --title "书名" --author 作者
```

知识笔记默认归入增长与用户运营，可通过 --topic 指定目录。写完后去掉 draft 或改为 false。真实项目发布前补充 workedOn，商业研究发布前补充 sources。

完整字段、手工录入模板与发布说明见 [维护手册](docs/authoring.md)。

## 内容与地址

| 栏目 | 内容目录 | 网站入口 | 顺序 |
| --- | --- | --- | --- |
| 知识地图 | src/content/articles/knowledge/ | /map/ | 一级知识目录 → 笔记 |
| 项目实践 | src/content/articles/projects/ | /cases/ | 需求日期 workedOn 倒序 |
| 商业研究 | src/content/articles/research/ | /research/ | 记录日期 published 倒序 |
| AI 营销 | 文章的 topics 包含 ai | /ai/ | 记录日期 published 倒序 |
| 复盘手记 | src/content/articles/reviews/ | /archive/ | 记录日期 published 倒序 |
| 书架 | src/data/books.json | /books/ | 阅读日期 date 倒序 |

文件夹用于整理源文件。文章类型和 topics 决定网站栏目，移动文件夹不会更改访问地址。文件名是全站唯一的文章标识，沿用 /articles/文件名/，改标题也不影响链接。新建命令拒绝同名覆盖，构建会拒绝重复标识。

知识地图只展示一级分类。topics 第一项决定笔记的主目录，所有主题都参与搜索。AI 营销按主题收录已有文章，保留原地址与栏目，不需要再写一份。项目实践、商业研究与复盘各自保留阅读顺序。商业研究依据公开资料，与亲自参与的项目分开管理。

## 底层结构

- src/content.config.ts 负责内容字段与发布约束
- src/data/site.ts 统一维护站点信息、十二个知识目录、导航和栏目归属
- src/lib/content.ts 是公开内容的统一读取入口，集中处理草稿过滤与引用校验
- src/lib/article-meta.ts 统一处理文章地址、栏目归属、展示标签与索引日期，不依赖内容读取环境
- src/lib/content-rules.ts 保存可独立测试的草稿、排序、引用与最近更新规则
- src/lib/reading.ts 让知识地图、侧栏与前后篇共用阅读顺序
- src/lib/search.ts 提供可独立测试的搜索匹配逻辑
- src/components/TimeIndex.astro 统一呈现项目、研究、专题、阅读与复盘的时间列表
- src/components/RecentUpdates.astro 在文章底部静态呈现最近三篇发布或修订的文章

文章路由在生成地址时读取一次公开内容，同一次构建的阅读导航与最近更新复用这份数据。无需页面请求或额外接口，也不使用跨构建缓存，开发时修改 Markdown 后可重新读取。

页面不直接读取私人 Obsidian。构建只读取本仓库的内容，目录名称来自之前确认的十二个公开分类。

草稿不生成网页，也不进入导航、搜索、RSS 和站点地图。**公开仓库中的草稿源文件仍然公开，私人资料请继续放在仓库之外。**

## 首页素材与研究跳转

活动信息集中在 [campaigns.ts](src/data/campaigns.ts)，原始图片位于 src/assets/campaign/。构建自动生成适配屏幕尺寸的 WebP，页面使用本地静态资源。星巴克会员海报保留原有左右分栏构图。

需要关联研究时，在活动记录中填写 research，值为对应文章的文件名，不含 .md。只有对应研究已发布时，整张活动图片才成为链接。不填写则保留图片，不产生空跳转。构建校验目标必须是同一品牌的商业研究。

首页固定八格。普通写作无需动首页，指定推荐时直接替换现有格子的资料，保留原 `id` 和布局。研究也属于 AI 营销时，在原文章的 `topics` 中加入 `ai`，首页和两个栏目会指向同一篇文章。

[素材来源](docs/campaign-sources.md) 保留原始资料出处。素材权利归相应权利人，使用许可尚需单独核对。本地展示与研究引用不代表作者参与了这些品牌项目。

## 检查与发布

```sh
npm run verify
npm run preview
```

verify 依次进行类型检查、静态构建与自动测试。npm test 检查最近一次构建产物，npm run test:unit 可以单独验证内容规则和搜索逻辑。浏览器检查的临时截图与记录位于 output/，不上传仓库。

每次推送分支时，[工作流](.github/workflows/deploy.yml) 自动运行 `verify` 检查。向 `main` 提交合并请求时，还会检查与主分支合并后的结果。只有 `main` 通过检查后才会将 `dist` 发布到 GitHub Pages。失败时线上保留上一次成功的版本。手动重新发布也要选择 `main`。

默认公开地址为 https://huxiaoxing0.github.io。切换自定义域名时修改 astro.config.mjs 的 site，并在 GitHub Pages 配置域名。网站地图、订阅、规范地址与 robots 都从该配置生成。

网站不使用服务器函数、数据库、第三方字体请求或访客追踪。搜索首次打开时才读取索引，在浏览器中完成匹配，支持笔记、项目、研究、复盘与书架。

## 日常迭代

只长期维护 `main`。每次从最新的 `main` 新建一个短期分支。名字使用小写英文和短横线，合并请求的标题写清这次做了什么。

| 变更 | 分支示例 | 合并请求标题示例 |
| --- | --- | --- |
| 笔记、研究和书架 | `content/member-benefits` | `content: 补充会员权益研究` |
| 功能 | `feat/knowledge-directory` | `feat(reader): 支持定位当前笔记` |
| 修复 | `fix/mobile-search` | `fix(search): 修复手机搜索滚动` |
| 文档与维护 | `docs/authoring` 或 `chore/pages-ci` | `docs: 更新写作说明` |

例如，准备一篇知识笔记时先同步主分支。

```sh
git switch main
git pull --ff-only
git switch -c content/effective-new-user
npm run new -- note effective-new-user --title "如何定义有效新客" --topic growth
```

写完并确认可以公开后，去掉草稿标记，检查改动，只提交这次要发布的文件。

```sh
npm run verify
git status --short
git add src/content/articles/knowledge/growth/effective-new-user.md
git diff --cached
git commit -m "content: 补充有效新客的判断标准"
git push -u origin HEAD
```

在 GitHub 创建指向 `main` 的 Pull Request。检查失败时继续推送到原分支。通过后可自行选择 **Squash and merge**，标题会成为主分支的提交标题。GitHub 自动清理合并后的远程分支。本地切回 `main` 后运行 `git pull --ff-only --prune` 同步，再从这里开始下一次改动。

单人维护时也可以直接快进合并。等分支推送触发的 `verify` 通过，确认 `main` 没有新提交后，在本地切回 `main`，运行 `git pull --ff-only`、`git merge --ff-only content/effective-new-user` 和 `git push origin main`。若无法快进，改用合并请求处理差异。直接快进的分支需自行清理。

需要撤回已发布的变更时，在原合并请求上选择 **Revert**，检查并合并生成的回退请求。依赖升级保持独立，单独验证后再合并。
