"use strict";

const $ = selector => document.querySelector(selector);
const entries = $("#entries");
const formats = [...$("#format").children];
let size = 3;
let columns = 3;
let topic = "matrix";
let result;
let currentStep = 0;
const drafts = {};
const subscript = i => "₁₂₃₄₅"[i];
const samples = {
  unique: [[2, 1, -1, 8], [-3, -1, 2, -11], [-2, 1, 2, -3]],
  infinite: [[1, 1, 1, 6], [2, 2, 2, 12], [0, 1, 1, 4]],
  none: [[1, 1, 1, 6], [2, 2, 2, 13], [0, 1, 1, 4]],
};
const cells = () => [...entries.querySelectorAll("input")];
const width = () => columns + Number(topic === "spl");

function loadMatrix(mode = "example", draft) {
  const augmented = topic === "spl";
  const examples = {
    matrix: [[1, 2, 3], [0, 1, 4], [5, 6, 0]],
    gauss: [[1, 2, 1], [2, 4, 0], [0, 0, 1]],
    spl: samples.unique,
  };
  const example = samples[mode] || examples[topic];
  entries.replaceChildren();
  entries.style.setProperty("--n", width());
  entries.classList.toggle("augmented", augmented);
  $("#identity").hidden = augmented || size !== columns;
  $("#rows").value = size;
  $("#cols").value = columns;
  if (augmented) {
    for (let j = 0; j <= columns; j++) {
      const label = document.createElement("span");
      label.textContent = j === columns ? "b" : "x" + subscript(j);
      entries.append(label);
    }
  }
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < width(); j++) {
      const input = document.createElement("input");
      const label = j === columns ? "ruas kanan" : "koefisien x" + (j + 1);
      input.setAttribute("aria-label", augmented ? `Persamaan ${i + 1}, ${label}` : `Baris ${i + 1}, kolom ${j + 1}`);
      if (j === columns) input.className = "rhs";
      input.autocomplete = "off";
      input.spellcheck = false;
      if (draft) input.value = draft.values[i * width() + j];
      else if (mode === "random") input.value = Math.floor(Math.random() * 11) - 5;
      else if (mode === "identity") input.value = Number(i === j);
      else if (mode !== "clear") {
        if (size === 3 && columns === 3) input.value = example[i][j];
        else if (topic === "matrix" && size === 2) input.value = [[4, 3], [2, 1]][i][j];
        else if (j === columns) input.value = i + 1;
        else input.value = i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0;
      }
      entries.append(input);
    }
  }
  if (mode === "clear" || draft?.pending) {
    invalidate();
    if (!draft) cells()[0].focus();
  } else {
    calculate(draft?.step);
  }
}

function invalidate() {
  result = null;
  $("#linear-answer").hidden = $("#answer").hidden = $("#lesson").hidden = $("#copy").disabled = true;
  $("#pending").hidden = false;
  $("#status").textContent = $("#error").textContent = "";
  $("#copy span").textContent = "Salin hasil";
  entries.querySelector("[aria-invalid]")?.removeAttribute("aria-invalid");
}

function calculate(step = 0) {
  invalidate();
  const inputs = cells();
  const values = inputs.map(input => input.value);
  const raw = Array.from({ length: size }, (_, i) => values.slice(i * width(), (i + 1) * width()));
  const linear = topic !== "matrix";
  try {
    result = linear ? Pandemiks.eliminate(raw, topic === "spl") : { ...Pandemiks.solve(raw), raw };
  } catch (error) {
    const input = inputs[error.row * width() + error.column];
    if (!input) throw error;
    input.setAttribute("aria-invalid", "true");
    $("#error").textContent = input.getAttribute("aria-label") + ". " + error.message;
    input.focus();
    return;
  }
  $("#pending").hidden = true;
  $("#lesson").hidden = $("#copy").disabled = false;
  $("#steps").hidden = $("#answer").hidden = linear;
  $("#trace").hidden = $("#linear-answer").hidden = !linear;
  if (linear) {
    renderElimination(step);
    return;
  }
  $("#det").textContent = result.determinant;
  $("#badge").textContent = result.inverse ? "Punya invers" : "Singular";
  $("#badge").classList.toggle("singular", !result.inverse);
  $("#status").textContent = "Determinan " + result.determinant + ". " + $("#badge").textContent;
  renderInverse();
  renderSteps();
}

