# DSH CSS Inspector

作者：刘俊彦（字镇朴）  
版权所有 (C) 2026 刘俊彦（字镇朴）  
许可：GNU Affero General Public License v3.0 或更高版本（AGPL-3.0-or-later），完整条款见 [LICENSE](LICENSE)。

仓库：<https://gitee.com/ljyzp/dsh-css-inspector> · <https://github.com/aiyinduiwoxiao/dsh-css-inspector>

DSH Web 的官方 CSS 可视化编辑原型。当前是单文件 userscript / 可注入脚本，优先服务本机 `dsh web`。

## 相关项目

- [DSH Typography](https://gitee.com/ljyzp/dsh-typography)（[GitHub](https://github.com/aiyinduiwoxiao/dsh-typography)）：从本项目「配置 1 / 极密」预设拆出的轻量排版版，只改字号、行高和段落 / 标题 / 代码块间距，不做颜色、Token 扫描、取色器、主题面板等；提供 DSH 插件、用户脚本和纯 CSS 三种形式。默认把代码块字号统一为正文字号，并收紧行高和间距，让对话文字更紧凑。两者互不读取配置，同时启用时不要同时修改同一批排版规则。

## 当前能力

- `Ctrl+Shift+C` 开关扫描模式
- 鼠标扫描页面元素，显示范围框和元素标签
- 点击锁定元素
- 自动扫描本机官方 CSS：
  - `@deepseek-ai/dsh-client-ui-theme` 运行时注入的 `<style data-plugin-css>`
  - `@deepseek-ai/dsh-web-frontend/dist/assets/index-*.css`
- 按官方来源分区显示 token，例如 `base.css`、`design-platform.css`
- 浅色 / 暗色 token 独立编辑；当前版本默认独立
- 修改实时覆盖到页面
- 导出 Stylus 可粘贴 CSS
- 双击 token 可自定义短简称
- 导出别名 JSON，导入后自动添加别名
- 撤销 / 重做
- 同步全部已有：亮 → 暗 或 暗 → 亮
- 持续同步：单边编辑自动写到另一边
- 数值支持 `Alt + 滚轮` / 左键按住 + 滚轮
- 数值输入框支持 `← / →` 调值，`↑ / ↓` 切换 token 输入框
- token 前面有类型徽标：颜色 / 字体 / 尺寸 / 阴影 / 渐变 / 数值 / 其他
- 搜索框附近有类型筛选标签
- 修复 hover / 选中元素范围框默认被 `display:none` 吃掉的问题
- 选中元素后自动切到官方 Token，锁定并直接展开对应 token
- 引用范围开关：`全部引用` / `仅生效`
  - 全部引用：收集命中规则里出现过的所有 `var(--dsw-*)`
  - 仅生效：按属性层叠近似选出胜出声明，只锁定最终生效的 token
- 分区单开手风琴：当前分区展开，其他分区自动折叠
- 悬停分区标题约 200ms 自动展开
- 自动播放按钮：自动滚动并高亮下一条可见 token
- 自动播放到折叠分区时会先展开该分区
- 鼠标悬停 / 点击 token 行，会在页面上高亮使用该 token 的元素范围
- token 左侧星标：收藏 / 取消收藏
- 收藏区、历史区：独立虚拟分区，按收藏 / 最近使用排序
- 历史自动记录：聚焦 token 输入框、修改 token、点击 token 行都会记录
- 别名导出会同时带上收藏和历史，导入后自动合并
- 面板标题左侧拖拽柄：拖动面板，位置自动保存
- 双击栏目标题：自定义栏目简称 / 翻译，随别名 JSON 一起导出和导入
- 栏目标题和 token 行都有拖拽柄：拖动自定义面板顺序
- 自定义顺序随别名 JSON 一起导出和导入，`重置排序` 可恢复官方顺序
- 新增「颜色板」页签：聚合已修改颜色 / 收藏颜色 / 全部颜色，色块和 L/D 值一起显示
- 多套配置：保存当前修改、收藏、别名、顺序为配置，下拉快速切换 / 删除
- 配置随别名 JSON 一起导出和导入
- 直接编辑结果会记录到「修改」页签，可单项重置 / 全部清空
- 导出 Stylus 时会为直接编辑生成稳定选择器 + width/height
- 颜色板每张卡带 L/D 原生取色器：快速改浅色 / 暗色值
- 取色器支持实时预览，颜色值变化会进入修改历史
- 分享码：一键复制 Base64 配置码，粘贴即可导入
- URL 导入：支持 JSON URL、分享码 URL 和 `?dshve=` / `#dshve=` 自动导入
- 导出 JSON 现在包含当前 token 覆盖，可直接复现当前修改
- 直接编辑接入全局撤销 / 重做：`Ctrl+Z` / `Ctrl+Shift+Z` 可回退 width/height
- 直接编辑的撤销和 token 覆盖共用同一套历史栈
- 新增「属性」页签：搜索 selector / 属性名 / 属性值，编辑普通 CSS 属性
- 属性编辑会生成组件覆盖 CSS，随 Stylus 一起导出；单项可重置
- Markdown 密度预设：`密度…` 选择紧凑 / 极密 / 恢复默认，一键压缩标题、段落、列表、代码块 banner 高度
- 组件属性覆盖持久化到本地，并随配置导出 / 导入
- 配置支持「设为默认」：选中配置后点一次，下次打开页面自动加载；再次点击取消
- 面板默认收起，点工具栏 ☰ 打开
- 「极密」预设新增代码块字号 / 行高与正文一致
- 锁定期间对应分组保持展开，其他分组不显示
- 选中元素后顶部显示「已锁定 N 项」横幅，可直接解除锁定
- 优先匹配元素自身 token，匹配不到时回退到最近祖先
- 取消「选中元素」筛选后解除锁定
- 选中高亮 2.2 秒后自动消失，重新点击元素会重新显示
- 可选 Pesticide 模式：显示所有元素范围
- 可选直接编辑模式：拖拽右下角调宽高，滚轮调大小

## 使用

### Tampermonkey / Violentmonkey

安装 `dsh-css-inspector.user.js` 后打开：

```text
http://127.0.0.1:3080/
```

按 `Ctrl+Shift+C` 开关扫描模式。

### DevTools Console

打开 DSH 页面，把 `dsh-css-inspector.user.js` 的内容整体粘贴进 Console 并回车。

## 测试 fixture

```bash
npm run fixture
```

然后打开：

```text
http://127.0.0.1:8765/test/fixture.html
```

fixture 里有假的 `@deepseek-ai/*` CSS，用于不启动 DSH 时验证扫描、面板、修改和导出。

## 当前限制

- 只处理官方 CSS，不显示第三方插件和皮肤。
- 还不会读取官方源码文件，只按运行时 `data-plugin-css` / `index.css` 分组。
- 官方核心 bundle 目前统一归到 `index-*.css` 分区，尚未映射回 CSS Module 源文件。
- 同步全部当前作用于全部同时有亮/暗定义的官方 token。
- 颜色快速调、收藏历史、自动播放还没做。
- 分屏右侧滚动条消失还没修。

## 后续优先级

1. 官方 token 目录解析更完整，补 alias JSON 导入导出。
2. 浅暗色同步全部 / 持续同步 / 撤销。
3. 滚轮和方向键调数值。
4. 收藏 / 常用 / 历史。
5. 颜色标记聚合。
6. 折叠分区与悬停展开延时。
7. 分割皮肤 / 分屏滚动条问题。

<a href="https://github.com/deepseek-ai/deepseek-harness"><img src="assets/dsh-badge.png" alt="powered by dsh" width="121" height="20"></a>
