# MC 模组蓝图库（纯静态 · 零数据库 · GitHub Pages 托管）

一个**不局限于单一整合包、不局限于单一模组**的通用 Minecraft 蓝图档案馆。采用 **Git + JSON 文件索引（零数据库、零后端、零构建步骤）** 架构，统一管理：
* **📐 交互式机器与产线布局图**（Mekanism、AE2、Create、工业先锋、GregTech 等任意模组）
* **🏗️ 建筑小帮手（Building Gadgets 1 / 2）结构蓝图码**（支持在线一键复制、自动解析尺寸与材料清单、下载 `.txt`）

---

## 目录结构

```text
├── index.html                  # 通用蓝图库门户（搜索 + 整合包 / 模组 / 类型动态筛选）
├── gadget-tool.html            # 建筑小帮手蓝图解析 & 新条目 JSON 生成器
├── data/
│   └── catalog.json            # 全站唯一数据索引（新增任何内容只需在这里加一条）
├── blueprints/                 # 交互式机器/产线布局 HTML（按模组分文件夹）
│   └── mekanism/
│       ├── fissile_fuel_blueprint.html
│       ├── compact_fissile_fuel_4x3.html
│       ├── compact_fuel_and_hdpe_6x3.html
│       └── endgame_11x11_masterplan.html
├── gadgets/                    # 建筑小帮手 / 结构蓝图纯文本文件 (.txt)
│   └── example-bg2-9x9-room.txt
└── assets/
    ├── site.css                # 深/浅色主题变量
    └── nav.js                  # 通用顶部导航栏（自适应目录深度）
```

---

## 如何新增一条内容（无需数据库，30 秒搞定）

### 方式 1：新增一条「建筑小帮手」蓝图
1. 打开站点顶部的 **「➕ 录入 / 解析助手」**（`gadget-tool.html`）；
2. 粘贴从游戏里 **建筑小帮手（模板管理器）** 复制出来的蓝图字符串，工具会自动解析尺寸和方块清单；
3. 填好标题、整合包、模组与标签：
   * 点击 **下载 `.txt` 文件**，放入 `gadgets/` 目录；
   * 点击 **复制 `catalog.json` 片段**，粘贴进 `data/catalog.json` 的 `items` 数组；
4. 执行 `git add -A && git commit -m "add: xxx" && git push`，约 30 秒后公网自动生效！

### 方式 2：新增一份「其他模组的交互式产线布局图」
1. 在 `blueprints/<模组名>/` 下放入新的 `.html` 文件（在 `<head>` 引入 `../../assets/site.css` 和 `../../assets/nav.js` 即可自动获得统一导航栏与主题）；
2. 在 `data/catalog.json` 中新增一条 `"type": "diagram"` 记录；
3. `git push` 后首页会自动生成对应的整合包和模组筛选标签，无需修改任何前端代码。
