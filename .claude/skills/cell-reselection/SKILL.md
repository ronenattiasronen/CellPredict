---
name: cell-reselection
description: >
  Cellular cell reselection and decision rules for 2G GSM, 3G UMTS, and 4G LTE.
  Use when implementing the Decision Engine, Module 3 comparison logic, or any code
  that determines whether a CSS/geolocation system will "win" against the serving cell.
  Also use when writing tests for decision functions.
---

# Cell Reselection Decision Rules — CellPredict Reference

## 2G (GSM) — C1 Path Loss Criterion

The phone connects to the cell with the strongest RXLEV.
For the CSS system to win, it must be **stronger than the 4th strongest cell**.

### Why 4th?
In practice, for successful Cell Reselection, the system needs to appear in the BA List
and be strong enough to trigger a transition. Being stronger than the 4th cell in the
area ensures this.

### Decision Logic:
```
function decision_2G(gridPoint, cells, systemRSS):
    // Sort all cells by RSS at this point, strongest first
    cellsByRSS = cells.sortByRSS(gridPoint, descending=true)

    fourthCellRSS = cellsByRSS[3].rss  // 0-indexed: [0]=1st, [3]=4th

    if systemRSS > fourthCellRSS:
        delta = systemRSS - fourthCellRSS
        return { result: "SUCCESS", margin_db: delta }
    else:
        deficit = fourthCellRSS - systemRSS
        return { result: "FAILURE", deficit_db: deficit }
```

### Confidence Margin:
- delta > 10 dB -> HIGH confidence
- 5 < delta <= 10 dB -> MEDIUM confidence
- 0 < delta <= 5 dB -> LOW confidence

### Edge Case:
If fewer than 4 cells cover the point, compare against the last available cell.

---

## 3G (UMTS/WCDMA) — R-Criteria Ranking

Uses RSCP (Received Signal Code Power) + Qhyst hysteresis.

### Ranking Formulas (3GPP):
```
R(serving) = Qmeas(serving) + Qhyst(serving)
R(neighbor) = Qmeas(neighbor) - Qoffset(serving, neighbor)
```

For the system to win: `R(system) > R(serving)`
Which means: `systemRSS > servingRSS + servingQhyst`

### Decision Logic:
```
function decision_3G(gridPoint, servingCell, systemRSS, systemQhyst):
    servingRSS = servingCell.rss_at(gridPoint)
    servingQhyst = servingCell.qhyst_db

    // Condition 1: Power — system overcomes serving + hysteresis
    conditionPower = systemRSS > (servingRSS + servingQhyst)

    // Condition 2: Qhyst — system's Qhyst is higher (increases stickiness)
    conditionQhyst = systemQhyst > servingQhyst

    if conditionPower AND conditionQhyst:
        return { result: "SUCCESS" }
    elif conditionPower AND NOT conditionQhyst:
        return { result: "PARTIAL", note: "Power OK, Qhyst not ideal" }
    else:
        return { result: "FAILURE" }
```

---

## 4G (LTE) — RSRP + Qhyst

Per 3GPP TS 36.304. Very similar to 3G.

### Ranking:
```
R(serving) = Qmeas(serving) + Qhyst
R(neighbor) = Qmeas(neighbor) - Qoffset(serving, neighbor)
```
Reselection when R(neighbor) > R(serving) for TreselectionEUTRA duration.

### Decision Logic:
```
function decision_4G(gridPoint, servingCell, systemRSRP, systemQhyst):
    servingRSRP = servingCell.rsrp_at(gridPoint)  // In practice = calculated RSS
    servingQhyst = servingCell.qhyst_db

    conditionPower = systemRSRP > (servingRSRP + servingQhyst)
    conditionQhyst = systemQhyst > servingQhyst

    if conditionPower AND conditionQhyst:
        return { result: "SUCCESS", note: "Reselection guaranteed" }
    elif conditionPower AND NOT conditionQhyst:
        return { result: "PARTIAL" }
    else:
        return { result: "FAILURE" }
```

---

## Typical Qhyst Values
| Value (dB) | Usage |
|-----------|-------|
| 0 | No hysteresis |
| 2 | Dense networks, fast handover |
| 4 | Common default |
| 6 | Sparse networks, high stickiness |
| 8-14 | Mobility/special cases |

---

## Module 3 Heatmap Classification
| Color | Status | Condition |
|-------|--------|-----------|
| Dark Green | SUCCESS, high margin | margin > 10 dB |
| Green | SUCCESS, good margin | 5 < margin <= 10 dB |
| Yellow | SUCCESS, low margin | 0 < margin <= 5 dB |
| Orange | PARTIAL | Power OK, Qhyst not met |
| Red | FAILURE | System loses |

---

## Common Bugs to Watch For
1. **Qhyst is ADDED to serving, not subtracted**: `systemRSS > servingRSS + Qhyst`
2. **2G uses 4th cell, not serving cell**: Don't compare system vs serving in 2G
3. **Partial success is valid**: Don't treat it as failure in the UI
4. **Fewer than 4 cells**: Handle gracefully, don't crash on index out of range
5. **Qhyst comparison**: Compare qhyst VALUES, not the RSS+Qhyst sums
