# ganga-channel-change-geoai
# Ganga Channel Change Detection (Varanasi) using GeoAI

Deep-learning water segmentation on Sentinel-2 imagery to map channel and sandbar shifts of the Ganga at Varanasi, 2019-2025.

**Interactive map:** download `ganga_change_map.html` and open it in a browser. Layers show stable channel, water lost and water gained.

![Channel change](channel_change_clean.png)

## Study area
The Ganga at Varanasi, Uttar Pradesh, India (about 82.95-83.12 E, 25.20-25.34 N), covering the bend through the city and the Ramnagar side.

## Method
1. **Data:** Sentinel-2 SR Harmonized composites from Google Earth Engine, pre- and post-monsoon, 2019-2025 (10 m resolution, UTM 44N). Cloud masking with the scene classification layer.
2. **Weak labels:** MNDWI water index with Otsu thresholding and morphological cleanup. Three pre-monsoon composites (2021, 2022, 2024) were excluded because the automatic threshold failed (water share above 8%).
3. **Model:** U-Net with a ResNet34 encoder (PyTorch, segmentation-models-pytorch), 6 spectral bands (B2, B3, B4, B8, B11, B12), 256x256 tiles, flip and rotation augmentation, BCE + Dice loss.
4. **Validation:**
   - **Temporal split:** trained on 2019-2024 tiles, tested on the held-out year 2025 (same reach): IoU 0.951, F1 0.975.
   - **Spatial split:** the southern block of the reach was held out across all years, with a one-tile buffer: IoU about 0.93, F1 about 0.97 (final epoch; varied 0.81-0.95 between checkpoints because of the small training set).
   - **Independent check:** the permanent channel (water in 6-7 of 7 years, 15.3 km2) was compared with JRC Global Surface Water occurrence (30 m, long-term, all-season, ends 2021). IoU 0.77 against occurrence >= 25% (precision 0.94) and against >= 50% (recall 0.93). Against the low-flow core (>= 75%), IoU fell to 0.59 because post-monsoon channels are wider than the long-term core. The datasets differ in resolution, season and period, so this is a consistency check, not ground-truth accuracy.
   - The first two scores are measured against MNDWI-derived labels, not hand-drawn ground truth..
5. **Change analysis:** post-monsoon water masks for all seven years. Yearly water extent varied between about 15 and 22 km2 with river stage, so single-year differences were treated as noise. Channel change is measured between two multi-year composites (water in at least 2 of 3 years): 2019-21 vs 2023-25. Small patches and disconnected ponds were removed.
6. **Web map:** polygons of each change class exported with Folium (satellite and street basemaps, toggleable layers, hover tooltips).

## Results
- Core channel: **17.29 km2 (2019-21)** vs **17.57 km2 (2023-25)**, a net change of about +1.6%.
- Lateral shifts: **1.52 km2 gained** and **1.24 km2 lost**, about **16%** of the channel, concentrated on sandbars and inner bends.
- Water frequency (2019-2025): permanent channel (water in 6-7 of 7 years) about 15.3 km2; seasonal zone (2-5 years) about 6.2 km2.
- Overall channel area stayed nearly constant, while its margins and bars shifted sideways.

## Limitations
## River morphology (single-thread reach, about 26.5 km)
Centerlines were extracted by skeletonising the filled core-channel masks. The braided stretch at the upstream end was excluded, because the centerline jumps between branches there.

| Metric | 2019-21 | 2023-25 |
|---|---|---|
| Centerline length | 26.7 km | 26.4 km |
| Sinuosity | 1.44 | 1.43 |
| Active channel width (median) | 474 m | 520 m |
| Active channel width (10th-90th pct) | 320-747 m | 340-778 m |

- **Margin shift:** median 0 m, mean 31 m, 90th percentile 90 m. About 32% of the channel edge moved more than 20 m (2 pixels) between the two periods, so shifting is localised on bars and bends.
- Active width includes sandbars inside the channel. Shift is measured one way, from the 2023-25 margin to the nearest 2019-21 margin, at 10 m resolution.

![Centerlines](centerlines.png)
- Labels come from a water index, so IoU measures agreement with that index, not ground-truth accuracy.
- 10 m resolution limits detection of narrow bank changes. Shifts are reported as sandbar and channel-margin changes, not bank erosion.
- One study reach (the spatial split tests transfer within the reach, not to other rivers), post-monsoon composites only, and one test year.

## Tech
Python, PyTorch, segmentation-models-pytorch, rasterio, geopandas, scikit-image, scipy, Folium, Google Earth Engine, Google Colab.

## Files
- `ganga_geoai.ipynb`: full workflow notebook
- `ganga_change_map.html`: interactive web map
- `channel_change_clean.png`, `frequency_and_change.png`: result figures

## Next steps
- Extend to the Sakarni River Basin (Ph.D. study area)
- Add Sentinel-1 SAR for cloud-free monitoring
- Validate against high-resolution imagery and field data
