import numpy as np

class MulticlassPerceptron:
    """
    One-vs-Rest Perceptron for 3-class classification.
    Classes: 0=Low, 1=Medium, 2=Heavy
    """

    def __init__(self, n_features=4, n_classes=3, lr=0.01, epochs=100):
        self.n_features = n_features
        self.n_classes = n_classes
        self.lr = lr
        self.epochs = epochs
        self.weights = np.zeros((n_classes, n_features))
        self.biases = np.zeros(n_classes)
        self.training_history = []

    def _normalize(self, X):
        return (X - self.mean) / (self.std + 1e-8)

    def fit(self, X, y):
        self.mean = X.mean(axis=0)
        self.std = X.std(axis=0)
        X_norm = self._normalize(X)

        for epoch in range(self.epochs):
            errors = 0
            for xi, yi in zip(X_norm, y):
                scores = self.weights @ xi + self.biases
                pred = np.argmax(scores)
                if pred != yi:
                    errors += 1
                    self.weights[yi] += self.lr * xi
                    self.biases[yi] += self.lr
                    self.weights[pred] -= self.lr * xi
                    self.biases[pred] -= self.lr

            acc = 1 - errors / len(y)
            self.training_history.append({
                'epoch': epoch + 1,
                'accuracy': round(acc * 100, 2),
                'errors': errors
            })

        return self

    def predict(self, X):
        X_norm = self._normalize(X)
        scores = X_norm @ self.weights.T + self.biases
        return np.argmax(scores, axis=1)

    def predict_proba(self, X):
        X_norm = self._normalize(X)
        scores = X_norm @ self.weights.T + self.biases
        # Softmax
        exp_scores = np.exp(scores - scores.max(axis=1, keepdims=True))
        return exp_scores / exp_scores.sum(axis=1, keepdims=True)

    def get_weights(self):
        return {
            'weights': self.weights.tolist(),
            'biases': self.biases.tolist()
        }