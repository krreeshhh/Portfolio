export type BlogBlock =
  | { type: 'p'; text: string }
  | { type: 'h2'; text: string; id: string }
  | { type: 'h3'; text: string; id: string }
  | { type: 'quote'; text: string }
  | { type: 'code'; code: string; lang?: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] };

export type BlogTag = {
  name: string;
  tone: 'teal' | 'cyan' | 'violet' | 'amber' | 'rose' | 'sky';
};

export type BlogPost = {
  slug: string;
  title: string;
  date: string; // DD.MM.YYYY
  displayDate: string;
  tags: BlogTag[];
  blocks: BlogBlock[];
};

export const blogPosts: BlogPost[] = [
  {
    slug: 'teaching-myself-neural-networks-numpy-only',
    title: 'Teaching Myself Neural Networks (NumPy Only, No Safety Nets)',
    date: '16.12.2026',
    displayDate: 'December 16, 2026',
    tags: [
      { name: 'ml', tone: 'teal' },
      { name: 'numpy', tone: 'sky' },
      { name: 'python', tone: 'amber' },
    ],
    blocks: [
      {
        type: 'quote',
        text: 'My learning notes, rewritten the way I wish someone had explained it to me.',
      },
      {
        type: 'h2',
        id: 'part-1-the-big-picture',
        text: 'Part 1. The Big Picture',
      },
      {
        type: 'h3',
        id: 'what-am-i-even-doing',
        text: '1.1 What am I even doing?',
      },
      {
        type: 'p',
        text: "I want to build a neural network that reads handwritten digits (MNIST), and I'm doing it with just Python, NumPy, and Pandas. No TensorFlow, no PyTorch.",
      },
      {
        type: 'p',
        text: 'Why the self-imposed pain? Because frameworks hide the magic, and I want to see the magic. If I can build it by hand, I actually understand it.',
      },
      {
        type: 'p',
        text: 'My toolbox: matrix operations, ReLU, Softmax, cross-entropy, backpropagation, gradient descent.',
      },
      {
        type: 'h3',
        id: 'vocabulary-cheat-sheet',
        text: '1.2 Vocabulary cheat sheet (the words that confused me first)',
      },
      {
        type: 'table',
        headers: ['Word', 'What it means to me'],
        rows: [
          ['Neuron', 'A tiny calculator that spits out one number'],
          ['Layer', 'A squad of neurons'],
          ['Weight', 'A dial that says "how much should I care about this input?"'],
          ['Bias', 'A nudge added at the end'],
          ['Parameter', 'Any weight or bias, the stuff the network learns'],
          ['Activation function', "A bouncer that reshapes a neuron's output"],
          ['Forward propagation', 'Pushing the input through the network to get an answer'],
          ['Loss', 'The network\'s "oops" score, so lower is better'],
          ['Gradient', 'A signpost saying "turn this dial this way to reduce the oops"'],
          ['Backpropagation', 'Walking backward to work out all those signposts'],
          ['Learning rate (α)', 'How big a step I take on each update'],
          ['Gradient descent', 'Walking downhill on the error landscape, one step at a time'],
        ],
      },
      {
        type: 'h3',
        id: 'the-shape-of-my-network',
        text: '1.3 The shape of my network',
      },
      {
        type: 'p',
        text: 'Each image is 28 × 28 pixels, so 28 × 28 = 784 input values.',
      },
      {
        type: 'code',
        lang: 'text',
        code: `784 pixels\n    |\n    v\n10 hidden neurons --> ReLU\n    |\n    v\n10 output neurons --> Softmax\n    |\n    v\nDigit 0 ... Digit 9`,
      },
      {
        type: 'p',
        text: 'Two trainable layers:',
      },
      {
        type: 'ul',
        items: [
          'Layer 1: 784 inputs → 10 neurons',
          'Layer 2: 10 neurons → 10 outputs (one per digit)',
        ],
      },
      {
        type: 'p',
        text: 'Why 10 outputs? Because there are 10 digits. Each output neuron is basically saying "I think it\'s me!"',
      },
      {
        type: 'h2',
        id: 'part-2-getting-the-data-ready',
        text: 'Part 2. Getting the Data Ready',
      },
      {
        type: 'h3',
        id: 'how-the-data-looks',
        text: '2.1 How the data looks',
      },
      {
        type: 'p',
        text: 'Each row in the MNIST CSV is one image:',
      },
      {
        type: 'code',
        lang: 'text',
        code: 'label, pixel1, pixel2, ..., pixel784',
      },
      {
        type: 'p',
        text: 'First value = the answer (0–9). Next 784 = pixel brightness (0–255). Trick I learned: divide pixels by 255 so everything sits between 0 and 1. Big numbers make training wobbly, and small ones keep it calm.',
      },
      {
        type: 'h3',
        id: 'loading-it',
        text: '2.2 Loading it',
      },
      {
        type: 'code',
        lang: 'python',
        code: `import numpy as np\nimport pandas as pd\n\ndata = pd.read_csv('/kaggle/input/digit-recognizer/train.csv')\ndata = np.array(data)\n\nm, n = data.shape      # m = number of images, n = 785 columns (1 label + 784 pixels)\n\nnp.random.shuffle(data)  # shuffle so order doesn't bias anything`,
      },
      {
        type: 'h3',
        id: 'splitting-it',
        text: '2.3 Splitting it',
      },
      {
        type: 'p',
        text: 'I keep the first 1,000 images as a dev set, a mini exam the network never studies from. The rest is for training.',
      },
      {
        type: 'code',
        lang: 'python',
        code: `data_dev = data[0:1000].T\nY_dev = data_dev[0]\nX_dev = data_dev[1:n] / 255.0\n\ndata_train = data[1000:m].T\nY_train = data_train[0]\nX_train = data_train[1:n] / 255.0`,
      },
      {
        type: 'p',
        text: 'Why the .T? It flips the data so that each column is one image:',
      },
      {
        type: 'table',
        headers: ['Step', 'Shape'],
        rows: [
          ['Before transpose', 'images × 785'],
          ['After transpose', '785 × images'],
          ['Remove label row', '784 × images'],
        ],
      },
      {
        type: 'p',
        text: 'So X ∈ ℝ^(784 × m). This "one image per column" idea matters a lot later.',
      },
      {
        type: 'h2',
        id: 'part-3-building-the-network',
        text: 'Part 3. Building the Network',
      },
      {
        type: 'h3',
        id: 'initializing-parameters',
        text: '3.1 Initializing parameters',
      },
      {
        type: 'p',
        text: 'Shapes first, because shape bugs ate hours of my life: W[1] is 10 × 784, b[1] is 10 × 1, W[2] is 10 × 10, b[2] is 10 × 1. I start with random values between −0.5 and 0.5 (rand gives 0 to 1, and subtracting 0.5 centers it around zero):',
      },
      {
        type: 'code',
        lang: 'python',
        code: `def init_params():\n    W1 = np.random.rand(10, 784) - 0.5\n    b1 = np.random.rand(10, 1) - 0.5\n    W2 = np.random.rand(10, 10) - 0.5\n    b2 = np.random.rand(10, 1) - 0.5\n    return W1, b1, W2, b2`,
      },
      {
        type: 'h3',
        id: 'forward-propagation',
        text: '3.2 Forward propagation: the data goes on a trip',
      },
      {
        type: 'code',
        lang: 'text',
        code: 'Input → Linear → ReLU → Linear → Softmax → Probabilities',
      },
      {
        type: 'p',
        text: 'Stop 1: first linear layer — Z[1] = W[1]·X + b[1]. Dimension check: (10 × 784)(784 × m) + (10 × 1) → 10 × m ✅',
      },
      {
        type: 'code',
        lang: 'python',
        code: 'Z1 = W1.dot(X) + b1',
      },
      {
        type: 'p',
        text: "Stop 2: ReLU. It turns every negative number into 0. That's all it does, and somehow it's what lets networks learn non-linear things. ReLU(z) = max(0, z).",
      },
      {
        type: 'code',
        lang: 'python',
        code: `def ReLU(Z):\n    return np.maximum(Z, 0)\n\nA1 = ReLU(Z1)\n# Input: [-3, 2, -1, 5]  →  ReLU: [0, 2, 0, 5]`,
      },
      {
        type: 'p',
        text: 'Stop 3: second linear layer — Z[2] = W[2]·A[1] + b[2].',
      },
      {
        type: 'code',
        lang: 'python',
        code: 'Z2 = W2.dot(A1) + b2',
      },
      {
        type: 'p',
        text: 'Stop 4: Softmax. It turns raw scores into probabilities that add up to 1: A_i[2] = exp(Z_i[2]) / Σ exp(Z_j[2]). Subtracting the max keeps exp() from exploding without changing the answer.',
      },
      {
        type: 'code',
        lang: 'python',
        code: `def softmax(Z):\n    exp_Z = np.exp(Z - np.max(Z, axis=0, keepdims=True))\n    return exp_Z / np.sum(exp_Z, axis=0, keepdims=True)`,
      },
      {
        type: 'p',
        text: 'The whole trip in one function:',
      },
      {
        type: 'code',
        lang: 'python',
        code: `def forward_prop(W1, b1, W2, b2, X):\n    Z1 = W1.dot(X) + b1\n    A1 = ReLU(Z1)\n    Z2 = W2.dot(A1) + b2\n    A2 = softmax(Z2)\n    return Z1, A1, Z2, A2`,
      },
      {
        type: 'h3',
        id: 'one-hot-encoding',
        text: '3.3 One-hot encoding: labels in costume',
      },
      {
        type: 'p',
        text: 'The label 3 is just a number, but the network outputs 10 probabilities. So I convert each label into a 10-slot vector with a single 1:',
      },
      {
        type: 'code',
        lang: 'python',
        code: `def one_hot(Y):\n    one_hot_Y = np.zeros((Y.size, Y.max() + 1))\n    one_hot_Y[np.arange(Y.size), Y.astype(int)] = 1\n    return one_hot_Y.T     # shape: 10 × m`,
      },
      {
        type: 'h3',
        id: 'cross-entropy-loss',
        text: '3.4 Cross-entropy loss: how wrong am I?',
      },
      {
        type: 'p',
        text: 'For one image: L = −Σ y_i log(a_i). For all m images: J = −(1/m) Σ_k Σ_i y_ik log(a_ik). Only the correct digit’s probability matters here: confident and right → tiny loss 🎉; low probability on the right digit → big loss 😬.',
      },
      {
        type: 'h2',
        id: 'part-4-backpropagation',
        text: 'Part 4. Backpropagation: Where My Brain Melted (Then Un-melted)',
      },
      {
        type: 'p',
        text: 'Backprop answers one question: "How much did each parameter contribute to the mistake?" It uses the chain rule, walking backward from the output.',
      },
      {
        type: 'h3',
        id: 'output-layer',
        text: '4.1 Output layer',
      },
      {
        type: 'p',
        text: 'The beautiful shortcut: when Softmax and cross-entropy team up, the gradient simplifies to dZ[2] = A[2] − Y. (Honestly, this was the moment I thought, "wait, that\'s it?")',
      },
      {
        type: 'code',
        lang: 'python',
        code: `dZ2 = A2 - one_hot_Y\ndW2 = (1 / X.shape[1]) * dZ2.dot(A1.T)\ndb2 = (1 / X.shape[1]) * np.sum(dZ2, axis=1, keepdims=True)`,
      },
      {
        type: 'p',
        text: 'Shape check: (10 × m)(m × 10) = 10 × 10, the same shape as W[2] ✅ (gradients always match their parameter’s shape, which is a handy sanity check).',
      },
      {
        type: 'h3',
        id: 'hidden-layer',
        text: '4.2 Hidden layer',
      },
      {
        type: 'p',
        text: "Passing the blame backward: the error flows back through W[2], then gets filtered by the ReLU derivative (1 if active, 0 if dead). Active neurons pass the gradient along, and inactive ones block it.",
      },
      {
        type: 'code',
        lang: 'python',
        code: `def ReLU_deriv(Z):\n    return Z > 0\n\ndZ1 = W2.T.dot(dZ2) * ReLU_deriv(Z1)\ndW1 = (1 / X.shape[1]) * dZ1.dot(X.T)\ndb1 = (1 / X.shape[1]) * np.sum(dZ1, axis=1, keepdims=True)`,
      },
      {
        type: 'h3',
        id: 'all-of-backprop-in-one-function',
        text: '4.3 All of backprop in one function',
      },
      {
        type: 'code',
        lang: 'python',
        code: `def back_prop(Z1, A1, Z2, A2, W2, X, Y):\n    one_hot_Y = one_hot(Y)\n\n    dZ2 = A2 - one_hot_Y\n    dW2 = (1 / X.shape[1]) * dZ2.dot(A1.T)\n    db2 = (1 / X.shape[1]) * np.sum(dZ2, axis=1, keepdims=True)\n\n    dZ1 = W2.T.dot(dZ2) * ReLU_deriv(Z1)\n    dW1 = (1 / X.shape[1]) * dZ1.dot(X.T)\n    db1 = (1 / X.shape[1]) * np.sum(dZ1, axis=1, keepdims=True)\n\n    return dW1, db1, dW2, db2`,
      },
      {
        type: 'h2',
        id: 'part-5-training-time',
        text: 'Part 5. Training Time',
      },
      {
        type: 'h3',
        id: 'updating-parameters',
        text: '5.1 Updating parameters: one small step downhill',
      },
      {
        type: 'p',
        text: 'θ_new = θ_old − α · ∂J/∂θ',
      },
      {
        type: 'code',
        lang: 'python',
        code: `def update_params(W1, b1, W2, b2, dW1, db1, dW2, db2, alpha):\n    W1 = W1 - alpha * dW1\n    b1 = b1 - alpha * db1\n    W2 = W2 - alpha * dW2\n    b2 = b2 - alpha * db2\n    return W1, b1, W2, b2`,
      },
      {
        type: 'h3',
        id: 'the-training-loop',
        text: '5.2 The training loop',
      },
      {
        type: 'ol',
        items: [
          'Forward propagate',
          'Compute gradients',
          'Update parameters',
          'Repeat',
        ],
      },
      {
        type: 'code',
        lang: 'python',
        code: `def gradient_descent(X, Y, alpha, iterations):\n    W1, b1, W2, b2 = init_params()\n\n    for i in range(iterations):\n        Z1, A1, Z2, A2 = forward_prop(W1, b1, W2, b2, X)\n        dW1, db1, dW2, db2 = back_prop(Z1, A1, Z2, A2, W2, X, Y)\n        W1, b1, W2, b2 = update_params(\n            W1, b1, W2, b2, dW1, db1, dW2, db2, alpha\n        )\n\n        if i % 10 == 0:\n            predictions = np.argmax(A2, axis=0)\n            accuracy = np.mean(predictions == Y)\n            print(f"Iteration {i}: Accuracy = {accuracy:.4f}")\n\n    return W1, b1, W2, b2\n\nW1, b1, W2, b2 = gradient_descent(X_train, Y_train, alpha=0.1, iterations=500)`,
      },
      {
        type: 'p',
        text: 'Settings: learning rate 0.1, 500 iterations.',
      },
      {
        type: 'h3',
        id: 'one-iteration-visualized',
        text: '5.3 One iteration, visualized',
      },
      {
        type: 'code',
        lang: 'text',
        code: `X → (W1X + b1) → Z1 → ReLU → A1 → (W2A1 + b2) → Z2 → Softmax → A2\n                                                              |\n                          compare with Y → dZ2 → dW2, db2 → dZ1 → dW1, db1\n                                                              |\n                                                  update W1, b1, W2, b2\n                                                              |\n                                                       ...and go again!`,
      },
      {
        type: 'h3',
        id: 'making-a-prediction',
        text: '5.4 Making a prediction',
      },
      {
        type: 'code',
        lang: 'python',
        code: 'predictions = np.argmax(A2, axis=0)',
      },
      {
        type: 'p',
        text: 'argmax picks the position of the biggest probability. If the 0.80 sits at index 7, the network says "it\'s a 7."',
      },
      {
        type: 'h3',
        id: 'watching-the-loss',
        text: '5.5 Watching the loss (bonus!)',
      },
      {
        type: 'p',
        text: 'My training loop prints accuracy, but not the loss itself. Here is a helper to watch it drop:',
      },
      {
        type: 'code',
        lang: 'python',
        code: `def cross_entropy_loss(A2, Y):\n    one_hot_Y = one_hot(Y)\n    epsilon = 1e-12\n    A2 = np.clip(A2, epsilon, 1 - epsilon)   # avoid log(0)\n    return -np.mean(np.sum(one_hot_Y * np.log(A2), axis=0))`,
      },
      {
        type: 'h3',
        id: 'the-real-test-dev-set',
        text: '5.6 The real test: the dev set',
      },
      {
        type: 'code',
        lang: 'python',
        code: `_, _, _, A2_dev = forward_prop(W1, b1, W2, b2, X_dev)\npredictions_dev = np.argmax(A2_dev, axis=0)\ndev_accuracy = np.mean(predictions_dev == Y_dev)\nprint(f"Development Accuracy: {dev_accuracy:.4f}")`,
      },
      {
        type: 'p',
        text: "This tells me how the network does on images it has never seen, the closest thing to the truth. It doesn't memorize rules like \"this shape means 7\"—it just tunes a pile of numbers until the right answers come out. Weirdly beautiful.",
      },
      {
        type: 'h2',
        id: 'part-6-the-full-code',
        text: 'Part 6. The Full Code (Copy, Paste, Run)',
      },
      {
        type: 'code',
        lang: 'python',
        code: `import numpy as np\nimport pandas as pd\n\n# ----- Data -----\ndata = pd.read_csv('/kaggle/input/digit-recognizer/train.csv')\ndata = np.array(data)\nm, n = data.shape\nnp.random.shuffle(data)\n\ndata_dev = data[0:1000].T\nY_dev = data_dev[0]\nX_dev = data_dev[1:n] / 255.0\n\ndata_train = data[1000:m].T\nY_train = data_train[0]\nX_train = data_train[1:n] / 255.0\n\n# ----- Parameters -----\ndef init_params():\n    W1 = np.random.rand(10, 784) - 0.5\n    b1 = np.random.rand(10, 1) - 0.5\n    W2 = np.random.rand(10, 10) - 0.5\n    b2 = np.random.rand(10, 1) - 0.5\n    return W1, b1, W2, b2\n\n# ----- Activations -----\ndef ReLU(Z):\n    return np.maximum(Z, 0)\n\ndef ReLU_deriv(Z):\n    return Z > 0\n\ndef softmax(Z):\n    exp_Z = np.exp(Z - np.max(Z, axis=0, keepdims=True))\n    return exp_Z / np.sum(exp_Z, axis=0, keepdims=True)\n\n# ----- One-hot -----\ndef one_hot(Y):\n    one_hot_Y = np.zeros((Y.size, Y.max() + 1))\n    one_hot_Y[np.arange(Y.size), Y.astype(int)] = 1\n    return one_hot_Y.T\n\n# ----- Forward -----\ndef forward_prop(W1, b1, W2, b2, X):\n    Z1 = W1.dot(X) + b1\n    A1 = ReLU(Z1)\n    Z2 = W2.dot(A1) + b2\n    A2 = softmax(Z2)\n    return Z1, A1, Z2, A2\n\n# ----- Backward -----\ndef back_prop(Z1, A1, Z2, A2, W2, X, Y):\n    one_hot_Y = one_hot(Y)\n    dZ2 = A2 - one_hot_Y\n    dW2 = (1 / X.shape[1]) * dZ2.dot(A1.T)\n    db2 = (1 / X.shape[1]) * np.sum(dZ2, axis=1, keepdims=True)\n    dZ1 = W2.T.dot(dZ2) * ReLU_deriv(Z1)\n    dW1 = (1 / X.shape[1]) * dZ1.dot(X.T)\n    db1 = (1 / X.shape[1]) * np.sum(dZ1, axis=1, keepdims=True)\n    return dW1, db1, dW2, db2\n\n# ----- Update -----\ndef update_params(W1, b1, W2, b2, dW1, db1, dW2, db2, alpha):\n    W1 = W1 - alpha * dW1\n    b1 = b1 - alpha * db1\n    W2 = W2 - alpha * dW2\n    b2 = b2 - alpha * db2\n    return W1, b1, W2, b2\n\n# ----- Train -----\ndef gradient_descent(X, Y, alpha, iterations):\n    W1, b1, W2, b2 = init_params()\n    for i in range(iterations):\n        Z1, A1, Z2, A2 = forward_prop(W1, b1, W2, b2, X)\n        dW1, db1, dW2, db2 = back_prop(Z1, A1, Z2, A2, W2, X, Y)\n        W1, b1, W2, b2 = update_params(\n            W1, b1, W2, b2, dW1, db1, dW2, db2, alpha\n        )\n        if i % 10 == 0:\n            predictions = np.argmax(A2, axis=0)\n            accuracy = np.mean(predictions == Y)\n            print(f"Iteration {i}: Accuracy = {accuracy:.4f}")\n    return W1, b1, W2, b2\n\nW1, b1, W2, b2 = gradient_descent(X_train, Y_train, alpha=0.1, iterations=500)`,
      },
      {
        type: 'h2',
        id: 'part-7-mistakes-i-made',
        text: "Part 7. Mistakes I Made (So You Don't Have To)",
      },
      {
        type: 'ol',
        items: [
          'Wrong input shape. W1 must be (10, 784). Mismatched shapes were my most common error.',
          'Forgot to scale pixels. Always divide by 255, or training goes haywire.',
          'Wrong Softmax axis. Each image is a column, so Softmax needs axis=0.',
          'Wrong label shape. Y should be (m,), one label per image.',
          'Wrong one-hot shape. It must be 10 × m, matching A2.',
        ],
      },
      {
        type: 'h2',
        id: 'part-8-cheat-sheet',
        text: 'Part 8. Cheat Sheet',
      },
      {
        type: 'h3',
        id: 'shapes-cheat-sheet',
        text: 'Shapes (my debugging lifeline)',
      },
      {
        type: 'table',
        headers: ['Thing', 'Shape'],
        rows: [
          ['X', '784 × m'],
          ['W[1] / b[1]', '10 × 784 / 10 × 1'],
          ['Z[1], A[1]', '10 × m'],
          ['W[2] / b[2]', '10 × 10 / 10 × 1'],
          ['Z[2], A[2]', '10 × m'],
        ],
      },
      {
        type: 'p',
        text: 'Rule of thumb: the inner dimensions must match in a matrix multiply. (10 × 784)(784 × m) ✅',
      },
      {
        type: 'h3',
        id: 'equations-cheat-sheet',
        text: 'Equations & Workflow',
      },
      {
        type: 'code',
        lang: 'text',
        code: `Forward:\n  Z[1] = W[1]·X + b[1],   A[1] = ReLU(Z[1])\n  Z[2] = W[2]·A[1] + b[2], A[2] = Softmax(Z[2])\n\nBackward:\n  dZ[2] = A[2] - Y\n  dW[2] = (1/m) dZ[2] (A[1])^T,   db[2] = (1/m) Σ dZ[2]\n  dZ[1] = (W[2])^T dZ[2] ⊙ ReLU'(Z[1])\n  dW[1] = (1/m) dZ[1] X^T,        db[1] = (1/m) Σ dZ[1]\n\nUpdate:\n  W = W - α · dW,   b = b - α · db\n\nWorkflow:\n  Load → Normalize → Split → Init → [Forward → Gradients → Update] × N → Predict`,
      },
      {
        type: 'h2',
        id: 'part-9-what-i-took-away',
        text: 'Part 9. What I Took Away',
      },
      {
        type: 'p',
        text: "A neural network is built from surprisingly humble pieces: matrix multiplication, addition, ReLU, Softmax, cross-entropy, the chain rule, and gradient descent. It isn't about how many lines of code you write. It's about the flow:",
      },
      {
        type: 'ol',
        items: [
          'The forward pass makes a guess.',
          'The loss says how wrong it was.',
          'Backprop assigns the blame.',
          'Gradient descent fixes the dials.',
          'Repeat until the guesses get good.',
        ],
      },
      {
        type: 'p',
        text: "That's it. That's the secret. 🎉",
      },
    ],
  },
];
