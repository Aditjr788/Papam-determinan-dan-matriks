# Pandemiks

**Papan Determinan dan Matriks** is an Indonesian-language calculator for learning how determinants, cofactors and inverses fit together. It runs offline in a modern browser. Your matrix stays on your device.

![Pandemiks showing a three-by-three matrix, its determinant of one and its inverse](preview.png)

## Try it

Download this branch with **Code → Download ZIP**, extract the files and open [index.html](index.html) in a browser that supports BigInt and the native dialog element. No installation, account or server is required.

1. Choose a square matrix from 2 × 2 through 5 × 5 under **Ordo**. Changing the size loads a new example.
2. Enter integers, decimals (`0.25` or `0,25`) or fractions (`-3/4`). Each entry accepts up to 12 digits in total. Leave the minus sign in front and use a positive denominator.
3. Press **Enter** or **Hitung matriks**. Open **Langkah penyelesaian** and select an entry under **Tentukan kofaktor** to see the corresponding minor.
4. Switch between **Pecahan** for exact values and **Desimal** for an approximation to six significant digits. **Salin hasil** copies the exact determinant and tab-separated inverse.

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

## Checks and contributions

Run `node matrix.test.js` with Node.js 18 or newer. The checks cover the original examples, invalid input, singular matrices, exact fractions and the identity A × A⁻¹ = I for all supported sizes.

For a bug report, include the input matrix, expected result and actual result. Include the browser and screen width for layout issues. Reports in Indonesian and English are welcome. For a calculation change, include a reproducible example in the checks. For interface changes, try both a phone-sized screen and a desktop.

## License status

No license has been selected. Please contact the maintainer before reusing or redistributing the code.
