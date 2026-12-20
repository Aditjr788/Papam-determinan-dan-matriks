# Pandemiks

**Papan Determinan dan Matriks** is an Indonesian-language tool for exploring determinants, inverses, Gauss–Jordan elimination and systems of linear equations. It runs offline in a modern browser. Your matrix stays on your device.

![Pandemiks showing a three-by-three matrix, its determinant of one and its inverse](preview.png)

## Try it

Download this branch with **Code → Download ZIP**, extract the files and open [index.html](index.html) in a browser that supports BigInt and the native dialog element. No installation, account or server is required.

1. Choose a square matrix from 2 × 2 through 5 × 5 under **Ordo**. Changing the size loads a new example.
2. Enter integers, decimals (`0.25` or `0,25`) or fractions (`-3/4`). Each entry accepts up to 12 digits in total. Leave the minus sign in front and use a positive denominator.
3. Press **Enter** or **Hitung matriks**. Open **Langkah penyelesaian** and select an entry under **Tentukan kofaktor** to see the corresponding minor.
4. Switch between **Pecahan** for exact values and **Desimal** for an approximation to six significant digits. **Salin hasil** copies the exact determinant and tab-separated inverse.

## Other modes

- **Gauss–Jordan** accepts rectangular matrices with 2–5 rows and 2–5 columns. Inspect the rank and reduced row echelon form (RREF). Use **Sebelumnya** and **Berikutnya** to compare the matrix before and after each row operation. The highlighted rows change.
- **SPL** solves systems with 2–5 equations and 2–5 variables. Enter one equation per row, with the right-hand side in the **b** column. For example, enter `2`, `-1`, `3` for 2x₁ − x₂ = 3. Try **Contoh SPL** for a unique solution, a family of solutions or a contradiction. Each parameter in a family can take any real value independently.
- **Latihan** has ten questions with worked answers. Enter a number or choose an option, then use **Periksa jawaban**. Equivalent fractions are accepted. Each valid answer counts once. Repeat missed questions or restart the full set.

You can switch modes without losing your inputs or quiz progress. Reloading the page clears the session.

## Latihan singkat

Pilih ordo **2 × 2** dan perhatikan contoh awal.

| Baris | Kolom 1 | Kolom 2 |
| --- | ---: | ---: |
| 1 | 4 | 3 |
| 2 | 2 | 1 |

Determinan awalnya (4 × 1) − (3 × 2) = −2. Ubah angka **3** menjadi **2**. Sebelum menekan **Hitung matriks**, coba prediksi apakah inversnya masih ada.

<details>
<summary>Lihat pembahasan</summary>

Baris pertama sekarang dua kali baris kedua. Determinannya (4 × 1) − (2 × 2) = 0. Karena pembagian dengan nol tidak terdefinisi, rumus invers melalui adjoin tidak dapat digunakan. Matriks ini singular dan tidak memiliki invers.

Tekan **Atur ulang**. Buka **Tentukan kofaktor** dan pilih elemen baris 1, kolom 2. Setelah baris dan kolom itu dihapus, tersisa angka 2. Tanda kofaktornya negatif, sehingga C₁₂ = −2. Temukan posisi nilai tersebut setelah matriks kofaktor ditransposisi.

</details>

## Calculation code

[matrix.js](matrix.js) contains the calculation logic without any browser dependencies. In the browser console, call `Pandemiks.solve([[4, 3], [2, 1]])`. To inspect the same calculation in Node.js, run the following from the project folder.

```js
const { solve } = require("./matrix.js");
const result = solve([[4, 3], [2, 1]]);
console.log(result.determinant); // "-2"
console.log(result.inverse);     // [["-1/2", "3/2"], ["1", "-2"]]
```

- `solve` returns `matrix`, `minors`, `cofactors`, `adjugate`, `determinant` and `inverse`. Values are reduced rational strings. A singular matrix has `inverse: null`.
- Use plain decimal strings for small numbers such as `"0.0000000001"`. Exponential notation, empty cells and zero denominators are rejected. Cell errors include zero-based `row` and `column` indices.
- The solver uses exact BigInt fractions and expands along the first row. Cofactor expansion grows rapidly with matrix size, so the calculator stops at 5 × 5.

Use `eliminate(A)` to get `initial`, `rref`, `rank` and an ordered list of `steps`. Each step stores the matrix after a row swap, division or addition of a multiple of another row. Pass `true` for an augmented matrix.

```js
const { eliminate } = require("./matrix.js");
const system = eliminate([[1, 2, 3], [2, 4, 6]], true);
console.log(system.type);   // "infinite"
console.log(system.values); // ["3", "0"]
console.log(system.basis);  // [["-2", "1"]]
```

Here the solutions are (3, 0) + t(−2, 1). A `unique` solution has an empty basis. A system of type `none` has no solution vectors. For augmented input, `rank` always describes the coefficient matrix A.

## Checks and contributions

Run `node matrix.test.js` with Node.js 18 or newer. The checks cover the original examples, input validation, singular matrices, exact fractions, A × A⁻¹ = I, row operations, rectangular matrices and all three solution types.

For a bug report, include the input matrix, expected result and actual result. Include the browser and screen width for layout issues. Reports in Indonesian and English are welcome. For a calculation change, include a reproducible example in the checks. For interface changes, try both a phone-sized screen and a desktop.

## License status

No license has been selected. Please contact the maintainer before reusing or redistributing the code.
