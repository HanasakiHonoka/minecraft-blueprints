# ATM9 Mekanism 裂变反应堆与产线规划蓝图库

本项目整理了 **All the Mods 9 (Mekanism 10.4)** 裂变反应堆从前期起步到终局满配发电的 4 套交互式可视化蓝图，可直接托管在 GitHub Pages 上在线查阅与照图搭建。

## 包含蓝图

1. **[11×7 基础裂变燃料产线与工艺流程图](./blueprints/fissile_fuel_blueprint.html)**（44 mB/t，10 台核心机器，物理隔离零串气 + SVG 工艺总图）
2. **[4×3 超紧凑贴脸直连裂变燃料产线](./blueprints/compact_fissile_fuel_4x3.html)**（44 mB/t，12 格占地，0 根内部气体管道，Y+1 / Y0 / Y-1 三层视图 + 6 面配置）
3. **[6×3 裂变燃料 + 聚乙烯丸（HDPE）联产蓝图](./blueprints/compact_fuel_and_hdpe_6x3.html)**（在 4×3 西侧无损扩展 2×3 聚乙烯丸模块，稳产 2 聚乙烯丸/秒，内置防死锁与防乙烯堵死设计）
4. **[11×11×11 终局钠冷核电站总规划](./blueprints/endgame_11x11_masterplan.html)**（328 mB/t 满烧，8×5 终局 17 台燃料产线 + 9×9×9 热力锅炉 + 13×13×18 工业涡轮机，满效率发电 26.24 MFE/t）

## 在线部署（GitHub Pages）

仓库已内置 `.github/workflows/pages.yml`：
1. 将代码推送到 GitHub 仓库的 `main` 分支；
2. 在 GitHub 仓库的 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**；
3. 等待约 30 秒部署完成，即可通过 `https://<你的GitHub用户名>.github.io/atm9-mekanism-blueprints/` 公网访问。
