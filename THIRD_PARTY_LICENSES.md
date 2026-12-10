# 第三方许可与来源

本项目页面代码为原创实现。以下是与数据和文本相关的来源说明。

## 1. 六十四卦白话解读与场景解读数据

来源仓库：[Skywalkerhm/yaogua](https://github.com/Skywalkerhm/yaogua)

该仓库以 MIT License 发布，版权声明如下：

```text
MIT License

Copyright (c) 2026 爻卦 contributors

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

本项目对其中的白话解读、场景解读和爻辞白话进行了简体化、文本校对与页面适配。

## 2. 经传文本

《周易》经传原文属于公版文本。文本整理参考：

- [wangxb96/Classical-Chinese-Text-Dataset](https://github.com/wangxb96/Classical-Chinese-Text-Dataset)
- [Skywalkerhm/yaogua](https://github.com/Skywalkerhm/yaogua)

经传原文仅作为公版古籍文本使用；不同版本之间存在异体字、通假字和句读差异，页面采用较通行的简体整理本，个别地方参考两套文本做了校对。

## 3. 繁简转换参考

数据整理阶段参考了 [OpenCC](https://github.com/BYVoid/OpenCC) 的 `TSCharacters` 繁简映射，用于统一部分异体字。

OpenCC 采用 Apache License 2.0。本项目运行时不包含 OpenCC 代码或字典，仅在生成数据文件时使用其映射作字形归一。

## 4. 免责声明

古籍文本与白话解读仅供文化体验、自省和娱乐。卦象分析不构成医疗、法律、投资、婚恋或任何专业决策建议。
