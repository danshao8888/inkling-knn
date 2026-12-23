# Inkling · A teachable sketchbook

**[Draw in the browser ↗](https://danshao8888.github.io/inkling-knn/)** · Weighted k-nearest neighbors · Offline · No server

Show the classifier a shape, give it a name, then draw it again. Every prediction includes the sketches that voted for it and their distances.

[![Inkling showing a blue star and three nearest sketches](preview.png)](https://danshao8888.github.io/inkling-knn/)

## Make a star look like a cat

Leave **k = 3**. With the starter star on screen, turn off **Allow tilt** and click **↻ 30°** once. The label changes to Cat. Turn tilt back on to recover Star. No new examples were added. The change comes from how the query is compared to the stored sketches.

Now try a new class. Draw a triangle, type *Triangle* and press **Teach +**. Draw a smaller one elsewhere on the pad. Add a few variations and inspect the neighbors. Remove your own examples from **My sketches**.

## How it works

- [sketches.js](sketches.js) provides six hand-designed templates with four deterministic variants each. Browser storage holds up to 40 additional sketches. The app sends no drawings to a server.
- [model.js](model.js) centers each sketch and uniformly scales the longest bounding-box side to one. It samples 64 points at equal arc-length intervals, skipping pen-up gaps.
- The distance is the mean of two directed nearest-point distances (symmetric Chamfer distance with Euclidean point cost). A partial match pays for missing strokes in the reverse direction.
- With tilt enabled, the query is compared at 0°, ±15° and ±30°. Each reference keeps only its best distance. The nearest k examples receive weights of `1 / (0.01 + distance)²`. The displayed share is the winning class's fraction of those weights.
- With N references, P sampled points and R rotations, distance scoring takes O(RNP²) time and O(P) scratch space per pair. Sorting adds O(N log N). At this scale a full scan keeps updates simple.

The app flags nearest distances above 0.1 as a heuristic. A unanimous vote can still be wrong. The classifier always picks a known label for a nonempty drawing.

## Reproduce a failure

Open `index.html` directly. With Node.js 22+ run

```sh
node --test
node benchmark.js
```

Each trial removes one of the 24 starter samples from the library, rotates it, and predicts from the remaining 23 with k = 3. The table counts correct labels.

| Rotation | Direct comparison | Allow tilt |
| --- | ---: | ---: |
| 0° | 24/24 | 24/24 |
| 15° | 21/24 | 24/24 |
| 30° | 7/24 | 24/24 |
| 60° | 11/24 | 10/24 |
| 90° | 11/24 | 12/24 |

This measures sensitivity to rotation on related synthetic variants. The 15° and 30° trials exactly match angles available to the algorithm. Real handwriting, other angles and new drawing styles require separate evaluation. The 60° result illustrates the tradeoff of adding more candidate orientations.

## 中文玩法

默认星星旋转 30° 后，取消勾选 **Allow tilt**，再重新勾选，观察预测、距离和邻居的变化。也可以自己画一个新图形，在 **Teach +** 旁边填写中文名字并保存，再画一次试试。自定义样本保存在当前浏览器，**My sketches** 可以管理。票数占比不代表预测正确的概率。
