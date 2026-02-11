# Trends & Finance Risk Analyzer Plan (Updated)
## Goal Description

Build a web application that analyzes the correlation between Google Trends keywords (e.g., "gold price", "Tesla stock price", "oil price") and financial asset prices (e.g., Gold, Stocks, Oil).

The app will:

- Identify keyword trend peaks

- Compare them with asset price highs

- Generate a Risk State (NEUTRAL / DEFENSIVE / PROTECT / CRITICAL) based on these signals

This system leverages attention dynamics and information diffusion as a proxy for market risk, capturing both crowding effects and sudden negative narrative spikes.

The key concept:

- 主 AttentionIndex percentile（risk monitor 图）
1. 主图的 date range 固定为最近30天，时间单位是日。

2. 计算：使用用户选定的历史区间（如 2022–2024）,这一时间段的数据作为 context（历史参考数据） 计算，得到AttentionIndex percentile，用来衡量当前一个月每天的关注度对比该历史区间情况处于什么水平。

- Negative Narrative Hook percentile（叠加显示在主图）

用的是：任意日期之前30日的数据：rolling 30-day window

- 历史情况参考 页面（context 图）
为了方便用户选择历史参考区间，在context tab 页面上，分为上下两个图（图1，图2）。
1. 图1显示最近几年(默认为2020-2024)的 该资产的 价格\时序 曲线图，用户可以点击曲线图上的任意两点，以该区间作为参考区间。
2. 系统将拾取用户选择的两点之间的daterange映射为图2的时间轴。
3. 系统要加载用户该指定区间 某个keywords的关注度数据，计算出AttentionIndex percentile，以便评估当前资产的关注度处于历史什么水平。
4. 图2应当在用户选择后，刷新时间轴，并显示计算出该指定区间的某keyword 的 AttentionIndex percentile：
Focuses on defining the "Attention Regimes" over that Regime.
- **Chart Type**: Regime-Annotated Line Chart.
- **Regime Bands**:
    -   **Grey**: < P70 ("Noise")
    -   **Yellow**: P70 - P85 ("Warming Up")
    -   **Orange**: P85 - P90 ("Pre-Critical")
    -   **Red**: > P90 ("Extreme Crowding")

## Tech Stack

- Framework: Next.js (App Router)

- Styling: Tailwind CSS (modern, premium aesthetics)

- Data Visualization: Recharts (dual-axis chart)

- Data Sources:

  - Google Trends (google-trends-api)

  - Finance: yahoo-finance2

  - Future optional: Twitter / Reddit mention rate

- Math/Analysis: Custom logic for peak detection, rolling percentile, and distribution analysis


## Architecture
### Backend (Next.js API Routes)

src/app/api/analyze/route.ts:

- Inputs:

  - yearRange (e.g., 2022–2024)

  - keywords[] (main attention keywords)

  - assetSymbol (e.g., GOLD, TSLA, WTI)

- Processing Steps:

  - 1. Fetch trend data for main keywords

  - 2. Fetch historical asset data

  - 3. Compute  AttentionIndex:

    - Max or weighted combination of all main keywords

    - calculate percentile base on the history data of combination trends
  
  - 4. hover to the asset price curve line at one point (must latest than history data),  Computing Negative Narrative Hooks word's rolling percentile for the last 30-day window (short-term sensitivity) befor the point

  - 5. Trigger Negative Narrative Hooks if behavior/emotion-oriented keywords spike

  - 6. hover to asset price point(must latest than history data), showing the target point's  AttentionIndex percentile ,and showing the risk state of this point


### Risk Calculation Logic
Attention- | Based Risk
---------------------------
Risk State	| Condition
NEUTRAL	| AttentionIndex < 75th percentile
DEFENSIVE	| AttentionIndex ≥ 75th percentile
PROTECT	| AttentionIndex ≥ 90th percentile
CRITICAL	| AttentionIndex ≥ 95th percentile AND Negative Narrative Hook triggered

### Negative Narrative Hook

- Monitors behavior/emotion-driven keywords that capture short-term anxiety

- Triggered when recent 30-day rolling percentile ≥ 90th and acceleration ≥ threshold

- Only active when main AttentionIndex is extreme (p95+)

