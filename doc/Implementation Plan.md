# Trends & Finance Risk Analyzer Plan
## Goal Description
Build a web application that analyzes the correlation between Google Trends keywords and financial asset prices.
**Core Concept**:
- **Long-term/Structural Risk**: Measured by the **Main Attention Index** using the *entire selected historical range* as the baseline distribution.
- **Short-term/Panic Risk**: Measured by **Negative Narrative Hooks** using a *rolling 30-day window* to detect sudden sentiment shifts.
## Tech Stack
- **Framework**: Next.js (App Router)
- **Deployment**: **Cloudflare Pages**
- **Backend Logic**: **Cloudflare Pages Functions / Workers** (Edge Runtime)
- **Database/Cache**: **d1 / KV** (For caching Price & Trend relationships)
- **Package Manager**: **pnpm** (Efficient disk usage)
- **Styling**: Tailwind CSS
- **Visualization**: Recharts
- **Data**: `google-trends-api`, `yahoo-finance2`
## Logic & Architecture
### 1. Main Attention Index (Global Baseline)
- **Calculation**:
    1. Fetch trend data for Main Keywords.
    2. Combine into a single `AttentionIndex` series.
    3. **Percentile Calculation**: Compute percentiles for *every point* based on the distribution of the **ENTIRE dataset**.
- **Risk Thresholds**:
    - **NEUTRAL**: < 75th percentile
    - **DEFENSIVE**: ≥ 75th percentile
    - **PROTECT**: ≥ 90th percentile
    - **CRITICAL**: ≥ 95th percentile (plus Hook check)
### 2. Negative Narrative Hook (Rolling Baseline)
- **Trigger Condition**:
    - Rolling 30-day Percentile ≥ 90th.
    - High Acceleration.
### 3. Historical Context Tab (Implemented)
- **Top Chart**: Interactive Price Context
    - Displays full asset history(2020-2025).
    - **Interaction**: User clicks two points to define the "Historical Reference Period" (Baseline).
- **Bottom Chart**: Regime Analysis
    - Updates to reflect the **exact risk regimes** (Percentile Bands) calculated over the user-selected period, applied to the selected view.
    - Provides immediate visual feedback on how "crowded" the trade was during that specific historical window.
### 4. Infrastructure (Cloudflare Edge)
-   **Runtime**: All API routes must be Edge compatible (`export const runtime = 'edge'`).
-   **Caching Layer (KV/D1)**:
    -   Since external APIs (Google/Yahoo) have rate limits, we **MUST** cache results.
    -   Structure: Store `TrendSeries_{Keyword}_{Year}` in KV.
    -   Strategy: Check KV -> Miss -> Fetch API -> Write KV.
## UI Design & Visualization
### Aesthetic Direction
**Style**: Professional Trading Risk System (Institutional Grade).
- **Not**: A consumer sentiment app.
- **Is**: High information density, precise typography (e.g., Mono fonts for numbers), sharp contrast, serious tone.
### Components
#### 1. The Main Dashboard (Risk Monitor)
- **Main Chart**: Price vs Attention with colored Risk Bands.
    - **Status Overlay**: Heads-Up Display showing `CRITICAL`/`P92` on **Double Click**.
    - **Interaction constraint**: **Double Click** to trigger fetching. (Reduces API load).
    - **Risk Bands Background**: Colored vertical zones.
- **Narrative Scanner (Side Panel)**:
    -   Detailed breakdown of spiking keywords (Loaded only on Double Click).
#### 2. Historical Context Tab (Regime Analysis)
Focuses on defining the "Attention Regimes" over time.
- **Chart Type**: Regime-Annotated Line Chart.
- **Regime Bands**:
    -   **Grey**: < P70 ("Noise")
    -   **Yellow**: P70 - P85 ("Warming Up")
    -   **Orange**: P85 - P90 ("Pre-Critical")
    -   **Red**: > P90 ("Extreme Crowding")
- **Overlays**: Peak Markers with Asset Price.
## Verification Plan
1. **Logic Check**:
    -   **Setup**: 
        -   **Baseline Period**: set the day range(2020-2024)
            **target day range**: Set to the last 30 days (context Set).
        -   **target date**:  hover on one day point (target Set, last 30 days range).
    -   **Verify**: The Risk Status for that point is loading using the percentile level derived strictly from the user specified Baseline of history date range.
