# 桌宠饮食健康（Desktop Pet Nutrition）

一款陪伴式的桌面宠物应用：宠物常驻在你的桌面上，同时帮你记录三餐、追踪营养摄入，并根据你的身体状况给出个性化的饮食提醒。

## ✨ 功能特性

### 🐾 桌面宠物
- 透明无边框窗口，宠物悬浮在桌面上，可自由拖拽移动
- 基于雪碧图（spritesheet）的帧动画：idle / walk / run / eat / happy / sad / wave / sick 等多种状态
- **支持自定义/社区宠物**：只需一个 `pet.json` + 一张 `spritesheet.webp`，即可导入新宠物
  - 支持三种导入方式：标准素材文件夹、裸雪碧图（自动推断动作网格）、`.zip` 压缩包（兼容 GitHub 下载包）
  - 内置宠物 `nika` 位于 [`pets/nika`](pets/nika)
  - 用户自行导入的宠物会被拷贝到系统用户数据目录下的 `pets` 文件夹中，与应用代码解耦
- 宠物的心情/状态会随饮食达标情况变化，形成正向反馈

### 🍽️ 饮食营养管理
- **六大营养素 + 水 + 游离糖**：热量、蛋白质、脂肪、碳水化合物、水分、游离糖，核心指标默认展示
- **细分维生素**：维生素 A / C / D / E / K，以及 B 族（B1 / B2 / B3 / B6 / B12）与叶酸
- **细分微量元素**：钙、铁、锌、钾、镁、硒、碘、磷
- **其他需关注成分**：钠（盐）、胆固醇、饱和脂肪、膳食纤维、咖啡因
- 每种成分都有"上限 / 标准 / 理想"三档阈值，低于标准提示补充，超过上限发出警告
- **游离糖严格遵循 WHO 定义**：仅统计人为添加的糖及蜂蜜/果汁中的糖分，天然存在于完整水果、无糖乳品中的糖不计入游离糖

### 📊 个性化饮食标准
首次使用需填写身高、体重、年龄、性别、运动量档位，系统基于 Mifflin-St Jeor 基础代谢公式与膳食指南比例关系，自动计算你的每日营养阈值，并支持三档严格程度：

| 档位 | 说明 |
| --- | --- |
| 安全就行 | 容忍范围较大，仅在明显超标/严重不足时提醒 |
| 健康饮食 | 按主流膳食指南把关，兼顾生活弹性与健康 |
| 严于律己 | 向理想值看齐，更严格的自律标准 |

### 🤖 AI 食物分析 & 记录
- 内置常见食物库，选择即可快速记账
- 支持用自然语言描述食物，由 AI 分析并拆解出营养成分
- 本地食物库持续维护 & 修正（如 2024 年发现的"香蕉游离糖"问题已修复）

### 🌍 外部食物数据源集成
- **[USDA FoodData Central](https://fdc.nal.usda.gov/)**：美国农业部食品数据库，提供细粒度维生素/微量元素数据
- **[Open Food Facts](https://world.openfoodfacts.org/)**：开放食品数据库，覆盖大量包装食品
- 检索与展示均支持中英文食物名称互译，中文用户可直接用中文搜索国外食品数据库

## 🛠️ 技术栈

- **Electron** —— 跨平台桌面应用容器
- **React + TypeScript** —— 渲染进程 UI
- **Vite** + `vite-plugin-electron` —— 开发/构建工具链
- **better-sqlite3** —— 本地数据持久化（用户资料、饮食记录、食物库）
- **adm-zip** —— 宠物 `.zip` 素材包解压
- 自定义 `pet-asset://` 协议，安全加载用户宠物目录下的图片资源

## 📁 项目结构

```
desktop-pet-nutrition/
├── electron/
│   ├── main/                    # 主进程
│   │   ├── data/builtinFoods.ts       # 内置食物库
│   │   ├── repositories/              # SQLite 数据访问层（食物/日志/宠物/用户资料）
│   │   ├── services/
│   │   │   ├── aiFoodAnalyzer.ts      # AI 食物成分分析
│   │   │   ├── petImportService.ts    # 宠物导入 & 校验
│   │   │   ├── petMoodService.ts      # 宠物心情联动
│   │   │   └── externalFoodSources/   # USDA / Open Food Facts 客户端 + 名称翻译
│   │   └── windows/              # 宠物窗口 & 快捷面板窗口
│   └── preload/                  # 预加载脚本（IPC 桥接）
├── src/
│   ├── renderer/
│   │   ├── pet-window/            # 桌面宠物渲染视图
│   │   └── quick-panel/           # 饮食记录/仪表盘/设置面板
│   └── shared/                    # 主进程与渲染进程共享的类型与逻辑
│       ├── nutrients.ts               # 营养素定义（唯一事实来源）
│       ├── thresholdEngine.ts         # 个性化营养阈值计算引擎
│       └── profile.ts                 # 用户资料与标准档位定义
├── pets/nika/                    # 内置宠物素材
└── package.json
```

## 🚀 快速开始

```bash
# 安装依赖
npm install

# 开发模式运行（Vite + Electron 热重载）
npm run dev

# 构建产物（不打包安装程序）
npm run build:app

# 构建可分发的安装包
npm run build
```

> macOS 下如遇到 `better-sqlite3` 原生模块版本不匹配，可执行 `npm run rebuild` 重新编译。

## 🐹 添加自定义宠物

将宠物文件夹放入用户数据目录下的 `pets` 文件夹（应用内的"宠物管理"面板也支持直接导入文件夹或 `.zip` 包），最简单的宠物包只需要：

```
my-pet/
├── pet.json          # 宠物元数据 + 动作帧配置
└── spritesheet.webp  # 雪碧图，每一行代表一种动作
```

`pet.json` 示例：

```json
{
  "id": "my-pet",
  "displayName": "我的宠物",
  "spritesheetPath": "spritesheet.webp",
  "animations": {
    "idle": { "row": 0, "frameWidth": 256, "frameHeight": 208, "frameCount": 5, "frameDurationMs": 450, "loop": true }
  }
}
```

若只提供雪碧图而没有 `pet.json`，应用会自动根据图片尺寸推断动作网格并回写一份配置，方便后续微调。

## 📄 License

本项目仅供个人学习与使用。
