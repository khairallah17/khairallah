---
title: "Logistic regression,"
titleItalic: "from scratch"
date: 2026-08-06
tag: Machine Learning
tags: [machine-learning, mathematics, python, classification]
description: "From predicting numbers to predicting categories: the sigmoid, the log-loss cost, gradient descent, and how to evaluate a binary classifier, all built by hand from first principles."
---

## 1. Problem

In my [last post](/blog/linear-regression), I built a model that predicts a number diesel cost from mileage. But a huge chunk of real-world problems aren't "predict a number," they're "predict a category." Will this email get replied to? Will this customer churn? Will this student pass the exam?

These are **classification** problems: the answer is one of a fixed set of labels, not a continuous value. The simplest and most common version is **binary classification** the answer is either yes or no, 1 or 0.

To keep things concrete, I'll use a toy example throughout this post: predicting whether a student **passes or fails an exam** based on how many hours they studied. It's small enough to reason about by hand, but it has the same shape as any real binary classification problem.

If you've never seen any of this before, don't worry I'm assuming zero prior knowledge and building everything up from first principles.

---

## 2. Why Not Just Use Linear Regression?

At first glance, this looks like the same problem as before: one input (hours studied), one output. Why not just fit a straight line through the data like we did for diesel cost?

The issue is what a straight line can output. A line $\hat{y} = \theta_0 + \theta_1 x$ can produce **any** number from $-\infty$ to $+\infty$. But our output here isn't "any number" it's a label that is either $0$ (fail) or $1$ (pass).

Worse, what we actually want to predict isn't even the label directly it's the **probability** that a student passes. Probabilities only make sense between $0$ and $1$. A line has no concept of that boundary; it will happily predict a "probability" of $1.8$ or $-0.3$, which is meaningless.

So we need a function that:
1. Takes any real number as input (so we can still reuse $\theta_0 + \theta_1 x$ underneath), and
2. Squashes that number into the range $(0, 1)$, so the output can be interpreted as a probability.

That function is the **sigmoid**.

---

## 3. The Math Behind Logistic Regression

### The Sigmoid Function

$$
\sigma(z) = \frac{1}{1 + e^{-z}}
$$

Let's unpack every part of this:

- $z$ is just a placeholder for "some real number" it's the input we're about to squash
- $e$ is Euler's number ($\approx 2.718$), the base of the natural exponential
- $e^{-z}$ shrinks toward $0$ as $z$ grows large (making the fraction approach $1$), and grows huge as $z$ becomes very negative (making the fraction approach $0$)
- The $1 + $ in the denominator guarantees we never divide by zero and the result never quite reaches $0$ or $1$

The result is an S-shaped curve: for very negative $z$, $\sigma(z) \approx 0$; for very positive $z$, $\sigma(z) \approx 1$; and at $z = 0$, $\sigma(z) = 0.5$ exactly the midpoint.

```python
def sigmoid(z):
    return 1 / (1 + np.exp(-z))
```

![Sigmoid Function](/blog/logistic-regression/sigmoid.png)
_The sigmoid function squashes any real number into the range (0, 1)._

### Putting It Together

We still reuse the linear part from linear regression it's just no longer the final answer, it becomes the **input** to the sigmoid:

$$
z = \theta_0 + \theta_1 x
$$

$$
\hat{y} = \sigma(z) = \frac{1}{1 + e^{-(\theta_0 + \theta_1 x)}}
$$

Where:
- $x$ is the input hours studied
- $\theta_0$ and $\theta_1$ are the same kind of parameters as before (intercept and slope), except now they shape a curve that gets fed through the sigmoid instead of a raw straight line
- $\hat{y}$ is no longer a direct prediction of the label. It's the model's estimated **probability that $y = 1$** (that the student passes), given $x$

### From Probability to a Decision

A probability isn't a label. To actually classify a student as "pass" or "fail," we pick a **threshold**, usually $0.5$:

$$
\text{prediction} =
\begin{cases}
1 & \text{if } \hat{y} \geq 0.5 \\
0 & \text{if } \hat{y} < 0.5
\end{cases}
$$

Because $\sigma(z) = 0.5$ exactly when $z = 0$, this threshold corresponds to a specific point on the x-axis called the **decision boundary** the value of $x$ where the model flips from predicting "fail" to predicting "pass."

---

## 4. Cost and Loss Function

### Why Not Reuse Mean Squared Error?

In linear regression, we measured error with MSE. Could we do the same here just plug $\sigma(z)$ into the MSE formula instead of a raw linear prediction?

Technically yes, but it causes a real problem: when you combine the sigmoid with MSE, the resulting cost surface is **non-convex** it has multiple dips and bumps. Gradient descent can get stuck in one of these local dips, thinking it found the best parameters when a better solution exists elsewhere. We need a cost function that is provably bowl-shaped (convex) for this specific model, so gradient descent reliably finds the true minimum.

