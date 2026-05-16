import numpy as np
import pandas as pd

def generate_traffic_data(n_samples=1000, seed=42):
    np.random.seed(seed)

    # Features
    vehicle_count = np.random.randint(0, 500, n_samples)
    time_of_day = np.random.randint(0, 24, n_samples)       # 0–23 hours
    weather = np.random.randint(0, 3, n_samples)             # 0=clear, 1=rain, 2=fog
    signal_timing = np.random.randint(20, 120, n_samples)    # seconds

    # Label generation (rule-based ground truth)
    labels = []
    for i in range(n_samples):
        score = 0
        score += vehicle_count[i] / 100
        if 7 <= time_of_day[i] <= 9 or 17 <= time_of_day[i] <= 19:
            score += 2  # Rush hour
        score += weather[i] * 0.8
        score -= signal_timing[i] / 60

        if score < 2:
            labels.append(0)   # Low
        elif score < 4:
            labels.append(1)   # Medium
        else:
            labels.append(2)   # Heavy

    df = pd.DataFrame({
        'vehicle_count': vehicle_count,
        'time_of_day': time_of_day,
        'weather': weather,
        'signal_timing': signal_timing,
        'congestion': labels
    })

    return df