// Only canonical numbers from the solver are interpolated into mathematical markup.
function grid(rows, { interactive, augmented, highlight = [] } = {}) {
  const cells = rows.map((row, i) => `<tr class="${highlight.includes(i) ? "changed" : ""}">` + row.map((x, j) => {
    if (!interactive) return `<td>${x}</td>`;
    const name = `Kofaktor baris ${i + 1}, kolom ${j + 1}, nilai ${x}`;
    return `<td><button type="button" aria-label="${name}" data-i="${i}" data-j="${j}">${x}</button></td>`;
  }).join("") + "</tr>").join("");
  return `<div class="brackets"><table class="${augmented ? "augmented" : ""}"><tbody>${cells}</tbody></table></div>`;
}

function decimal(x) {
  const [n, d = 1] = x.split("/").map(Number);
  const value = n / d;
  return value.toLocaleString("id-ID", {
    maximumSignificantDigits: 6, useGrouping: false,
    notation: value && (Math.abs(value) < 1e-5 || Math.abs(value) >= 1e7) ? "scientific" : "standard",
  });
}

function checkWidth() {
  const box = $("#inverse");
  const overflow = box.scrollWidth > box.clientWidth;
  $("#scroll-hint").hidden = !overflow;
  box.tabIndex = overflow ? 0 : -1;
}
new ResizeObserver(checkWidth).observe($("#inverse"));

function renderInverse() {
  const { inverse } = result;
  $("#format").hidden = !inverse;
  if (!inverse) {
    $("#inverse").innerHTML = "<p>Determinan sama dengan nol. Matriks A tidak memiliki invers.</p>";
    checkWidth();
    return;
  }
  const rounded = formats[1].getAttribute("aria-pressed") === "true";
  const values = rounded ? inverse.map(row => row.map(decimal)) : inverse;
  $("#inverse").innerHTML = `<div class="equation"><span>A⁻¹ ${rounded ? "≈" : "="}</span>${grid(values)}</div>`;
  $("#inverse").scrollLeft = 0;
  checkWidth();
}

const wrapNegative = x => x.startsWith("-") ? "(" + x + ")" : x;
const sub = (i, j) => `<sub>${i + 1}${j + 1}</sub>`;

function expansion(solution) {
  const { matrix, minors, determinant } = solution;
  const parts = matrix[0].map((x, j) => {
    const sign = j === 0 ? "" : j % 2 ? " − " : " + ";
    return sign + "(" + wrapNegative(x) + " × " + wrapNegative(minors[0][j]) + ")";
  });
  return parts.join("") + " = " + determinant;
}

function showMinor(button) {
  const i = Number(button.dataset.i);
  const j = Number(button.dataset.j);
  const minor = Pandemiks.minor(result.matrix, i, j);
  const sign = (i + j) % 2 ? "−" : "+";
  const value = result.minors[i][j];
  // A short decimal can expand into a fraction longer than the input limit.
  const calculation = size === 2 ? value : expansion(Pandemiks.solve(Pandemiks.minor(result.raw, i, j)));
  $("#steps [aria-pressed=true]")?.setAttribute("aria-pressed", "false");
  button.setAttribute("aria-pressed", "true");
  $("#minor").innerHTML = `
    <p>Hapus baris ${i + 1} dan kolom ${j + 1} dari A. Hitung determinan matriks yang tersisa.</p>
    <div class="scroll"><div class="equation">${grid(minor)}
      <span>M${sub(i, j)} = ${calculation}</span>
    </div></div>
    <p class="formula">C${sub(i, j)} = (${sign}1) × ${wrapNegative(value)} = ${result.cofactors[i][j]}</p>`;
}

