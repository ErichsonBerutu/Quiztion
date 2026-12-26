-- =====================================================================
-- Quiztion — Seed Data (6 Kategori & 60 Pertanyaan)
-- =====================================================================

insert into public.categories (id, name, tagline, icon, accent, difficulty, xp_reward) values
  ('science', 'Sains & Space', 'Planet, eksperimen seru, dan misteri alam semesta', '🚀', 'cyan', 'Menengah', 1000),
  ('tech', 'Teknologi & Coding', 'Gadget, AI, internet, dan logika dunia digital', '💻', 'violet', 'Sulit', 1000),
  ('gaming', 'Gaming & Esports', 'Tebak karakter, lore game populer, dan turnamen', '🎮', 'pink', 'Mudah', 1000),
  ('pop', 'Pop Culture & Musik', 'Film hits, anime, tren viral, dan lagu favorit', '🎧', 'amber', 'Mudah', 1000),
  ('history', 'Sejarah & Dunia', 'Peristiwa ikonik, tokoh hebat, dan budaya global', '🌍', 'lime', 'Menengah', 1000),
  ('logic', 'Logika & Teka-Teki', 'Uji kecepatan berpikir dengan soal jebakan seru', '🧠', 'cyan', 'Sulit', 1000)
on conflict (id) do nothing;

