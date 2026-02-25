---
name: rf-propagation
description: >
  RF propagation models for cellular path loss prediction. Use when implementing
  Okumura-Hata, COST-231, FSPL calculations, morphology corrections, fade margin,
  RSS computation, or any signal strength / path loss related code. Also use when
  writing tests for propagation functions or debugging unexpected dB values.
---

# RF Propagation Models — CellPredict Reference

## Okumura-Hata Model (150-1500 MHz)

Used for 2G (900 MHz) and lower-band calculations.

```
PL(dB) = 69.55 + 26.16*log10(f) - 13.82*log10(hb) - a(hm)
         + [44.9 - 6.55*log10(hb)]*log10(d)
```

### Parameters
- `f` = frequency in MHz
- `hb` = base station antenna height in meters
- `hm` = mobile/system antenna height in meters (default 1.5 m)
- `d` = distance in km (MUST be in km, not meters)
- `a(hm)` = mobile antenna height correction (see below)

### Valid Ranges (CRITICAL — enforce these)
| Parameter | Valid Range | If exceeded |
|-----------|-----------|-------------|
| hb | 30-200 m | yellow <30m, red <10m -> fallback to FSPL |
| hm | 1-10 m | Usually always valid |
| d | 1-20 km | yellow <1km or >20km, red <200m -> fallback to FSPL |
| f | 150-1500 MHz | Use COST-231 for >1500 MHz |

---

## COST-231 Hata Model (1500-2000 MHz)

Used for 3G (2100 MHz), 4G (1800 MHz) and higher bands.

```
PL(dB) = 46.3 + 33.9*log10(f) - 13.82*log10(hb) - a(hm)
         + [44.9 - 6.55*log10(hb)]*log10(d) + C_m
```

Where `C_m`:
- 3.0 dB for dense_urban and urban
- 0 dB for suburban and rural

---

## Free Space Path Loss (Fallback)

Used when Hata/COST-231 parameters are out of range.

```
FSPL(dB) = 20*log10(d_m) + 20*log10(f_mhz) - 27.55
```
Where d_m is distance in METERS and f_mhz is frequency in MHz.

When using as fallback for low antenna heights (<10m) in urban environments, add:
- +12 dB urban margin
- +8 dB suburban margin
- +3 dB rural margin

---

## Mobile Antenna Height Correction a(hm)

### Dense Urban (for frequencies > 200 MHz):
```
a(hm) = 3.2 * [log10(11.75 * hm)]^2 - 4.97
```

### Urban / Suburban / Rural:
```
a(hm) = [1.1 * log10(f) - 0.7] * hm - [1.56 * log10(f) - 0.8]
```

---

## Morphology Correction

After computing PL_urban, apply correction based on environment_type:

### Suburban:
```
PL_suburban = PL_urban - 2 * [log10(f/28)]^2 - 5.4
```

### Rural / Open:
```
PL_rural = PL_urban - 4.78 * [log10(f)]^2 + 18.33 * log10(f) - 40.94
```

### Dense Urban and Urban:
No additional correction (PL stays as computed).

---

## Fade Margin (Reliability)

Applied equally to ALL RSS predictions:
```
RSS_effective = RSS_predicted - Fade_Margin
```

| Reliability % | Fade Margin (dB) | sigma multiplier |
|--------------|-----------------|-------------|
| 50% | 0 | 0 |
| 75% | 5 | 0.67*sigma |
| 90% (DEFAULT) | 8 | 1.28*sigma |
| 95% | 12 | 1.64*sigma |
| 99% | 16 | 2.33*sigma |

Based on sigma ~ 8 dB (typical urban log-normal shadowing).

---

## RSS Calculation

```
RSS(dBm) = Tx_Power(dBm)
          + Antenna_Gain(dBi)
          - Path_Loss(dB)
          - Additional_Losses(dB)
          + Sector_Gain_Factor(dB)
          - Fade_Margin(dB)
```

## Sector Gain Factor

```
if |angle_offset| <= beamwidth/2:
    SGF = 0 dB
else:
    SGF = -12 * (angle_offset / (beamwidth/2))^2
    SGF = max(SGF, -30)   // cap at -30 dB
```

Where `angle_offset = |bearing_to_point - sector_azimuth|` (normalized to 0-180).

---

## Common Bugs to Watch For
1. **Distance units**: Hata uses km, FSPL uses meters. ALWAYS convert correctly.
2. **log10 not ln**: All formulas use log base 10, not natural log.
3. **a(hm) formula selection**: Dense urban uses a DIFFERENT formula than urban/suburban/rural.
4. **C_m in COST-231**: 3.0 for urban/dense_urban, 0 for suburban/rural. NOT the other way around.
5. **Angle wrapping**: When computing bearing offset for sector gain, handle the 0/360 boundary.
6. **Fade Margin applied equally**: Subtract from ALL signals (cells AND system), not just one side.