function renderSteps() {
  const { determinant, cofactors, adjugate, inverse } = result;
  const step = (n, title, body) => `
    <details ${n === 1 ? "open" : ""}>
      <summary><span>${n}</span>${title}</summary>
      <div class="explanation">${body}</div>
    </details>`;
  const rule = size === 2
    ? "Kalikan kedua elemen diagonal utama, lalu kurangi dengan hasil kali kedua elemen diagonal lainnya."
    : "Kalikan tiap elemen baris pertama dengan minornya. Gunakan tanda + dan − bergantian dari kiri.";
  const first = step(1, "Hitung determinan", `
    <p>${rule}</p>
    <p class="formula">det(A) = ${expansion(result)}</p>
    ${inverse ? "" : "<p>Karena det(A) = 0, pembagian dengan determinan tidak dapat dilakukan. Tidak ada invers.</p>"}`);
  const second = step(2, "Tentukan kofaktor", `
    <p>Gunakan C<sub>ij</sub> = (−1)<sup>i+j</sup> × M<sub>ij</sub>. Pilih salah satu nilai untuk melihat perhitungan minornya.</p>
    <div class="scroll"><div class="equation">C = ${grid(cofactors, { interactive: true })}</div></div>
    <div id="minor" aria-live="polite"></div>`);
  const third = step(3, "Susun adjoin", `
    <p>Ubah setiap baris matriks kofaktor menjadi kolom.</p>
    <div class="scroll"><div class="equation">adj(A) = Cᵀ = ${grid(adjugate)}</div></div>`);
  const fourth = inverse ? step(4, "Hitung invers", `
    <p>Bagi setiap elemen adjoin dengan determinan A, yaitu ${determinant}.</p>
    <div class="scroll"><div class="equation">A⁻¹ = adj(A) / det(A) = ${grid(inverse)}</div></div>`) : "";
  $("#steps").innerHTML = first + second + third + fourth;
  showMinor($("#steps button"));
}

function solutionLines() {
  if (!result.values) return [];
  return result.values.map((constant, i) => {
    let expression = constant === "0" ? "" : constant;
    result.basis.forEach((vector, j) => {
      if (vector[i] === "0") return;
      const value = vector[i].replace("-", "");
      const negative = vector[i].startsWith("-");
      expression += expression ? (negative ? " − " : " + ") : (negative ? "−" : "");
      expression += (value === "1" ? "" : value + " · ") + "t" + subscript(j);
    });
    return "x" + subscript(i) + " = " + (expression || "0");
  });
}

function renderElimination(step) {
  const { type, rank, basis, rref } = result;
  const titles = { unique: "Solusi tunggal", infinite: "Tak hingga solusi", none: "Tidak ada solusi" };
  $("#kind").textContent = titles[type] || "Rank A = " + rank;
  $("#solution").replaceChildren(...solutionLines().map(line => {
    const span = document.createElement("span");
    span.textContent = line;
    return span;
  }));
  let reason = "Rank adalah jumlah baris tak nol pada bentuk tereduksi.";
  if (type === "unique") reason = "Setiap variabel memiliki pivot. Nilainya ada di kolom terakhir.";
  if (type === "infinite") reason = `Ada ${basis.length} variabel bebas. Setiap parameter t boleh bernilai real apa pun.`;
  if (type === "none") reason = `Baris ${rank + 1} menyatakan 0 = 1. Persamaan ini mustahil dipenuhi.`;
  $("#reason").textContent = reason;
  $("#status").textContent = $("#kind").textContent + ". " + reason;
  $("#rref").innerHTML = `<div class="equation">${grid(rref, { augmented: topic === "spl" })}</div>`;
  showStep(step);
}

function showStep(index) {
  currentStep = index;
  const { steps, initial } = result;
  $("#previous").disabled = index === 0;
  $("#next").disabled = index >= steps.length - 1;
  $("#count").textContent = steps.length ? `Operasi ${index + 1} dari ${steps.length}` : "Sudah tereduksi";
  if (!steps.length) {
    $("#operation").textContent = "Matriks awal sudah berbentuk RREF. Tidak diperlukan operasi baris.";
    return;
  }
  const { type, row, other, factor, matrix } = steps[index];
  const a = "B" + subscript(row);
  const b = "B" + subscript(other);
  let formula, explanation;
  if (type === "swap") {
    formula = a + " ↔ " + b;
    explanation = "Tukar kedua baris agar posisi pivot berisi bilangan tak nol.";
  } else if (type === "divide") {
    formula = a + " ← " + a + " ÷ (" + factor + ")";
    explanation = "Bagi semua elemen baris dengan pivot agar nilainya menjadi 1.";
  } else {
    const magnitude = factor.replace("-", "");
    const term = (magnitude === "1" ? "" : magnitude + " × ") + b;
    formula = a + " ← " + a + (factor.startsWith("-") ? " − " : " + ") + term;
    explanation = "Nolkan elemen pada " + a + " di kolom pivot " + b + ".";
  }
  const options = { augmented: topic === "spl", highlight: type === "swap" ? [row, other] : [row] };
  const before = index ? steps[index - 1].matrix : initial;
  $("#operation").innerHTML = `
    <strong>${formula}</strong><p>${explanation}</p>
    <div class="comparison">
      <div><h3>Sebelum</h3><div class="scroll"><div class="equation">${grid(before, options)}</div></div></div>
      <span aria-hidden="true">→</span>
      <div><h3>Sesudah</h3><div class="scroll"><div class="equation">${grid(matrix, options)}</div></div></div>
    </div>`;
}