insert into public.questions (id, category_id, prompt, options, correct_index, explanation) values
  ('sci-1', 'science', 'Planet mana yang dijuluki sebagai Planet Merah di tata surya kita?', '["Venus", "Mars", "Jupiter", "Merkurius"]'::jsonb, 1, 'Warna merah Mars berasal dari kandungan oksida besi (karat) di permukaannya.'),
  ('sci-2', 'science', 'Gas apa yang paling banyak menyusun atmosfer Bumi?', '["Oksigen", "Karbon dioksida", "Nitrogen", "Hidrogen"]'::jsonb, 2, 'Sekitar 78% atmosfer Bumi terdiri dari gas nitrogen, sedangkan oksigen sekitar 21%.'),
  ('sci-3', 'science', 'Bagian atom yang memiliki muatan listrik negatif adalah...', '["Proton", "Neutron", "Elektron", "Nukleon"]'::jsonb, 2, 'Elektron bermuatan negatif dan bergerak mengelilingi inti atom.'),
  ('sci-4', 'science', 'Organ manusia yang berfungsi memompa darah ke seluruh tubuh adalah...', '["Paru-paru", "Jantung", "Ginjal", "Hati"]'::jsonb, 1, 'Jantung berdetak sekitar 60–100 kali per menit untuk mengalirkan darah.'),
  ('sci-5', 'science', 'Berapa lama kira-kira cahaya Matahari membutuhkan waktu untuk sampai ke Bumi?', '["8 detik", "8 menit", "80 menit", "8 jam"]'::jsonb, 1, 'Jarak Bumi–Matahari sekitar 150 juta km, ditempuh cahaya dalam ~8 menit 20 detik.'),
  ('sci-6', 'science', 'Planet terbesar di dalam tata surya kita adalah...', '["Saturnus", "Neptunus", "Jupiter", "Uranus"]'::jsonb, 2, 'Jupiter adalah planet gas raksasa dengan diameter lebih dari 11 kali Bumi.'),
  ('sci-7', 'science', 'Proses perubahan wujud zat dari cair menjadi gas disebut...', '["Membeku", "Mengembun", "Menguap", "Menyublim"]'::jsonb, 2, 'Penguapan terjadi ketika molekul cairan mendapat energi panas hingga menjadi uap.'),
  ('sci-8', 'science', 'Simbol kimia untuk unsur emas pada tabel periodik adalah...', '["Ag", "Au", "Fe", "Gd"]'::jsonb, 1, 'Au berasal dari bahasa Latin "Aurum" yang berarti emas.'),
  ('sci-9', 'science', 'Satelit alami yang mengorbit planet Bumi adalah...', '["Titan", "Phobos", "Bulan", "Europa"]'::jsonb, 2, 'Bulan adalah satu-satunya satelit alami Bumi yang memengaruhi pasang surut laut.'),
  ('sci-10', 'science', 'Tumbuhan hijau membuat makanannya sendiri melalui proses...', '["Respirasi", "Fotosintesis", "Fermentasi", "Osmosis"]'::jsonb, 1, 'Fotosintesis mengubah cahaya matahari, air, dan CO2 menjadi glukosa dan oksigen.'),

  ('tech-1', 'tech', 'Bahasa apa yang paling umum dipakai untuk memberi gaya (style) dan warna pada halaman web?', '["Python", "CSS", "SQL", "C++"]'::jsonb, 1, 'CSS (Cascading Style Sheets) mengatur layout, warna, font, dan animasi web.'),
  ('tech-2', 'tech', 'Apa kepanjangan dari RAM pada komputer atau smartphone?', '["Read Access Module", "Random Access Memory", "Rapid Action Machine", "Remote Array Memory"]'::jsonb, 1, 'RAM menyimpan data sementara yang sedang aktif digunakan agar aksesnya super cepat.'),
  ('tech-3', 'tech', 'Sistem kontrol versi yang paling populer untuk kolaborasi kode adalah...', '["Docker", "Figma", "Git", "Redis"]'::jsonb, 2, 'Git mencatat riwayat perubahan kode dan memudahkan kerja tim lewat branch.'),
  ('tech-4', 'tech', 'Simbol biner dalam sistem bilangan komputer hanya terdiri dari angka...', '["0 dan 1", "1 dan 2", "0 sampai 7", "0 sampai 9"]'::jsonb, 0, 'Komputer memproses semua informasi sebagai kombinasi bit 0 dan 1.'),
  ('tech-5', 'tech', 'Protokol yang membuat alamat website diawali ikon gembok aman adalah...', '["HTTP", "FTP", "HTTPS", "SMTP"]'::jsonb, 2, 'HTTPS mengenkripsi data antara browser dan server menggunakan TLS/SSL.'),
  ('tech-6', 'tech', 'Kepanjangan dari CPU sebagai "otak" komputer adalah...', '["Central Processing Unit", "Computer Power Utility", "Core Program Updater", "Central Panel User"]'::jsonb, 0, 'CPU bertugas mengeksekusi instruksi program dan melakukan perhitungan logika.'),
  ('tech-7', 'tech', 'Bahasa markup standar untuk menyusun struktur halaman web adalah...', '["HTML", "JSON", "SQL", "Bash"]'::jsonb, 0, 'HTML (HyperText Markup Language) membentuk elemen seperti judul, paragraf, dan tombol.'),
  ('tech-8', 'tech', 'Perusahaan teknologi yang mengembangkan sistem operasi Android adalah...', '["Apple", "Microsoft", "Google", "Oracle"]'::jsonb, 2, 'Google mengakuisisi Android pada tahun 2005 dan mengembangkannya hingga sekarang.'),
  ('tech-9', 'tech', 'Apa istilah untuk kesalahan atau cacat dalam kode program?', '["Patch", "Bug", "Cache", "Loop"]'::jsonb, 1, 'Bug menyebabkan program berjalan tidak sesuai harapan dan diperbaiki lewat debugging.'),
  ('tech-10', 'tech', 'Format teks ringan yang sangat populer untuk pertukaran data API adalah...', '["BMP", "MP3", "JSON", "ZIP"]'::jsonb, 2, 'JSON (JavaScript Object Notation) mudah dibaca manusia maupun mesin.'),

  ('gam-1', 'gaming', 'Di game Minecraft, makhluk hijau yang meledak saat mendekati pemain disebut...', '["Enderman", "Creeper", "Zombie", "Ghast"]'::jsonb, 1, 'Creeper terkenal dengan suara desisan sebelum meledak!'),
  ('gam-2', 'gaming', 'Apa nama turnamen kejuaraan dunia tahunan untuk game Dota 2?', '["Worlds", "The International", "Masters Tokyo", "M-Series"]'::jsonb, 1, 'The International (TI) adalah turnamen esports ikonik Dota 2 dari Valve.'),
  ('gam-3', 'gaming', 'Siapa tokoh utama bertopi merah yang ikonik dari seri game Nintendo?', '["Sonic", "Link", "Mario", "Kirby"]'::jsonb, 2, 'Mario pertama kali muncul tahun 1981 dan menjadi maskot utama Nintendo.'),
  ('gam-4', 'gaming', 'Dalam istilah gaming, singkatan "FPS" untuk genre game berarti...', '["Fast Play System", "First-Person Shooter", "Full Power Skill", "Final Player Score"]'::jsonb, 1, 'First-Person Shooter menggunakan sudut pandang mata karakter seperti Valorant atau CS2.'),
  ('gam-5', 'gaming', 'Istilah untuk tindakan menjatuhkan seluruh tim lawan dalam satu ronde game taktis disebut...', '["Clutch", "Ace", "Camping", "Respawn"]'::jsonb, 1, 'Ace berarti satu pemain mengeliminasi seluruh anggota tim musuh dalam satu ronde.'),
  ('gam-6', 'gaming', 'Game battle royale yang terkenal dengan fitur membangun benteng cepat adalah...', '["Apex Legends", "Fortnite", "Valorant", "Overwatch"]'::jsonb, 1, 'Fortnite memadukan aksi battle royale dengan mekanisme building yang unik.'),
  ('gam-7', 'gaming', 'Karakter landak biru yang terkenal berlari secepat kilat adalah...', '["Tails", "Sonic", "Crash", "Sly"]'::jsonb, 1, 'Sonic the Hedgehog adalah maskot ikonik Sega sejak 1991.'),
  ('gam-8', 'gaming', 'Apa kepanjangan dari "NPC" dalam dunia video game?', '["New Player Control", "Non-Playable Character", "Next Point Counter", "Network Play Client"]'::jsonb, 1, 'NPC adalah karakter dalam game yang dikendalikan oleh sistem komputer, bukan pemain.'),
  ('gam-9', 'gaming', 'Turnamen dunia resmi untuk game Mobile Legends: Bang Bang disebut...', '["M-Series", "VCT Champions", "PMGC", "Major"]'::jsonb, 0, 'M-Series (seperti M5, M6) adalah kejuaraan dunia tahunan Mobile Legends.'),
  ('gam-10', 'gaming', 'Warna rarity item legendaris yang paling umum di banyak game RPG adalah...', '["Abu-abu", "Hijau", "Emas / Oranye", "Putih"]'::jsonb, 2, 'Banyak game memakai emas atau oranye untuk menandai gear tier Legendary.'),

  ('pop-1', 'pop', 'Studio animasi Jepang legendaris di balik film "Spirited Away" adalah...', '["Toei Animation", "MAPPA", "Studio Ghibli", "Ufotable"]'::jsonb, 2, 'Studio Ghibli didirikan Hayao Miyazaki dan memenangkan Oscar lewat Spirited Away.'),
  ('pop-2', 'pop', 'Berapa jumlah senar pada gitar akustik standar?', '["4 senar", "5 senar", "6 senar", "8 senar"]'::jsonb, 2, 'Gitar standar memiliki 6 senar dengan nada E–A–D–G–B–E.'),
  ('pop-3', 'pop', 'Superhero Marvel yang menggunakan perisai dari bahan Vibranium adalah...', '["Iron Man", "Thor", "Captain America", "Hawkeye"]'::jsonb, 2, 'Perisai ikonik Captain America terbuat dari logam fiksi Vibranium asal Wakanda.'),
  ('pop-4', 'pop', 'Istilah K-Pop untuk penutup spesial di akhir penampilan musik yang disorot kamera adalah...', '["Ending Fairy", "Center Break", "Main Visual", "Encore Call"]'::jsonb, 0, 'Ending Fairy adalah momen close-up idol saat lagu selesai di acara musik Korea.'),
  ('pop-5', 'pop', 'Aplikasi video pendek dengan ikon not musik berwarna neon adalah...', '["Pinterest", "TikTok", "Discord", "Reddit"]'::jsonb, 1, 'TikTok memakai logo not musik dengan efek chromatic neon cyan dan merah muda.'),
  ('pop-6', 'pop', 'Nama sekolah sihir tempat Harry Potter menuntut ilmu adalah...', '["Beauxbatons", "Hogwarts", "Durmstrang", "Ilvermorny"]'::jsonb, 1, 'Hogwarts memiliki empat asrama: Gryffindor, Slytherin, Ravenclaw, dan Hufflepuff.'),
  ('pop-7', 'pop', 'Dalam seri anime "One Piece", siapa kapten kru bajak laut Topi Jerami?', '["Roronoa Zoro", "Sanji", "Monkey D. Luffy", "Shanks"]'::jsonb, 2, 'Monkey D. Luffy bercita-cita menemukan One Piece dan menjadi Raja Bajak Laut.'),
  ('pop-8', 'pop', 'Alat musik dengan tuts hitam dan putih yang dimainkan dengan cara ditekan adalah...', '["Biola", "Piano", "Saksofon", "Drum"]'::jsonb, 1, 'Piano standar memiliki 88 tuts (52 putih dan 36 hitam).'),
  ('pop-9', 'pop', 'Film animasi Pixar tentang karakter emosi di dalam pikiran seorang remaja bernama...', '["Soul", "Coco", "Inside Out", "Luca"]'::jsonb, 2, 'Inside Out menampilkan Joy, Sadness, Anger, Fear, dan Disgust di pikiran Riley.'),
  ('pop-10', 'pop', 'Istilah untuk lagu utama yang dirilis lebih dulu guna mempromosikan album disebut...', '["Outro", "Single", "Remix", "Cover"]'::jsonb, 1, 'Single biasanya dirilis sebelum album penuh untuk menarik perhatian pendengar.'),

  ('his-1', 'history', 'Di negara manakah Piramida Agung Giza berada?', '["Meksiko", "Mesir", "Yunani", "Irak"]'::jsonb, 1, 'Piramida Agung Giza dibangun di Mesir sekitar 4.500 tahun yang lalu.'),
  ('his-2', 'history', 'Tanggal berapakah Proklamasi Kemerdekaan Indonesia dibacakan?', '["1 Juni 1945", "17 Agustus 1945", "28 Oktober 1928", "10 November 1945"]'::jsonb, 1, 'Soekarno dan Hatta memproklamasikan kemerdekaan Indonesia pada 17 Agustus 1945.'),
  ('his-3', 'history', 'Kota kuno di Italia yang terkubur akibat letusan Gunung Vesuvius pada tahun 79 M adalah...', '["Roma", "Venesia", "Pompeii", "Firenze"]'::jsonb, 2, 'Abu vulkanik Vesuvius mengawetkan tata kota Pompeii selama berabad-abad.'),
  ('his-4', 'history', 'Benua manakah yang memiliki jumlah negara paling banyak di dunia?', '["Asia", "Eropa", "Afrika", "Amerika Selatan"]'::jsonb, 2, 'Afrika memiliki 54 negara berdaulat, terbanyak di antara semua benua.'),
  ('his-5', 'history', 'Penemu mesin cetak modern dengan huruf lepas di Eropa pada abad ke-15 adalah...', '["Johannes Gutenberg", "Galileo Galilei", "Isaac Newton", "Leonardo da Vinci"]'::jsonb, 0, 'Mesin cetak Gutenberg mempercepat penyebaran buku dan ilmu pengetahuan di seluruh dunia.'),
  ('his-6', 'history', 'Candi Buddha terbesar di dunia yang berada di Magelang, Jawa Tengah adalah...', '["Prambanan", "Borobudur", "Mendut", "Sewu"]'::jsonb, 1, 'Candi Borobudur dibangun pada masa Dinasti Syailendra sekitar abad ke-8 M.'),
  ('his-7', 'history', 'Peristiwa Sumpah Pemuda di Indonesia diperingati setiap tanggal...', '["20 Mei", "17 Agustus", "28 Oktober", "10 November"]'::jsonb, 2, 'Sumpah Pemuda dicetuskan pada Kongres Pemuda II tanggal 28 Oktober 1928.'),
  ('his-8', 'history', 'Tembok Besar yang menjadi ikon bersejarah dunia terletak di negara...', '["Jepang", "Korea Selatan", "Tiongkok", "India"]'::jsonb, 2, 'Tembok Besar Tiongkok dibangun bertahap selama berabad-abad sebagai benteng pertahanan.'),
  ('his-9', 'history', 'Kerajaan maritim besar di Nusantara yang berpusat di Sumatera adalah...', '["Majapahit", "Sriwijaya", "Singhasari", "Tarumanegara"]'::jsonb, 1, 'Sriwijaya menguasai jalur perdagangan maritim di Selat Malaka pada abad ke-7 hingga ke-13.'),
  ('his-10', 'history', 'Ibu kota negara Jepang saat ini adalah...', '["Osaka", "Kyoto", "Tokyo", "Hiroshima"]'::jsonb, 2, 'Tokyo menjadi ibu kota Jepang menggantikan Kyoto sejak tahun 1868.'),

  ('log-1', 'logic', 'Lanjutkan pola angka berikut: 2, 6, 12, 20, 30, ...', '["36", "40", "42", "48"]'::jsonb, 2, 'Selisihnya bertambah 2 setiap langkah: +4, +6, +8, +10, lalu +12 = 42.'),
  ('log-2', 'logic', 'Aku punya kota tapi tak punya rumah, punya gunung tapi tak punya pohon, punya air tapi tak punya ikan. Siapakah aku?', '["Mimpi", "Peta", "Cermin", "Buku harian"]'::jsonb, 1, 'Peta menampilkan kota, gunung, dan sungai secara simbolis.'),
  ('log-3', 'logic', 'Jika 5 mesin membuat 5 gadget dalam 5 menit, berapa menit yang dibutuhkan 100 mesin untuk membuat 100 gadget?', '["1 menit", "5 menit", "20 menit", "100 menit"]'::jsonb, 1, 'Setiap mesin tetap butuh 5 menit untuk membuat 1 gadget, jadi 100 mesin bekerja bersamaan selesai dalam 5 menit!'),
  ('log-4', 'logic', 'Mana yang lebih berat: 1 kg kapas kering atau 1 kg besi padat?', '["1 kg besi", "1 kg kapas", "Sama berat", "Tergantung cuaca"]'::jsonb, 2, 'Keduanya sama-sama memiliki massa 1 kilogram!'),
  ('log-5', 'logic', 'Dalam lomba lari, kamu berhasil menyalip pelari di posisi ke-2. Sekarang kamu ada di posisi ke berapa?', '["Posisi ke-1", "Posisi ke-2", "Posisi ke-3", "Posisi terakhir"]'::jsonb, 1, 'Karena kamu menyalip orang di posisi ke-2, maka kamu mengambil alih posisi ke-2!'),
  ('log-6', 'logic', 'Ayahnya Rani punya 3 anak: Nana, Nini, dan siapa anak ketiga?', '["Nunu", "Nene", "Rani", "Nono"]'::jsonb, 2, 'Kalimat awal sudah menyebut "Ayahnya Rani", jadi anak ketiganya adalah Rani!'),
  ('log-7', 'logic', 'Berapa kali angka 9 muncul saat menulis angka dari 1 sampai 100?', '["10 kali", "11 kali", "19 kali", "20 kali"]'::jsonb, 3, '10 kali di satuan (9,19,...,99) + 10 kali di puluhan (90–99) = 20 kali.'),
  ('log-8', 'logic', 'Lanjutkan pola huruf: A, C, E, G, ...', '["H", "I", "J", "K"]'::jsonb, 1, 'Pola melompati satu huruf alfabet setiap langkah: setelah G adalah I.'),
  ('log-9', 'logic', 'Apa yang semakin banyak diambil justru menjadi semakin besar?', '["Hutang", "Lubang", "Kue", "Air"]'::jsonb, 1, 'Semakin banyak tanah yang diambil, semakin besar lubang yang terbentuk!'),
  ('log-10', 'logic', 'Jika hari ini hari Rabu, hari apakah 10 hari lagi?', '["Jumat", "Sabtu", "Minggu", "Senin"]'::jsonb, 1, '7 hari dari Rabu tetap Rabu, ditambah 3 hari lagi menjadi hari Sabtu.')
on conflict (id) do nothing;