### Log Loss (Binary Cross-Entropy)

The fix is a cost function built around logarithms, called **log loss**, defined per training example as:

$$
\text{Cost}(\hat{y}, y) =
\begin{cases}
-\log(\hat{y}) & \text{if } y = 1 \\
-\log(1 - \hat{y}) & \text{if } y = 0
\end{cases}
$$

Let's build intuition for why this makes sense, one case at a time:

- **When the true label is $y = 1$:** we use $-\log(\hat{y})$. If the model predicted $\hat{y}$ close to $1$ (confident and correct), $\log(\hat{y})$ is close to $0$, so the cost is close to $0$. But if the model predicted $\hat{y}$ close to $0$ (confident and *wrong*), $\log(\hat{y})$ shoots toward $-\infty$, so the cost explodes. The model gets punished hard for confidently wrong predictions.
- **When the true label is $y = 0$:** it's the mirror image, using $-\log(1 - \hat{y})$. A prediction close to $0$ costs almost nothing; a confident prediction close to $1$ costs enormously.

Both cases can be collapsed into a **single formula** that works regardless of what $y$ is (this trick works because exactly one of the two terms below is ever "active" $y$ or $(1-y)$ zeroes out the other):

$$
\text{Cost}(\hat{y}, y) = -\big[y \log(\hat{y}) + (1 - y)\log(1 - \hat{y})\big]
$$

Averaging this over all $m$ training examples gives us the full cost function we minimize during training:

$$
J(\theta_0, \theta_1) = -\frac{1}{m}\sum_{i=1}^{m}\Big[y_i \log(\hat{y}_i) + (1 - y_i)\log(1 - \hat{y}_i)\Big]
$$

```python
def cost_function(theta0, theta1, x, y):
    m = len(y)
    z = theta0 + theta1 * x
    h = sigmoid(z)
    eps = 1e-9  # avoids log(0)
    return -np.mean(y * np.log(h + eps) + (1 - y) * np.log(1 - h + eps))
```

The tiny `eps` is a practical safeguard: if $\hat{y}$ ever hits exactly $0$ or $1$, $\log(0)$ is undefined. Adding a microscopic epsilon keeps the computation stable without meaningfully affecting the result.

---

## 5. Gradient Descent

The training loop is conceptually identical to linear regression: start with $\theta_0 = \theta_1 = 0$, and repeatedly nudge them in the direction that reduces the cost.

### The Partial Derivatives

Here's a satisfying surprise: even though the cost function looks completely different from MSE (it involves logarithms and a sigmoid), the derivative of the log loss with respect to $\theta_0$ and $\theta_1$ works out to something that looks **identical in form** to linear regression:

$$
\frac{\partial J}{\partial \theta_0} = \frac{1}{m}\sum_{i=1}^{m}(\hat{y}_i - y_i)
$$

$$
\frac{\partial J}{\partial \theta_1} = \frac{1}{m}\sum_{i=1}^{m}(\hat{y}_i - y_i) \cdot x_i
$$

The only difference from linear regression's gradient is what $\hat{y}_i$ *means* here it's $\sigma(\theta_0 + \theta_1 x_i)$, a probability, not a raw linear prediction. All the log and exponential terms cancel out beautifully during differentiation, leaving this clean "predicted minus actual" error term. This is exactly why log loss was chosen as the cost function in the first place it pairs perfectly with the sigmoid.

### The Update Rule

$$
\theta_0 := \theta_0 - \alpha \cdot \frac{\partial J}{\partial \theta_0}
$$

$$
\theta_1 := \theta_1 - \alpha \cdot \frac{\partial J}{\partial \theta_1}
$$

Where $\alpha$ is the learning rate, controlling how big each step is exactly the same role it played in linear regression: too large and training diverges, too small and it crawls.

```python
def gradient_descent(x, y, iterations, lr=0.1):
    theta0, theta1 = 0.0, 0.0
    m = len(y)
    cost_history = []

    for _ in range(iterations):
        z = theta0 + theta1 * x
        h = sigmoid(z)
        error = h - y

        cost_history.append(cost_function(theta0, theta1, x, y))

        grad_theta0 = (1 / m) * np.sum(error)
        grad_theta1 = (1 / m) * np.sum(error * x)

        theta0 -= lr * grad_theta0
        theta1 -= lr * grad_theta1

    return theta0, theta1, cost_history
```

As before, normalizing the input (z-score normalization, same as the linear regression post) keeps gradient descent stable, so I applied that to `hours studied` before training.

