# Format cepat slide HTML untuk guru

Tempel hasil AI berikut ke panel **Impor slide dari JSON AI**. Setiap slide dimulai dengan `[SLIDE]`.

```text
[SLIDE] Mengenal Siklus Air | Role: explanation | Layout: reading | Pesan: Air terus berputar di bumi.
[BACAAN] Siklus Air | Sumber: Ringkasan IPA
Air di laut, sungai, dan danau menguap karena panas matahari. Uap air naik ke atmosfer.

Di udara yang lebih dingin, uap air mengembun menjadi awan. Ketika titik air semakin berat, hujan turun kembali ke bumi.
[ILUSTRASI] scene: cycle | subjek: Siklus Air | elemen: Evaporasi, Kondensasi, Presipitasi, Infiltrasi

[SLIDE] Vocabulary dan Listening | Role: practice | Pesan: Latih pengucapan dan menyimak.
[VOCAB] beautiful | Audio: beautiful | Bahasa: en-US | Fonetik: /ˈbjuː.tɪ.fəl/ | Arti: indah
[LISTENING] Weather report | Audio: Today is sunny, but it may rain in the afternoon. | Bahasa: en-US
```

Parser juga menerima JSON standar `{"slides":[...]}`. Kode HTML, CSS, JavaScript, dan SVG dari AI tidak dijalankan; visual dibuat oleh renderer terkontrol.
