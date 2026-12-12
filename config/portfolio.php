<?php

/*
| Portfolio content. Edit this file to change what the site shows.
|
| Project screenshots: put each file in public/images/projects/ using the
| name set in `image`. Until the file exists, the site draws a typographic
| card (number, title, stack) instead of a broken image.
*/

return [

    'owner' => [
        'name' => 'Muhamad Genta Mei Haikal Alfonda',
        'short_name' => 'Genta Alfonda',
        'role' => 'Front-end Web Developer',
        'header_note' => 'Front-end Dev · N° 06',
        'bio' => 'Front-end web developer yang fokus membangun antarmuka web yang cepat, bersih, dan interaktif.',
        'skills' => ['HTML & CSS', 'TypeScript', 'React', 'Canvas2D'],
    ],

    'contact' => [
        'email' => 'halo@gentaalfonda.dev',
        'links' => [
            ['label' => 'GitHub · @gentaalfonda', 'url' => 'https://github.com/gentaalfonda'],
            ['label' => 'LinkedIn · Muhamad Genta M. H. Alfonda', 'url' => 'https://linkedin.com/in/gentaalfonda'],
        ],
    ],

    'projects' => [
        [
            'slug' => 'bioskop-y2k',
            'title' => 'Bioskop Y2K',
            'year' => '2025',
            'stack' => 'HTML · CSS · JavaScript',
            'description' => 'Web bioskop untuk melihat film tayang sesuai lokasi, menonton trailer, memesan tiket, dan membaca berita film.',
            'image' => 'images/projects/bioskop-y2k.jpg',
        ],
        [
            'slug' => 'rutex',
            'title' => 'RuteX (Mobile Design App)',
            'year' => '2025',
            'stack' => 'UI/UX Case Study · Transportation & Smart City · Figma',
            'description' => 'Desain aplikasi pemantau lalu lintas mode gelap yang memadukan navigasi rute, status kemacetan, dan pantauan CCTV langsung.',
            'image' => 'images/projects/rutex.jpg',
        ],
        [
            'slug' => 'cinemaverse',
            'title' => 'CinemaVerse: Cinema Ticket Booking & Management Web Platform',
            'year' => '2026',
            'stack' => 'Full-Stack Web Application · Academic Group Project · Laravel · PHP · Tailwind',
            'description' => 'Platform web bioskop untuk eksplorasi film, pemesanan kursi, e-tiket QR, hingga pengelolaan operasional admin dan staf.',
            'image' => 'images/projects/cinemaverse.jpg',
        ],
        [
            'slug' => 'fittrack',
            'title' => 'FitTrack (Mobile App)',
            'year' => '2026',
            'stack' => 'Figma · Kotlin · Mobile Application · Academic Group Project',
            'description' => 'Aplikasi kebugaran mobile untuk mencatat latihan harian, memantau riwayat aktivitas, dan melacak progres tubuh.',
            'image' => 'images/projects/fittrack.jpg',
        ],
        [
            'slug' => 'editor-markdown',
            'title' => 'Editor Markdown Minimalis',
            'year' => '2024',
            'stack' => 'React · CodeMirror · LocalStorage',
            'description' => 'Editor catatan Markdown bebas gangguan dengan pratinjau langsung, pintasan keyboard, dan simpan otomatis di peramban.',
            'image' => 'images/projects/editor-markdown.jpg',
        ],
        [
            'slug' => 'sintesis-audio',
            'title' => 'Sintesis Audio Web',
            'year' => '2024',
            'stack' => 'Web Audio API · Canvas2D · Vanilla JS',
            'description' => 'Instrumen sintesis gelombang suara di peramban dengan visualisator spektrum real-time dan kontrol parameter ringkas.',
            'image' => 'images/projects/audio-synth.jpg',
        ],
    ],

];
