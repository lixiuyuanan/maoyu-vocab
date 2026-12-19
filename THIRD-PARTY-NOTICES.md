# 第三方声明

本项目的「墨墨网页背词」功能参考了 U2yyy/MoFish 逆向的墨墨网页端私有 WebSocket 协议
（事件编号、信封字段、Protobuf 编解码与反作弊时长规则），协议层以 JavaScript 重新实现，
未复制其 Python 源码。

- 项目：MoFish（https://github.com/U2yyy/MoFish）
- 许可：MIT License，Copyright (c) 2026 U2y
- 参考文件：`maimemo.proto`、`momo_ws.py`、`AGENTS.md`、`README.md`

## MoFish MIT License

```
MIT License

Copyright (c) 2026 U2y

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## 其他来源

- 释义与标签：ECDICT（MIT）
- 音标：ipa-dict en_US（MIT）
- 墨墨词典：IdleRead / ECDICT（MIT）；缺词由 Bing 词典页面接口按需查询，仅缓存在本机
- 墨墨学习数据：墨墨背单词开放 API 与网页端协议，非官方，仅作个人学习使用
