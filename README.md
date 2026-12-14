# lufei-spinner 🦌

> 古者庶人，鹿菲草芰，縮絲尚韋而已。

> 黄景仁号鹿菲子。

月盈亏，诗流转。

Claude Code 插件：Claude 干活（回合进行中）时——

- 提示区上方**每 5 秒轮播一行名家诗句**，中英双语，内置 300 余首（外国诗 + 中国古典诗词 + 新诗）；
- 动画行后缀随时间盈亏循环**月相**：🌑 🌒 🌓 🌔 🌕 🌔 🌓 🌒，一轮 16 秒，不倒跳。

回合结束自动消失，不挡路。

> A Claude Code plugin: while a turn is working, the area above the prompt cycles one line of a famous poem (Chinese + English, over 300 poems built in — world poetry plus classical and modern Chinese verse) every 5 seconds, and the spinner's suffix traces the phases of the moon.

## 安装 / Install

在 Claude Code 提示符输入：

```
/plugin install lufei-spinner --marketplace glorysdj/lufei-spinner
```

按 `y` 添加 marketplace、选择安装范围（user / project）即可。

也可在 shell 里：

```
claude plugin install lufei-spinner --marketplace glorysdj/lufei-spinner
```

装好后发一条消息，Claude 干活时就能看到诗句滚动。

## 行为细节

- **诗句**：每回合从 300 余首里随机取起点，之后按顺序每 5 秒换一首；重载/重启后起点重新随机，不会每轮从同一首开始。
- **月相**：spinner 行的默认后缀 `…` 被改写为 `… 🌑` 形式，时间 / token 计数不受影响。
- 只在回合工作时出现；有其他提示带（survey）时让路。

## 关于诗句

- 外国诗：英文行为原作短句节引，中文行为本项目原创译文；
- 中国诗：中文行为原作（古典诗词与新诗），英文行为本项目原创译文；
- 标注「（传）」的行为后世流传的托名引文；
- 古诗大多已进入公有领域；近现代诗人的短句引用基于引用目的，版权归原诗人或其遗产管理方所有。如权利人异议，欢迎开 issue。

## 开发

```
claude plugin validate <本仓库根目录>     # 校验 manifest 与 hooks 模块
claude --plugin-dir <本仓库根目录>        # 起一个加载本插件的会话，改文件热重载
```

`hooks/register.tsx` 是 hooks 模块：`prompt.submit` 起秒表，`ui.render` 分别渲染 `AbovePrompt` 诗句行和 `Spinner` 后缀，两个游标走 `$.state` 的 atom。

## License

MIT —— 代码与中文译文见 [LICENSE](LICENSE)；原诗版权归各诗人。
