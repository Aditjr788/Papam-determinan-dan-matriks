"use strict";

(() => {
  const types = ["Solusi tunggal", "Tak hingga solusi", "Tidak ada solusi"];
  const questions = [
    {
      topic: "Determinan", rows: [[3, 2], [1, 4]],
      ask: "Berapa determinan matriks A?", answer: "10",
      why: "Kalikan kedua diagonal, lalu hitung selisihnya. (3 × 4) − (2 × 1) = 10.",
    },
    {
      topic: "Invers", rows: [[2, 4], [3, 6]],
      ask: "Mengapa matriks ini tidak memiliki invers?", options: ["Semua elemennya positif", "Determinannya nol", "Matriksnya persegi"], answer: 1,
      why: "(2 × 6) − (4 × 3) = 0. Kedua kolom saling bergantung karena kolom kedua dua kali kolom pertama.",
    },
    {
      topic: "Invers", rows: [[2, 1], [0, 3]],
      ask: "Berapa nilai elemen baris 1, kolom 1 dari invers A?", answer: "1/2",
      why: "Determinan A adalah 6. Elemen pertama adjoin adalah 3, sehingga nilai yang dicari 3/6 = 1/2.",
    },
    {
      topic: "Gauss–Jordan", rows: [[0, 3], [1, 2]],
      ask: "Operasi mana yang menghasilkan pivot 1 di pojok kiri atas?", options: ["B₁ ↔ B₂", "B₁ ← B₁ ÷ 3", "B₂ ← B₂ − B₁"], answer: 0,
      why: "Baris kedua sudah diawali dengan 1. Tukar kedua baris untuk memindahkan 1 itu ke posisi pivot.",
    },
    {
      topic: "Gauss–Jordan", rows: [[1, 3, 2], [2, 5, 7]],
      ask: "Setelah B₂ ← B₂ − 2 × B₁, berapa elemen terakhir pada B₂?", answer: "3",
      why: "Baris kedua menjadi [2 − 2, 5 − 6, 7 − 4] = [0, −1, 3].",
    },
    {
      topic: "Gauss–Jordan", rows: [[1, 0, 2], [0, 1, -3], [0, 0, 0]],
      ask: "Berapa rank matriks yang sudah tereduksi ini?", answer: "2",
      why: "Dua baris memiliki pivot. Baris ketiga hanya berisi nol sehingga tidak menambah rank.",
    },
    {
      topic: "SPL", rows: [[1, 1, 7], [1, -1, 1]],
      ask: "Berapa nilai x₁ yang memenuhi kedua persamaan?", answer: "4",
      why: "Jumlahkan kedua persamaan untuk menghilangkan x₂. Hasilnya 2x₁ = 8, sehingga x₁ = 4.",
    },
    {
      topic: "SPL", rows: [[1, 2, 3], [2, 4, 7]],
      ask: "Apa jenis solusi SPL ini?", options: types, answer: 2,
      why: "Kurangi baris kedua dengan dua kali baris pertama. Baris [0, 0 | 1] menyatakan 0 = 1, sebuah kontradiksi.",
    },
    {
      topic: "SPL", rows: [[1, 0, 2, 3], [0, 1, -1, 4]],
      ask: "Apa jenis solusi sistem dengan tiga variabel ini?", options: types, answer: 1,
      why: "Variabel x₃ bebas. Setiap nilai x₃ = t memberi solusi x₁ = 3 − 2t dan x₂ = 4 + t.",
    },
    {
      topic: "SPL", rows: [[1, 0, 2, 3], [0, 1, -1, 4]],
      ask: "Jika x₃ = 2, berapa nilai x₁?", answer: "-1",
      why: "Persamaan pertama memberi x₁ + 2x₃ = 3. Masukkan x₃ = 2 untuk memperoleh x₁ = 3 − 4 = −1.",
    },
  ];

  const form = $("#exercise");
  const response = $("#response");
  const feedback = $("#feedback");
  const submit = $("#check-answer");
  let round = questions;
  let index = 0;
  let missed = [];
  let answered = false;

  function progress() {
    const done = index + Number(answered);
    $("#question-number").textContent = "Soal " + (index + 1) + " dari " + round.length;
    $("#score").textContent = (done - missed.length) + " benar";
    $("#progress").max = round.length;
    $("#progress").value = done;
  }

  function showQuestion() {
    answered = false;
    progress();
    const q = round[index];
    const spl = q.topic === "SPL";
    $("#prompt").innerHTML = `
      <span class="topic">${q.topic}</span>
      <h2 id="question">${q.ask}</h2>
      <div class="scroll"><div class="equation">${spl ? "[A | b]" : "A"} =
        ${grid(q.rows, { augmented: spl })}</div></div>`;
    response.innerHTML = q.options
      ? q.options.map((option, i) => `<label><input type="radio" name="answer" value="${i}" required>${option}</label>`).join("")
      : '<label>Jawabanmu<input name="answer" autocomplete="off" placeholder="Bilangan atau pecahan" required></label>';
    feedback.className = "";
    feedback.textContent = "";
    submit.textContent = "Periksa jawaban";
  }

  function start(list) {
    round = list;
    index = 0;
    missed = [];
    $("#summary").hidden = true;
    form.hidden = false;
    showQuestion();
    $("#response input").focus();
  }

  function finish() {
    form.hidden = true;
    const box = $("#summary");
    box.hidden = false;
    $("#question-number").textContent = "Sesi selesai";
    const correct = round.length - missed.length;
    box.innerHTML = `<h2>${correct} dari ${round.length} jawaban benar</h2>
      <p>${missed.length ? "Pelajari lagi materi " + [...new Set(missed.map(q => q.topic))].join(", ") + "." : "Semua soal dalam sesi ini terjawab dengan benar."}</p>
      ${missed.length ? '<button id="retry" class="primary">Ulangi soal yang salah</button>' : ""}
      <button id="restart">Mulai dari awal</button>`;
    if (missed.length) $("#retry").onclick = () => start(missed);
    $("#restart").onclick = () => start(questions);
    box.querySelector("button").focus();
  }

  form.onsubmit = event => {
    event.preventDefault();
    if (answered) {
      if (index === round.length - 1) return finish();
      index++;
      showQuestion();
      $("#response input").focus();
      return;
    }
    const q = round[index];
    const value = new FormData(form).get("answer");
    let answer;
    try {
      answer = q.options ? Number(value) : String(Pandemiks.parse(value));
    } catch (error) {
      feedback.className = "incorrect";
      feedback.textContent = error.message;
      $("#response input").select();
      return;
    }
    const correct = answer === q.answer;
    if (!correct) missed.push(q);
    answered = true;
    progress();
    const expected = q.options ? q.options[q.answer] : q.answer;
    feedback.className = correct ? "correct" : "incorrect";
    feedback.innerHTML = `<strong>${correct ? "Benar!" : "Jawaban yang tepat adalah " + expected + "."}</strong><p>${q.why}</p>`;
    response.querySelectorAll("input").forEach(input => { input.disabled = true; });
    submit.textContent = index === round.length - 1 ? "Lihat hasil" : "Soal berikutnya →";
    submit.focus();
  };

  showQuestion();
})();
