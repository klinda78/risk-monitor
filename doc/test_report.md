# RiskOS Application Testing Report
**Date**: 2026-02-07  
**Tester**: AI Agent  
**Environment**: Windows, Chrome Browser, localhost:3000

---

## Executive Summary

Comprehensive browser testing revealed that **core UI and basic interactions work**, but **critical data persistence and multi-asset issues** prevent full functionality. GOLD asset loads initially but data is lost after interactions. OIL and STOCKS assets fail to load data entirely.

---

## Test Results by Feature

### ✅ **Working Features**

#### 1. UI Layout & Navigation
- Header with "RISKOS_V1" branding renders correctly
- Asset selector dropdown functional (UI responds)
- Tab switcher (Risk Monitor ↔ Context) works smoothly
- Narrative Scanner panel displays correctly
- Professional "institutional trading style" aesthetic achieved

#### 2. Main Chart Hover Interaction
- **Status**: ✅ **WORKING**
- Tooltips correctly display:
  - Date
  - Asset Price
  - Attention Percentile
- Heads-up display shows risk status

#### 3. Double-Click Interaction
- **Status**: ✅ **WORKING**
- Double-click resets view
- Dismisses active tooltip

#### 4. Tab Navigation
- **Status**: ✅ **WORKING**
- Smooth transitions between Risk Monitor and Context tabs

---

### ❌ **Critical Issues Found**

#### 🔴 Issue #1: Data Persistence Failure
**Severity**: Critical  
**Impact**: Application becomes unusable after interactions

**Symptoms**:
- GOLD asset loads successfully on first page load
- After baseline selection or asset switching, charts become empty
- Data does not recover even after page refresh
- Charts display only axes with no data points

**Console Error**:
```
Warning: The width(-1) and height(-1) of chart should be greater than 0
```

**Root Cause**: ResponsiveContainer not receiving valid dimensions from parent

---

#### 🔴 Issue #2: Baseline Selection Breaks Data Streams
**Severity**: Critical  
**Impact**: Historical Context feature unusable

**Steps to Reproduce**:
1. Navigate to Context tab
2. Click two points on top chart to select baseline range
3. System shows "Selected: 2020-05-30 - 2020-05-30"
4. "INITIALIZING DATA STREAMS..." message appears
5. Both Context charts and Risk Monitor chart become empty

**Impact**:
- Cannot use historical baseline selection feature
- Breaks all charts in the application
- Requires page refresh (which also fails to recover data)

---

#### 🔴 Issue #3: Multi-Asset Support Broken
**Severity**: Critical  
**Impact**: Only GOLD asset works (partially)

**Findings**:
- Switching to **OIL** or **STOCKS** updates:
  - ✅ Sidebar keywords correctly (e.g., "crude oil price", "S&P 500")
  - ✅ Asset label in header
  - ❌ Charts remain completely empty
- No data loads for non-GOLD assets

**Tested Assets**:
- GOLD: ⚠️ Partial (works initially, breaks after interactions)
- OIL: ❌ No data
- STOCKS: ❌ No data

---

#### 🟡 Issue #4: Chart Layout Dimension Problem
**Severity**: Major  
**Impact**: Causes empty chart rendering

**Console Warnings** (repeated):
```
The width(-1) and height(-1) of chart should be greater than 0
```

**Analysis**:
- `ResponsiveContainer` component not calculating dimensions
- Parent container likely has no explicit height
- Affects both `TrendsChart.tsx` and `HistoricalContext.tsx`

---

#### 🟡 Issue #5: React Hydration Mismatch
**Severity**: Minor  
**Location**: `layout.tsx`

**Console Warning**:
```
React hydration mismatch detected
```

**Impact**: Minimal, but indicates SSR/CSR inconsistency

---

## Features Not Tested (Blocked by Critical Issues)

