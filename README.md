# 墨鱼背单词

透明的单行单词浮层，挂在网页角落。鼠标靠近才显示，点击或滚轮翻词，四种样式可切换。

## 安装

1. 安装 [Tampermonkey](https://www.tampermonkey.net/) 或暴力猴。
2. 点下面的安装链接，在打开的页面点「安装」（任选一个能打开的）：

- [安装脚本（加速镜像 1）](https://gh-proxy.com/https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/maoyu-vocab.user.js)
- [安装脚本（加速镜像 2）](https://gh-proxy.org/https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/maoyu-vocab.user.js)
- [安装脚本（jsDelivr）](https://cdn.jsdelivr.net/gh/lixiuyuanan/maoyu-vocab@main/maoyu-vocab.user.js)
- [安装脚本（GitHub raw）](https://raw.githubusercontent.com/lixiuyuanan/maoyu-vocab/main/maoyu-vocab.user.js)

## 使用

| 操作 | 效果 |
| --- | --- |
| 鼠标靠近浮层 | 显示 |
| 左键单击（含浮层下方扩展区域） | 下一个词 |
| 右键单击 | 上一个词 |
| 滚轮向下 / 向上 | 下一个词 / 上一个词 |
| 按住左键拖动 | 移动位置，重启浏览器后仍保留 |
| `Alt+W` | 隐藏 / 显示 |
| `Alt+Shift+W` | 打开设置 |

设置面板里可以切换样式（A 注释、B 双行、C 脚注、E 一行）、字号，选择词库，指定只在某些网站显示，读取本地文件夹或导入 `.txt/.json` 词表，以及「更新词表」从 GitHub 拉取最新词表。

每个词表单独记住上次读到哪个词：切换词表、刷新页面或关闭浏览器后，再从该词表继续。

## 墨墨今日任务

在设置面板的「墨墨」里粘贴开放 API 的 Token，点「保存」，脚本会测试并同步。

- Token 获取：点面板里的「获取 Token」，登录墨墨后复制；网页 Token 有效期约 7 天。
- 每天首次打开自动同步一次，当天用缓存；也可以点「立即同步」手动刷新，或关掉「每天自动同步」。
- 同步后词库列表里会出现「墨墨 · 今日」。设置里可勾选「未学习 / 今天新学 / 复习过」，词库按勾选合并，默认全选；只勾「未学习」就是今天剩下的任务。
- 浮层进度会显示当前队列进度和墨墨账户进度，例如 `3/10 · 墨墨 50/60`；「新/复」标记可单独关闭。
- 只读：只获取今日单词和进度，不写回学习计划，不改账号数据。
- Token 只保存在本机的油猴存储里，不会提交到仓库或上传到其他服务。

首次切换到这个词库时会下载约 4MB 的中英词典并缓存；词典里没有的词会自动用 Bing 词典接口查询并缓存，之后离线也能看。

## 墨墨网页背词（同步回墨墨）

「墨墨」区块里的「网页背词」可以在网页上直接背墨墨今日队列，并把评分同步回墨墨 App / 网页端。

- 获取 `ws_token`：浏览器打开 [墨墨网页版](https://www.maimemo.com/) 并登录。最省事的方式是在墨墨网页上打开设置，点「读取网页 Token」——脚本会读取登录后同域 cookie 里的 `userToken`（就是 `ws_token`）并自动连接；也可以在墨墨网页版点「开始学习」后按 F12 打开 Network，复制明文 `token` 粘贴到「粘贴网页版 ws_token」，再点「保存并连接」。开放平台的 REST API Key 不能用于这里。
- 连接成功后词库列表会切到「墨墨 · 网页背词」；之后在任意网页打开设置，如果已存过 Token 会自动重连。
- 浮层先只显示单词：左键单击（或空格 / 回车）揭晓音标和释义，再按 `1` 认识、`2` 模糊、`3` 忘记、`4` 连按两次标为太简单；`Backspace` / `←` 回退到上一个词重判。
- 评分通过墨墨网页端协议提交，进度由服务端下发（只有「认识」会推进），右侧显示 `墨墨 已完成/总数`。背完或切走词库会断开连接。
- 网页 Token 只保存在本机的油猴存储里，不会提交到仓库或上传到其他服务。
- 该功能走的是墨墨网页端的非官方私有协议，协议升级可能失效，账号风险由使用者自行承担；仅用于个人学习，请勿用于刷数据。协议参考 U2yyy/MoFish，声明见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

## 词库

- 内置示例词库（20 词）。
- GitHub 远程词库：`words/cet4_recent.txt`，705 个近年四级高频词。点设置里的「更新词表」即可拉取并切换。
- 本地文件夹：把多个 `.txt/.json` 词表放进一个文件夹，设置里点「读取文件夹」，之后自动读取。
- 文件导入：单次导入一个或多个词表。
- 删除：选中导入或更新得到的词表，点「删除词表」，再点一次「确认删除」。文件夹词表请从文件夹里删。

词表格式（每行一个词，`#` 开头为注释）：

```
单词|音标|释义
单词|音标|释义|例句
```

也支持 `单词|释义`、制表符分隔和 JSON 数组。

## 更新

Tampermonkey 会按 `@updateURL` 定期检查脚本更新，不需要重新安装。

词表更新与脚本分开：脚本菜单或设置面板的「更新词表」会从 GitHub 拉取 `words/cet4_recent.txt`。脚本内置多个下载源（加速镜像、jsDelivr、raw、GitHub API），会按顺序自动重试，无需手动换源。

## 文件

- `maoyu-vocab.user.js`：用户脚本。
- `words/cet4_recent.txt`：705 词词表（`单词|音标|释义`）。
- `words/cet4_recent.csv`：同一词表的 Excel 版本，含词频排名、出现次数、考试标签等列。
- `words/dict_cn.txt`：墨墨同步用的中英词典，66,503 词（`单词|音标|释义`）。
- `THIRD-PARTY-NOTICES.md`：第三方声明与 MoFish MIT 许可文本。

## 词表来源

- 词频：2021–2025 年四级真题语料，取词元词频前 2000，剔除初中/高中已收录词、功能词、专有名词与测试用词。
- 释义与标签：ECDICT（MIT）。
- 音标：ipa-dict en_US（MIT）。
- 墨墨词典：IdleRead / ECDICT（MIT）；缺词由 Bing 词典页面接口按需查询，仅缓存在本机。
- 墨墨学习数据：墨墨背单词开放 API（只读）；网页背词协议参考 U2yyy/MoFish（MIT），声明见 `THIRD-PARTY-NOTICES.md`。

## 许可

MIT，见 [LICENSE](LICENSE)。