#### Example Hook structure:
```ts
interface RiskHook {
  id: string
  description: string
  isEnabled(context: RiskContext): boolean
  detect(input: HookInput): HookResult | null
  effect: RiskEffect
}

interface HookInput {
  keyword: string
  trendSeries: number[]
  currentValue: number
  percentile: number
  acceleration: number
}

interface HookResult {
  triggeredAt: string
  severity: 'LOW' | 'MEDIUM' | 'HIGH'
  reason: string
}

interface RiskContext {
  attentionPercentile: number
  isAttentionExtreme: boolean
  asset: string
  timeframe: { start: string, end: string }
}


#### Example Negative Narrative Keywords

- Gold: "should I sell gold", "gold price crash", "gold price drop today"

- Stocks: "should I sell stocks", "stock price drop today", "panic selling"

- Oil: "should I sell oil", "oil price crash", "oil price drop today"

### Rolling Window Percentile

- Negative Narrative Hook uses a 30-day rolling window to compute percentile and acceleration

- Main AttentionIndex can use full historical percentile or selected year range

- Ensures short-term spike sensitivity while avoiding historical dilution

## Frontend Components

- InputSection.tsx: User inputs (keywords, year range, asset symbol)

- RiskIndicator.tsx: Gauge or alert showing current/latest Risk State

- TrendsChart.tsx: Dual-axis chart for Asset Price vs AttentionIndex

- Hovering over data points shows:

  - Trend Value

  - Calculated Risk State

  - Hook-triggered alerts (if CRITICAL)


## Risk State FSM (Unified)

graph TD
    NEUTRAL -->|Attention ≥ 75th| DEFENSIVE
    DEFENSIVE -->|Attention ≥ 90th| PROTECT
    PROTECT -->|Attention ≥ 95th AND Hook| CRITICAL
    CRITICAL -->|Attention < 95th| PROTECT
    PROTECT -->|Attention < 90th| DEFENSIVE
    DEFENSIVE -->|Attention < 75th| NEUTRAL

## Notes

- AttentionIndex measures crowding/关注度

- Negative Narrative Hook captures sudden behavior-driven anxiety

- System is event-driven rather than linear indicator stacking

- Supports multiple assets (Gold, Stocks, Oil) with reusable keyword configuration

- Future extensions: multi-channel Attention (Twitter, Reddit, News)

## Assets keywords mapping

```json
{
  "assets": [
    {
      "asset": "gold",
      "mainAttentionKeywords": [
        "gold price",
        "buy gold",
        "gold investment"
      ],
      "negativeNarrativeHooks": [
        {
          "id": "gold_fomo",
          "description": "Sudden surge in behavioral negative keywords for gold",
          "keywords": [
            "should I sell gold",
            "gold price crash",
            "gold price drop today",
            "gold investment risk",
            "panic selling gold"
          ],
          "triggerCondition": {
            "rollingWindowDays": 30,
            "minPercentile": 0.9,
            "minAcceleration": 1.5
          }
        }
      ]
    },
    {
      "asset": "stocks",
      "mainAttentionKeywords": [
        "stock market",
        "S&P 500",
        "Dow Jones",
        "NASDAQ"
      ],
      "negativeNarrativeHooks": [
        {
          "id": "stocks_fomo",
          "description": "Sudden surge in behavioral negative keywords for stocks",
          "keywords": [
            "should I sell stocks",
            "stock price drop today",
            "panic selling",
            "market correction",
            "sell everything"
          ],
          "triggerCondition": {
            "rollingWindowDays": 30,
            "minPercentile": 0.9,
            "minAcceleration": 1.5
          }
        }
      ]
    },
    {
      "asset": "oil",
      "mainAttentionKeywords": [
        "oil price",
        "crude oil price",
        "WTI oil price",
        "Brent oil price"
      ],
      "negativeNarrativeHooks": [
        {
          "id": "oil_fomo",
          "description": "Sudden surge in behavioral negative keywords for oil",
          "keywords": [
            "should I sell oil",
            "oil price crash",
            "oil price drop today",
            "oil investment risk",
            "panic selling oil"
          ],
          "triggerCondition": {
            "rollingWindowDays": 30,
            "minPercentile": 0.9,
            "minAcceleration": 1.5
          }
        }
      ]
    }
  ]
}
```

## 配置说明

1. mainAttentionKeywords

- 用于计算主 AttentionIndex

- 捕捉整体关注度趋势，判断是否进入极端区

2. negativeNarrativeHooks

- 每个 Hook 监控特定的行为/情绪关键词集合

- rollingWindowDays：用于计算短期滚动百分位

- minPercentile：当短期百分位 ≥ 阈值时触发

- minAcceleration：检测最近 attention 是否快速上升

3. 灵活性

- 可以为同一资产添加多个 Hook

- 每个 Hook 可独立定义关键词集合和触发条件

- 前端可提供 UI 让用户自定义关键词或修改阈值