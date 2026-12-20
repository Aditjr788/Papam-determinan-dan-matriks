// Exact arithmetic for small, classroom-sized matrices.
const Pandemiks = (() => {
  class Fraction {
    constructor(n, d = 1n) {
      if (!d) throw new RangeError("Penyebut tidak boleh nol.");
      let a = n < 0n ? -n : n;
      let b = d < 0n ? -d : d;
      while (b) [a, b] = [b, a % b];
      if (d < 0n) a = -a;
      this.n = n / a;
      this.d = d / a;
    }

    add(x) { return new Fraction(this.n * x.d + x.n * this.d, this.d * x.d); }
    multiply(x) { return new Fraction(this.n * x.n, this.d * x.d); }
    divide(x) { return new Fraction(this.n * x.d, this.d * x.n); }
    negate() { return new Fraction(-this.n, this.d); }
    toString() { return this.d === 1n ? String(this.n) : this.n + "/" + this.d; }
  }

  function parse(value) {
    if (typeof value !== "number" && typeof value !== "string") {
      throw new TypeError("Isi setiap sel dengan angka.");
    }
    const s = String(value).trim().replace(",", ".").replace("−", "-");
    if (!/^[+-]?(?:\d+(?:\/\d+|\.\d+)?|\.\d+)$/.test(s)) {
      throw new TypeError("Masukkan bilangan seperti -2, 0,5 atau 1/3.");
    }
    if (s.replace(/\D/g, "").length > 12) throw new RangeError("Maksimal 12 digit per sel.");
    if (s.includes("/")) {
      const [n, d] = s.split("/");
      return new Fraction(BigInt(n), BigInt(d));
    }
    const [whole, digits = ""] = s.split(".");
    return new Fraction(BigInt(whole + digits), 10n ** BigInt(digits.length));
  }

  // Remove one row and column, using zero-based indices.
  function minor(matrix, row, column) {
    return matrix.filter((_, i) => i !== row).map(r => r.filter((_, j) => j !== column));
  }

  const signed = (x, i, j) => (i + j) % 2 ? x.negate() : x;
  const dot = (a, b) => a.reduce((sum, x, i) => sum.add(x.multiply(b[i])), new Fraction(0n));

  function determinant(m) {
    if (m.length === 1) return m[0][0];
    const first = m[0].map((_, j) => signed(determinant(minor(m, 0, j)), 0, j));
    return dot(m[0], first);
  }

  const strings = grid => grid.map(row => row.map(String));

  function parseMatrix(matrix, width) {
    if (!Array.isArray(matrix) || matrix.length < 2 || matrix.length > 5 ||
        Array.from(matrix).some(row => !Array.isArray(row) || row.length !== width)) {
      throw new RangeError("Periksa jumlah baris dan panjang setiap baris.");
    }
    return matrix.map((row, i) => Array.from(row, (value, j) => {
      try {
        return parse(value);
      } catch (error) {
        error.row = i;
        error.column = j;
        throw error;
      }
    }));
  }

  function solve(matrix) {
    // ponytail: cap cofactor expansion at 5×5. Use elimination for larger matrices.
    const m = parseMatrix(matrix, matrix?.length);
    const minors = m.map((row, i) => row.map((_, j) => determinant(minor(m, i, j))));
    const cofactors = minors.map((row, i) => row.map((x, j) => signed(x, i, j)));
    const det = dot(m[0], cofactors[0]);
    const adjugate = m.map((_, j) => cofactors.map(row => row[j]));
    return {
      matrix: strings(m),
      determinant: String(det),
      minors: strings(minors),
      cofactors: strings(cofactors),
      adjugate: strings(adjugate),
      inverse: det.n === 0n ? null : strings(adjugate.map(row => row.map(x => x.divide(det)))),
    };
  }

  // With an augmented matrix, the last column is b in Ax = b.
  function eliminate(matrix, augmented = false) {
    const width = matrix?.[0]?.length;
    const n = width - Number(augmented);
    if (n < 2 || n > 5) throw new RangeError("Gunakan 2 sampai 5 kolom koefisien.");
    const m = parseMatrix(matrix, width);
    const initial = strings(m);
    const pivots = [];
    const steps = [];
    function record(type, row, other, factor) {
      steps.push({ type, row, other, factor: factor?.toString(), matrix: strings(m) });
    }

    for (let col = 0; col < width && pivots.length < m.length; col++) {
      const row = pivots.length;
      const pivot = m.findIndex((r, i) => i >= row && r[col].n !== 0n);
      if (pivot === -1) continue;
      if (pivot !== row) {
        [m[row], m[pivot]] = [m[pivot], m[row]];
        record("swap", row, pivot);
      }
      const divisor = m[row][col];
      if (divisor.n !== divisor.d) {
        m[row] = m[row].map(x => x.divide(divisor));
        record("divide", row, null, divisor);
      }
      for (let i = 0; i < m.length; i++) {
        if (i === row || m[i][col].n === 0n) continue;
        const factor = m[i][col].negate();
        m[i] = m[i].map((x, j) => x.add(m[row][j].multiply(factor)));
        record("add", i, row, factor);
      }
      pivots.push(col);
    }

    const inconsistent = pivots.includes(n);
    const rank = pivots.length - Number(inconsistent);
    const result = { initial, rref: strings(m), rank, steps };
    if (!augmented) return result;
    if (inconsistent) return { ...result, type: "none" };

    // Set all free variables to zero, then vary one at a time.
    const values = Array(n).fill("0");
    pivots.forEach((col, row) => { values[col] = String(m[row][n]); });
    const basis = [];
    for (let j = 0; j < n; j++) {
      if (pivots.includes(j)) continue;
      const vector = Array(n).fill("0");
      vector[j] = "1";
      pivots.forEach((col, row) => { vector[col] = String(m[row][j].negate()); });
      basis.push(vector);
    }
    return { ...result, type: basis.length ? "infinite" : "unique", values, basis };
  }

  return { solve, parse, minor, eliminate };
})();

if (typeof module !== "undefined") module.exports = Pandemiks;