$("#previous").onclick = () => showStep(currentStep - 1);
$("#next").onclick = () => showStep(currentStep + 1);

const headings = {
  matrix: ["Kalkulator matriks", "Hitung determinan dan invers, lalu pelajari langkah penyelesaiannya."],
  gauss: ["Eliminasi Gauss–Jordan", "Ubah matriks ke bentuk tereduksi dan telusuri setiap operasi baris."],
  spl: ["Sistem persamaan linear", "Masukkan koefisien dan ruas kanan untuk mencari semua solusi SPL."],
  quiz: ["Latihan soal", "Uji pemahamanmu dan pelajari pembahasan setelah menjawab."],
};

for (const button of document.querySelectorAll("[data-mode]")) {
  button.onclick = () => {
    if (topic === button.dataset.mode) return;
    if (topic !== "quiz") {
      drafts[topic] = { size, columns, values: cells().map(x => x.value), pending: !result, step: currentStep };
    }
    $(".modes [aria-pressed=true]").setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    topic = button.dataset.mode;
    const [title, subtitle] = headings[topic];
    $("h1").textContent = title;
    $(".intro p").textContent = subtitle;
    document.title = "Pandemiks · " + title;
    $("#practice").hidden = topic !== "quiz";
    $(".workspace").hidden = $("#lesson").hidden = topic === "quiz";
    if (topic === "quiz") return;
    const spl = topic === "spl";
    $("#matrix-title").textContent = spl ? "Matriks [A | b]" : "Matriks A";
    $("#action").textContent = spl ? "Selesaikan SPL" : topic === "gauss" ? "Hitung RREF" : "Hitung matriks";
    $("#order").hidden = topic !== "matrix";
    $("#dimensions").hidden = topic === "matrix";
    $("#samples").hidden = $("#spl-help").hidden = !spl;
    $("#dimensions label:first-child span").textContent = spl ? "Persamaan" : "Baris";
    $("#dimensions label:last-child span").textContent = spl ? "Variabel" : "Kolom";
    const draft = drafts[topic];
    size = draft?.size ?? 3;
    columns = draft?.columns ?? 3;
    loadMatrix("example", draft);
  };
}

for (const select of [$("#rows"), $("#cols")]) {
  for (let n = 2; n <= 5; n++) select.add(new Option(n, n));
  select.onchange = () => {
    size = Number($("#rows").value);
    columns = Number($("#cols").value);
    loadMatrix();
  };
}
$("#samples").onchange = event => {
  size = columns = 3;
  loadMatrix(event.target.value);
  event.target.value = "";
};

$("#calculator").onsubmit = event => {
  event.preventDefault();
  calculate();
  if (result && matchMedia("(max-width: 800px)").matches) {
    $("#results").focus({ preventScroll: true });
    $("#results").scrollIntoView({ block: "start" });
  }
};
entries.oninput = invalidate;
entries.addEventListener("focusin", event => event.target.select());
for (const button of document.querySelectorAll("[data-size]")) {
  button.onclick = () => {
    if (size === Number(button.dataset.size)) return;
    $(".sizes [aria-pressed=true]").setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    columns = size = Number(button.dataset.size);
    loadMatrix();
  };
}
for (const mode of ["reset", "random", "identity", "clear"]) {
  $("#" + mode).onclick = () => loadMatrix(mode === "reset" ? "example" : mode);
}
for (const button of formats) {
  button.onclick = () => {
    formats.forEach(b => b.setAttribute("aria-pressed", String(b === button)));
    renderInverse();
  };
}
$("#steps").onclick = event => {
  if (event.target.matches("button[data-i]")) showMinor(event.target);
};
$("#help").onclick = () => $("dialog").showModal();
$("#copy").onclick = async () => {
  const { determinant, inverse, rref } = result;
  const asText = rows => rows.map(row => row.join("\t")).join("\n");
  const text = rref
    ? [$("#kind").textContent, ...solutionLines(), $("#reason").textContent, "RREF", asText(rref)].join("\n")
    : "det(A) = " + determinant + "\nA⁻¹\n" + (inverse ? asText(inverse) : "Tidak ada invers");
  try {
    await navigator.clipboard.writeText(text);
    $("#status").textContent = $("#copy span").textContent = "Tersalin";
  } catch {
    window.prompt("Salin hasil secara manual", text);
  }
};

loadMatrix();
