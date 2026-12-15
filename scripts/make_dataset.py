import csv
import os
import random

random.seed(42)

# Realistic agronomic distributions for 12 major Indian crops
# Columns: N, P, K, temperature, humidity, ph, rainfall, label
# Natural boundary overlap is preserved so train/test evaluation reflects realistic classification.
CROP_SPECS = {
    "Soybean": {
        "N": (20, 52), "P": (42, 72), "K": (30, 58),
        "temperature": (22.0, 31.5), "humidity": (58.0, 80.0),
        "ph": (6.0, 7.4), "rainfall": (62.0, 112.0),
    },
    "Wheat": {
        "N": (82, 122), "P": (40, 65), "K": (35, 60),
        "temperature": (12.0, 22.0), "humidity": (48.0, 70.0),
        "ph": (6.0, 7.6), "rainfall": (38.0, 88.0),
    },
    "Rice": {
        "N": (65, 108), "P": (35, 60), "K": (35, 55),
        "temperature": (20.5, 29.5), "humidity": (76.0, 92.0),
        "ph": (5.4, 7.2), "rainfall": (175.0, 290.0),
    },
    "Maize": {
        "N": (62, 102), "P": (35, 62), "K": (18, 44),
        "temperature": (18.5, 28.5), "humidity": (54.0, 75.0),
        "ph": (5.5, 7.2), "rainfall": (60.0, 115.0),
    },
    "Gram": {
        "N": (20, 52), "P": (55, 82), "K": (70, 95),
        "temperature": (15.0, 24.0), "humidity": (18.0, 38.0),
        "ph": (6.0, 8.0), "rainfall": (52.0, 94.0),
    },
    "Cotton": {
        "N": (102, 142), "P": (38, 64), "K": (16, 36),
        "temperature": (22.5, 32.0), "humidity": (68.0, 86.0),
        "ph": (5.8, 8.0), "rainfall": (60.0, 102.0),
    },
    "Mustard": {
        "N": (50, 88), "P": (28, 54), "K": (24, 46),
        "temperature": (12.5, 22.5), "humidity": (38.0, 62.0),
        "ph": (6.0, 7.8), "rainfall": (28.0, 68.0),
    },
    "Pigeon Pea": {
        "N": (14, 42), "P": (54, 80), "K": (18, 38),
        "temperature": (24.0, 35.0), "humidity": (40.0, 68.0),
        "ph": (5.5, 7.5), "rainfall": (75.0, 148.0),
    },
    "Groundnut": {
        "N": (16, 44), "P": (44, 72), "K": (36, 66),
        "temperature": (22.5, 32.5), "humidity": (48.0, 72.0),
        "ph": (5.8, 7.2), "rainfall": (48.0, 98.0),
    },
    "Millets": {
        "N": (28, 64), "P": (18, 44), "K": (18, 42),
        "temperature": (26.0, 36.5), "humidity": (32.0, 58.0),
        "ph": (5.5, 7.8), "rainfall": (24.0, 64.0),
    },
    "Lentil": {
        "N": (10, 36), "P": (55, 80), "K": (15, 32),
        "temperature": (17.5, 27.0), "humidity": (52.0, 72.0),
        "ph": (6.0, 7.6), "rainfall": (34.0, 62.0),
    },
    "Sugarcane": {
        "N": (110, 150), "P": (50, 82), "K": (55, 85),
        "temperature": (22.0, 34.0), "humidity": (70.0, 88.0),
        "ph": (6.0, 7.8), "rainfall": (125.0, 215.0),
    },
}


def sample_truncated(lo, hi, is_int=False):
    mean = (lo + hi) / 2.0
    std = (hi - lo) / 3.8
    val = random.gauss(mean, std)
    # Occasional slight boundary spillover for natural realism
    val = max(lo - (hi - lo) * 0.06, min(hi + (hi - lo) * 0.06, val))
    if is_int:
        return max(0, int(round(val)))
    return round(max(0.1, val), 2)


os.makedirs("SmartFarm", exist_ok=True)
out_path = os.path.join("SmartFarm", "crop_recommendation.csv")

rows = []
for crop, spec in CROP_SPECS.items():
    for _ in range(100):
        rows.append([
            sample_truncated(*spec["N"], is_int=True),
            sample_truncated(*spec["P"], is_int=True),
            sample_truncated(*spec["K"], is_int=True),
            sample_truncated(*spec["temperature"]),
            sample_truncated(*spec["humidity"]),
            round(min(9.0, max(4.2, sample_truncated(*spec["ph"]))), 2),
            sample_truncated(*spec["rainfall"]),
            crop,
        ])

random.shuffle(rows)

with open(out_path, "w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["N", "P", "K", "temperature", "humidity", "ph", "rainfall", "label"])
    writer.writerows(rows)

print(f"Wrote {len(rows)} rows across {len(CROP_SPECS)} crops to {out_path}")
