# 一场坦克战，微操能值多少钱？

[研究正文](https://hugohe8380.github.io/Red-Alert-AI/) · [实际体验](https://hugohe8380.github.io/Red-Alert-AI/lab.html)

Hugo 的 AI 游戏课程研究。打开 index.html 即可离线阅读。研究对象是《红色警戒 2》原版普通级灰熊与犀牛。参数来源及限制见正文。线稿和 Canvas 车辆仅为示意，未使用原版模型。背景是生成的原创场景。没有选手录像训练数据。

## 复现步骤

用 Node.js 22 或更新版本在仓库根目录运行 `node test.cjs`。它重跑 480 场战斗并逐行核对 results.csv，再复跑 3 种中路补给设置的战略训练。修改规则后可以运行 `node test.cjs --export` 更新数据文件，研究正文中的静态图表和分析需要另行核对。

- engine.js 包含确定性战斗和独立的七回合 Q-learning 扩展实验（在战场的模拟规则说明中可访问）。战斗每步 0.1 秒，相当于 4 个模拟计时单位，未对标实际游戏速度。脚本采用全图可见、锁定必中、简化避碰。全灭即停，超时按剩余辆数。
- battle.js 绘制交火、处理手动命令和回放。study.js 包含战术和经济假设、批量实验、战略训练界面。
- 研究的 4 组策略按顺序逐项加入技巧。附录的 5 组消融则从全开出发，每次单独关闭一项，另加全部关闭。两者不要混用。

## results.csv

- setup 为 budget（9 灰熊对 7 犀牛）、number（10 灰熊对 10 犀牛）、rhino（10 犀牛镜像）、grizzly（10 灰熊镜像）。
- policy 为蓝方的 basic（仅就近）、focus（仅集火）、noSplit（集火及撤退）、expert（三项全开）。红方固定 basic。
- seed 为 33–62，决定初始位置。blue_left 和 red_left 为剩余车辆，blue_waste 和 red_waste 为伤害溢出，ticks 为模拟步数，net_trade 为击毁红方总价减蓝方损失总价。

补充试验由 threshold.js 在相同开局下扫描撤退线。threshold.csv 共 150 场，shots 为蓝方发射数，out_of_range_steps 为蓝方存活单位无可射击目标的累计步数（乘 0.1 得车秒）。同一测试命令也会核对这份文件。

## 分兵对照

flank.js 在同预算组中关闭撤退，保留集火和火力分配。抽 1 辆时取后排最上方，抽 2 辆时取后排两端，其他车辆和红方开局位置不变。flank.csv 共 90 行，dispatched 是派出数量，front_trade 是正面净交换，cost_vs_all 是相同开局下全队集中时的净交换减去当前正面净交换。矿区收益为单独假设，未纳入模拟。测试命令会逐行核对这份数据。
