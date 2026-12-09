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
            'title' => 'Bioskop Y2K',
            'year' => '2026',
            'stack' => 'HTML · CSS · JavaScript',
            'description' => 'Platform web bioskop interaktif untuk mengecek daftar film yang sedang tayang berdasarkan lokasi pilihan, lengkap dengan fitur pratinjau trailer, pemesanan tiket, dan berita terkini seputar dunia film.',
            'image' => 'images/projects/bioskop-y2k.jpg',
        ],
        [
            'title' => 'Dasbor Analitik Keuangan',
            'year' => '2026',
            'stack' => 'Next.js · SVG Charts · TypeScript',
            'description' => 'Aplikasi pemantauan arus kas pribadi dengan visualisasi grafik ringan tanpa pustaka berat serta angka tabular yang presisi.',
            'image' => 'images/projects/analitik-keuangan.jpg',
        ],
        [
            'title' => 'Arsip Arsitektur Digital',
            'year' => '2025',
            'stack' => 'Astro · CSS Grid · GSAP',
            'description' => 'Situs kurasi foto arsitektur minimalis dengan tata letak grid editorial, pemuatan gambar bertahap, dan transisi halaman halus.',
            'image' => 'images/projects/arsip-arsitektur.jpg',
        ],
        [
            'title' => 'Peta Rute Transportasi',
            'year' => '2025',
            'stack' => 'TypeScript · Canvas2D · Web Worker',
            'description' => 'Peta interaktif jalur komuter dengan pencarian rute tercepat secara lokal dan rendering jalur berbasis Canvas2D berkecepatan tinggi.',
            'image' => 'images/projects/peta-transportasi.jpg',
        ],
        [
            'title' => 'Editor Markdown Minimalis',
            'year' => '2024',
            'stack' => 'React · CodeMirror · LocalStorage',
            'description' => 'Editor catatan bebas gangguan dengan pratinjau langsung, pintasan keyboard lengkap, dan penyimpanan otomatis di peramban.',
            'image' => 'images/projects/editor-markdown.jpg',
        ],
        [
            'title' => 'Sintesis Audio Web',
            'year' => '2024',
            'stack' => 'Web Audio API · Canvas2D · Vanilla JS',
            'description' => 'Instrumen gelombang suara generatif di peramban dengan visualisator spektrum real-time dan kontrol parameter yang sederhana.',
            'image' => 'images/projects/audio-synth.jpg',
        ],
    ],

];