![Cost Convergence](/blog/logistic-regression/convergence.png)
_Log loss dropping over training iterations the signature of gradient descent converging on a minimum._

---

## 6. Evaluation Metrics

Once training is done, a natural first instinct is to check **accuracy**: the fraction of predictions that were correct.

$$
\text{Accuracy} = \frac{\text{correct predictions}}{\text{total predictions}}
$$

Accuracy is easy to understand, but it can be dangerously misleading. Imagine 95 out of 100 students pass. A model that blindly predicts "pass" for everyone gets 95% accuracy without learning anything at all. To see the full picture, we break results down into a **confusion matrix**:

| | Predicted Fail | Predicted Pass |
|---|---|---|
| **Actual Fail** | True Negative (TN) | False Positive (FP) |
| **Actual Pass** | False Negative (FN) | True Positive (TP) |

From these four counts, we derive more informative metrics:

**Precision** of everyone the model predicted as "pass," how many actually passed?

$$
\text{Precision} = \frac{TP}{TP + FP}
$$

**Recall** of everyone who actually passed, how many did the model catch?

$$
\text{Recall} = \frac{TP}{TP + FN}
$$

**F1 Score** the harmonic mean of precision and recall, useful when you need one number that balances both (a model that's great at one and terrible at the other gets punished):

$$
F1 = 2 \cdot \frac{\text{Precision} \cdot \text{Recall}}{\text{Precision} + \text{Recall}}
$$

```python
def evaluate(y_pred, y_true):
    TP = np.sum((y_pred == 1) & (y_true == 1))
    TN = np.sum((y_pred == 0) & (y_true == 0))
    FP = np.sum((y_pred == 1) & (y_true == 0))
    FN = np.sum((y_pred == 0) & (y_true == 1))

    accuracy = (TP + TN) / len(y_true)
    precision = TP / (TP + FP)
    recall = TP / (TP + FN)
    f1 = 2 * precision * recall / (precision + recall)
    return accuracy, precision, recall, f1
```

![Confusion Matrix](/blog/logistic-regression/confusion_matrix.png)
_Confusion matrix on the synthetic exam dataset. Correct predictions sit on the diagonal._

On my synthetic dataset, this worked out to roughly 92% accuracy, precision, recall, and F1 all landing close together, which makes sense since the two classes were fairly balanced in this toy example.

---

## 7. Python Implementation

Putting the whole pipeline together train → predict → evaluate:

```python
import numpy as np

def sigmoid(z):
    return 1 / (1 + np.exp(-z))

def normalize(x):
    return (x - x.mean()) / x.std()

def cost_function(theta0, theta1, x, y):
    m = len(y)
    h = sigmoid(theta0 + theta1 * x)
    eps = 1e-9
    return -np.mean(y * np.log(h + eps) + (1 - y) * np.log(1 - h + eps))

def gradient_descent(x, y, iterations=2000, lr=0.5):
    theta0, theta1 = 0.0, 0.0
    m = len(y)
    cost_history = []

    for _ in range(iterations):
        h = sigmoid(theta0 + theta1 * x)
        error = h - y

        cost_history.append(cost_function(theta0, theta1, x, y))

        theta0 -= lr * (1 / m) * np.sum(error)
        theta1 -= lr * (1 / m) * np.sum(error * x)

    return theta0, theta1, cost_history

def predict(theta0, theta1, x, threshold=0.5):
    probabilities = sigmoid(theta0 + theta1 * x)
    return (probabilities >= threshold).astype(int)

# Train
x_norm = normalize(hours)
theta0, theta1, cost_history = gradient_descent(x_norm, passed)

# Predict
y_pred = predict(theta0, theta1, x_norm)
```

---

## 8. Visualizing the Fitted Model

Plotting the learned sigmoid curve over the actual data makes the decision boundary concrete:

![Decision Boundary](/blog/logistic-regression/decision_boundary.png)
_The fitted logistic curve (blue) over actual pass/fail outcomes. Green dots are students who passed, red who failed. The dotted vertical line marks the decision boundary the hours-studied threshold where the model flips its prediction._

Points that fall on the "wrong" side of the curve relative to their color are exactly the false positives and false negatives counted in the confusion matrix above.

---

## 9. Takeaways

- **The sigmoid is the whole trick.** Everything about logistic regression is linear regression's output, squashed into a valid probability.
- **Log loss isn't arbitrary.** It's specifically chosen because it stays convex with a sigmoid, and its derivative collapses into the same clean "error times input" form as MSE's did.
- **Accuracy alone can lie.** Precision, recall, and F1 exist because a model can look good on paper by exploiting class imbalance.
- **A probability is not a decision.** The threshold you choose (not just the model) determines your final classification, and it can be tuned depending on whether false positives or false negatives are more costly in your problem.
