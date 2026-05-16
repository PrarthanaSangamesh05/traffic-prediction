from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
from model import MulticlassPerceptron
from data_generator import generate_traffic_data
from sklearn.model_selection import train_test_split
from sklearn.metrics import confusion_matrix, classification_report

app = Flask(__name__)
CORS(app)

# --- Global model state ---
model = None
X_test = None
y_test = None
feature_names = ['vehicle_count', 'time_of_day', 'weather', 'signal_timing']
class_names = ['Low', 'Medium', 'Heavy']

def train_model(epochs=100, lr=0.01):
    global model, X_test, y_test

    df = generate_traffic_data(n_samples=1200)
    X = df[feature_names].values.astype(float)
    y = df['congestion'].values

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    model = MulticlassPerceptron(
        n_features=4, n_classes=3, lr=lr, epochs=epochs
    )
    model.fit(X_train, y_train)
    return X_train, y_train

# Train on startup
train_model()

# ─────────────────────────────────────────────
@app.route('/api/train', methods=['POST'])
def train():
    body = request.get_json(silent=True) or {}
    epochs = int(body.get('epochs', 100))
    lr = float(body.get('lr', 0.01))

    X_train, y_train = train_model(epochs=epochs, lr=lr)

    y_pred = model.predict(X_test)
    acc = round(float(np.mean(y_pred == y_test)) * 100, 2)

    cm = confusion_matrix(y_test, y_pred, labels=[0, 1, 2])
    report = classification_report(
        y_test, y_pred,
        target_names=class_names,
        output_dict=True
    )

    # Per-class precision/recall/f1
    per_class = []
    for i, name in enumerate(class_names):
        per_class.append({
            'class': name,
            'precision': round(report[name]['precision'] * 100, 1),
            'recall': round(report[name]['recall'] * 100, 1),
            'f1': round(report[name]['f1-score'] * 100, 1),
            'support': int(report[name]['support'])
        })

    return jsonify({
        'accuracy': acc,
        'confusion_matrix': cm.tolist(),
        'class_names': class_names,
        'per_class': per_class,
        'training_history': model.training_history,
        'weights': model.get_weights()
    })

@app.route('/api/predict', methods=['POST'])
def predict():
    if model is None:
        return jsonify({'error': 'Model not trained'}), 400

    body = request.get_json()
    features = np.array([[
        float(body['vehicle_count']),
        float(body['time_of_day']),
        float(body['weather']),
        float(body['signal_timing'])
    ]])

    pred = int(model.predict(features)[0])
    proba = model.predict_proba(features)[0].tolist()

    return jsonify({
        'prediction': pred,
        'label': class_names[pred],
        'probabilities': {
            'Low': round(proba[0] * 100, 1),
            'Medium': round(proba[1] * 100, 1),
            'Heavy': round(proba[2] * 100, 1)
        }
    })

@app.route('/api/dataset-stats', methods=['GET'])
def dataset_stats():
    df = generate_traffic_data(n_samples=1200)
    counts = df['congestion'].value_counts().sort_index()
    hourly = df.groupby('time_of_day')['congestion'].mean().round(2)

    return jsonify({
        'class_distribution': {
            'Low': int(counts.get(0, 0)),
            'Medium': int(counts.get(1, 0)),
            'Heavy': int(counts.get(2, 0))
        },
        'hourly_avg_congestion': hourly.to_dict(),
        'total_samples': len(df)
    })

@app.route('/api/simulate', methods=['GET'])
def simulate():
    """Generate 24-hour simulated predictions."""
    if model is None:
        return jsonify({'error': 'Model not trained'}), 400

    results = []
    for hour in range(24):
        # Realistic traffic pattern by hour
        if 7 <= hour <= 9 or 17 <= hour <= 19:
            vehicles = np.random.randint(300, 480)
            weather = np.random.randint(0, 2)
            signal = np.random.randint(20, 50)
        elif 10 <= hour <= 16:
            vehicles = np.random.randint(150, 300)
            weather = 0
            signal = np.random.randint(50, 90)
        else:
            vehicles = np.random.randint(10, 100)
            weather = 0
            signal = np.random.randint(80, 120)

        features = np.array([[vehicles, hour, weather, signal]])
        pred = int(model.predict(features)[0])
        proba = model.predict_proba(features)[0].tolist()

        results.append({
            'hour': hour,
            'vehicle_count': int(vehicles),
            'weather': int(weather),
            'signal_timing': int(signal),
            'prediction': pred,
            'label': class_names[pred],
            'confidence': round(max(proba) * 100, 1)
        })

    return jsonify({'simulation': results})

if __name__ == '__main__':
    app.run(debug=True, port=5000)