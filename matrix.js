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

  function solve(matrix) {
    const size = matrix?.length;
    // ponytail: cap cofactor expansion at 5×5. Use elimination for larger matrices.
    if (!Array.isArray(matrix) || size < 2 || size > 5 ||
        Array.from(matrix).some(row => !Array.isArray(row) || row.length !== size)) {
      throw new RangeError("Gunakan matriks persegi berordo 2 sampai 5.");
    }
    const m = matrix.map((row, i) => Array.from(row, (value, j) => {
      try {
        return parse(value);
      } catch (error) {
        error.row = i;
        error.column = j;
        throw error;
      }
    }));
    const minors = m.map((row, i) => row.map((_, j) => determinant(minor(m, i, j))));
    const cofactors = minors.map((row, i) => row.map((x, j) => signed(x, i, j)));
    const det = dot(m[0], cofactors[0]);
    const adjugate = m.map((_, j) => cofactors.map(row => row[j]));
    const strings = grid => grid.map(row => row.map(String));
    return {
      matrix: strings(m),
      determinant: String(det),
      minors: strings(minors),
      cofactors: strings(cofactors),
      adjugate: strings(adjugate),
      inverse: det.n === 0n ? null : strings(adjugate.map(row => row.map(x => x.divide(det)))),
    };
  }

  return { solve, parse, minor };
})();

if (typeof module !== "undefined") module.exports = Pandemiks;
