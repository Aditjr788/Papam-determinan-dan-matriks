"use strict";

const $ = selector => document.querySelector(selector);
const entries = $("#entries");
const formats = [...$("#format").children];
let size = 3;
let result;

function loadMatrix(mode = "example") {
  const example = size === 2 ? [[4, 3], [2, 1]] : [[1, 2, 3], [0, 1, 4], [5, 6, 0]];
  entries.replaceChildren();
  entries.style.setProperty("--n", size);
  for (let i = 0; i < size; i++) {
    for (let j = 0; j < size; j++) {
      const input = document.createElement("input");
      input.setAttribute("aria-label", `Baris ${i + 1}, kolom ${j + 1}`);
      input.autocomplete = "off";
      input.spellcheck = false;
      if (mode === "random") input.value = Math.floor(Math.random() * 11) - 5;
      if (mode === "identity") input.value = Number(i === j);
      if (mode === "example") {
        input.value = size <= 3 ? example[i][j] : i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0;
      }
      entries.append(input);
    }
  }
  if (mode === "clear") {
    invalidate();
    entries.firstChild.focus();
  } else {
    calculate();
  }
}

function invalidate() {
  result = null;
  $("#answer").hidden = $("#lesson").hidden = $("#copy").disabled = true;
  $("#pending").hidden = false;
  $("#status").textContent = $("#error").textContent = "";
  $("#copy span").textContent = "Salin hasil";
  entries.querySelector("[aria-invalid]")?.removeAttribute("aria-invalid");
}

function calculate() {
  invalidate();
  const cells = [...entries.children].map(input => input.value);
  const raw = Array.from({ length: size }, (_, i) => cells.slice(i * size, (i + 1) * size));
  try {
    result = { ...Pandemiks.solve(raw), raw };
  } catch (error) {
    const input = entries.children[error.row * size + error.column];
    if (!input) throw error;
    input.setAttribute("aria-invalid", "true");
    $("#error").textContent = input.getAttribute("aria-label") + ". " + error.message;
    input.focus();
    return;
  }
  $("#pending").hidden = true;
  $("#answer").hidden = $("#lesson").hidden = $("#copy").disabled = false;
  $("#det").textContent = result.determinant;
  $("#badge").textContent = result.inverse ? "Punya invers" : "Singular";
  $("#badge").classList.toggle("singular", !result.inverse);
  $("#status").textContent = "Determinan " + result.determinant + ". " + $("#badge").textContent;
  renderInverse();
  renderSteps();
}

// Only canonical numbers from the solver are interpolated into mathematical markup.
function grid(rows, interactive = false) {
  const cells = rows.map((row, i) => "<tr>" + row.map((x, j) => {
    if (!interactive) return `<td>${x}</td>`;
    const name = `Kofaktor baris ${i + 1}, kolom ${j + 1}, nilai ${x}`;
    return `<td><button type="button" aria-label="${name}" data-i="${i}" data-j="${j}">${x}</button></td>`;
  }).join("") + "</tr>").join("");
  return `<div class="brackets"><table><tbody>${cells}</tbody></table></div>`;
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
    <div class="scroll"><div class="equation">C = ${grid(cofactors, true)}</div></div>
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
    size = Number(button.dataset.size);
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
  const { determinant, inverse } = result;
  const rows = inverse ? inverse.map(row => row.join("\t")).join("\n") : "Tidak ada invers";
  const text = "det(A) = " + determinant + "\nA⁻¹\n" + rows;
  try {
    await navigator.clipboard.writeText(text);
    $("#status").textContent = $("#copy span").textContent = "Tersalin";
  } catch {
    window.prompt("Salin hasil secara manual", text);
  }
};

loadMatrix();