1. ❓ **Risk State Calculations** - Cannot verify due to data loss
2. ❓ **Negative Narrative Hook Triggering** - No data to trigger hooks
3. ❓ **Regime Bands Display** - Charts empty after interactions
4. ❓ **Percentile Calculations** - Cannot verify accuracy
5. ❓ **Historical Context Regime Analysis** - Baseline selection breaks app

---

## API Testing

### POST /api/analyze
- **Status**: ✅ Returns 200 OK
- **Response Time**: ~5-10 seconds
- **Data**: Returns valid JSON with analysis points

### GET /api/analyze
- **Status**: ❌ Returns 405 Method Not Allowed (expected, route is POST-only)

---

## Browser Console Errors Summary

1. **Recharts Dimension Warnings** (Critical, repeated):
   ```
   The width(-1) and height(-1) of chart should be greater than 0
   ```

2. **React Hydration Mismatch** (Minor):
   ```
   Hydration mismatch in layout.tsx
   ```

3. **JSON Parse Error** (when API fails):
   ```
   SyntaxError: Unexpected end of JSON input
   ```

---

## Recommendations

### Priority 1: Fix Chart Container Dimensions
**Files**: `TrendsChart.tsx`, `HistoricalContext.tsx`

Add explicit height to chart containers:
```tsx
<div className="flex-1 w-full min-h-[500px] p-4 relative">
```

Ensure parent containers have defined heights.

---

### Priority 2: Debug Baseline Selection Logic
**File**: `RiskDashboard.tsx`, `/api/analyze`

**Investigation needed**:
- Why does baseline selection cause data loss?
- Is the API call failing?
- Is the state management broken?
- Check `handleRangeSelect` function

---

### Priority 3: Fix Multi-Asset Data Loading
**Files**: `RiskDashboard.tsx`, `/api/analyze`, `lib/finance.ts`

**Investigation needed**:
- Why do OIL and STOCKS fail to load?
- Are the asset symbols correct for Yahoo Finance?
  - GOLD → GC=F or GLD?
  - OIL → CL=F or USO?
  - STOCKS → ^GSPC (S&P 500)?
- Check `fetchFinanceData` function

---

### Priority 4: Improve Error Handling
Add user-visible error messages when:
- API calls fail
- Data cannot be loaded
- Asset switching fails

---

## Test Coverage Summary

| Feature Category | Tested | Working | Issues |
|:---|:---:|:---:|:---:|
| **UI Layout** | ✅ | ✅ | 0 |
| **Navigation** | ✅ | ✅ | 0 |
| **Chart Hover** | ✅ | ✅ | 0 |
| **Chart Double-Click** | ✅ | ✅ | 0 |
| **Data Loading (GOLD)** | ✅ | ⚠️ | 1 |
| **Data Persistence** | ✅ | ❌ | 1 |
| **Baseline Selection** | ✅ | ❌ | 1 |
| **Multi-Asset Support** | ✅ | ❌ | 1 |
| **Risk Calculations** | ❌ | ❓ | - |
| **Narrative Hooks** | ❌ | ❓ | - |

**Total Issues**: 4 Critical, 1 Major, 1 Minor

---

## Conclusion

The application has a **solid UI foundation** and **basic interactions work well**. However, **3 critical bugs** prevent it from being functional:

1. **Data persistence failure** after interactions
2. **Baseline selection breaks** all charts
3. **Multi-asset support** completely non-functional

**Recommendation**: Fix chart container dimensions first, then debug baseline selection and asset loading logic.

---

## Test Recording

Browser test recording: `riskos_feature_check_1770453652126.webp`

Key screenshots captured:
- `hover_state` - Working hover tooltip
- `context_tab_active` - Context tab before baseline selection
- `baseline_selection_result` - Charts empty after baseline selection
- `asset_switched_oil` - OIL asset with no data
- `asset_switched_stocks` - STOCKS asset with no data
- `after_refresh` - Data still missing after page refresh
