const assert = require("node:assert/strict");
const { solve, parse } = require("./matrix.js");

// Original examples, including determinant sign and transpose of the cofactors.
const two = solve([[4, 3], [2, 1]]);
assert.equal(two.determinant, "-2");
assert.deepEqual(two.inverse, [["-1/2", "3/2"], ["1", "-2"]]);
const three = solve([[1, 2, 3], [0, 1, 4], [5, 6, 0]]);
assert.equal(three.determinant, "1");
assert.deepEqual(three.inverse, [["-24", "18", "5"], ["20", "-15", "-4"], ["-5", "4", "1"]]);
assert.equal(solve([[1, 2], [2, 4]]).inverse, null);
assert.equal(solve([["0,1", ".2"], ["0.3", "3/5"]]).determinant, "0");
assert.equal(solve([["0.0000000001", 0], [0, 1]]).inverse[0][0], "10000000000");
assert.equal(solve([["-2/4", "0,25"], [0, "2/3"]]).determinant, "-1/3");
assert.equal(solve([["−2", "0.4"], [0, "1/3"]]).determinant, "-2/3");
assert.throws(() => solve([[1, 2], ["1/0", 3]]), { name: "RangeError", row: 1, column: 0 });

for (const value of ["", " ", "1/0", "1//2", "1a", Infinity, null, true, "1234567890123"]) {
  assert.throws(() => solve([[1, 2], [3, value]]));
}
for (const shape of [null, [], [[1]], [[1, 2], [3]], Array(2), Array(6).fill(Array(6).fill(0))]) {
  assert.throws(() => solve(shape), RangeError);
}

// Tridiagonal example has det = n + 1. Check A × inverse(A) = I exactly.
for (let n = 2; n <= 5; n++) {
  const a = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0));
  const { determinant, inverse } = solve(a);
  assert.equal(determinant, String(n + 1));
  for (const [i, row] of a.entries()) {
    for (let j = 0; j < n; j++) {
      const sum = row.reduce((s, x, k) => s.add(parse(x).multiply(parse(inverse[k][j]))), parse(0));
      assert.equal(String(sum), String(Number(i === j)));
    }
  }
  a[0] = a[1].slice();
  assert.equal(solve(a).inverse, null);
}
console.log("Pandemiks checks passed (2×2 to 5×5).");
