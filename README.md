# dsh-approval-explain

给 DeepSeek Harness（DSH）审批弹窗加一条「解释动机 / 加批注」通道的插件。

审批弹窗原本只有「拒绝」和「允许」。很多时候并不想拒绝，只是没看懂 agent 为什么非要执行这一步。这个插件在系统卡片下方追加一行控件：写下批注、点「拒绝并请它说明」，本次调用不会执行，同时你的问题会作为一条消息送到 agent 当前回合；agent 说明动机后停下，等你决定下一步。

## 效果

```
[ 拒绝 ]  [ 允许一次 ]              ← 系统原卡片，保持不变
 ? 解释动机 / 加批注                ← 本插件新增
```

点开后（可选批注，最多 2000 字）：

```
先让它解释（本次审批会按「拒绝」处理）
调用不会执行。请求发出后这一轮审批就以「拒绝」结束，agent 会说明动机后停下等你。
[ 例如：为什么必须用这条命令？会影响哪些文件？ ]
                      [ 拒绝并请它说明 ]  [ 取消 ]
```

## 安装

本地目录安装（推荐，可随改随生效）：

```sh
git clone https://github.com/Phoenix1x/dsh-approval-explain.git
```

然后在 DSH 的「插件」页用 **添加插件** 选择克隆下来的目录；或在 DSH 会话里让 agent 用 `plugin_manager install_bundle` 指向该目录。装好后刷新窗口（Ctrl+R）或重启应用。

## 行为

- 只接管工具审批（`kind === 'approval'` 且带工具名的待处理交互），不影响问答工具、计划批注等弹窗；解析不到当前会话时不显示该行控件。
- 复用 DSH 自带的审批卡片渲染工厂（`conversation.approval.card`），警告标签、工具详情、Enter/Esc、允许方式全部沿用系统实现。
- 提交时先把消息交给 Host（最多等 15 秒），再把审批判为拒绝；发送期间卡片被临时锁住，避免"已请求解释、工具却同时执行"。消息未送达时弹窗不消失。
- 消息是普通用户消息（steering），会进入会话记录；内容包含工具名、审批说明、你的批注，以及"说明完停下等用户决定"的要求。
- 渲染异常时自动回退成系统原卡片。

## 限制

- 解释只能发生在拒绝之后：审批挂起时 agent 正阻塞在那个调用上。
- 本次审批以「拒绝」结束，不是暂停后恢复；模型需要重新发起调用才会再请求授权。
- 暂不支持「允许并附批注」。
- 文案随界面语言在中文 / 英文间切换。

更多细节见 [docs/DETAIL.md](docs/DETAIL.md)。

## 结构

```
package.json         # bundle 清单：dsh.bundle.patch + dsh.client
cordis.patch.yml     # 一行 Loader 条目（Host 侧为空实现）
lib/index.js         # Host half：no-op
lib/client.js        # 浏览器 half：接管 conversation.composer、渲染系统卡片、追加通道
locale/zh.json|en.json  # 插件页标题 / 描述 / 详情路径
icon.svg             # 插件图标
```

## License

MIT
