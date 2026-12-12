<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Haikalfnda</title>
    <meta name="description" content="{{ $owner['bio'] }}">
    <script>
        try {
            const savedTheme = localStorage.getItem('portfolio-theme');
            if (savedTheme === 'dark' || savedTheme === 'light') {
                document.documentElement.dataset.theme = savedTheme;
            }
        } catch {}
    </script>
    @fonts
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-light-surface font-body text-light-on-surface antialiased selection:bg-light-primary-container selection:text-light-on-primary-container">
    <div class="relative flex min-h-dvh flex-col justify-between overflow-hidden">

        {{-- Spiral gallery. The canvas is pointer-only decoration of the same data;
             keyboard and screen reader users get the footer controls and the list below. --}}
        <main class="absolute inset-0 z-10">
            @if ($projects->isEmpty())
                <div id="spiral-empty" class="flex h-full flex-col items-center justify-center gap-gutter-sm px-gutter-lg text-center">
                    <p class="font-headline text-headline-md text-light-on-surface">Belum ada proyek</p>
                    <p class="max-w-sm font-body text-body-md text-light-on-surface-variant">Tambahkan daftar proyek di file konfigurasi untuk menampilkannya di galeri.</p>
                </div>
            @else
                <canvas id="spiral-canvas" class="block h-full w-full" aria-hidden="true"></canvas>

                <div id="spiral-loading" role="status" class="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span class="rounded border border-light-outline-variant bg-light-surface/90 px-gutter-md py-gutter-xs font-label text-label-md text-light-on-surface-variant">Memuat galeri...</span>
                </div>

                <div id="spiral-error" role="alert" class="hidden absolute inset-0 overflow-y-auto px-gutter-lg pt-28 pb-32">
                    <div class="mx-auto flex max-w-lg flex-col gap-gutter-md">
                        <p class="rounded border border-light-error bg-light-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-md text-light-error">
                            Galeri interaktif tidak dapat dimuat di peramban ini. Daftar proyek tetap tersedia di bawah.
                        </p>
                        <ol class="flex flex-col gap-gutter-md">
                            @foreach ($projects as $project)
                                <li class="border-b border-light-outline-variant pb-gutter-md">
                                    <span class="font-label text-label-md text-light-primary">{{ $project['number'] }} / {{ $total }}</span>
                                    <p class="font-headline text-headline-md text-light-on-surface">{{ $project['title'] }}</p>
                                    <p class="font-label text-label-md text-light-secondary">{{ $project['stack'] }}</p>
                                    <p class="pt-gutter-xs font-body text-body-md text-light-on-surface-variant">{{ $project['description'] }}</p>
                                    <a href="{{ $project['url'] }}" class="mt-gutter-sm inline-flex min-h-11 items-center font-label text-label-md text-light-primary underline-offset-4 hover:underline">View Detail</a>
                                </li>
                            @endforeach
                        </ol>
                    </div>
                </div>

                <section class="sr-only" aria-labelledby="projects-heading">
                    <h2 id="projects-heading">Proyek</h2>
                    <ol>
                        @foreach ($projects as $project)
                            <li>{{ $project['title'] }}, {{ $project['year'] }}. {{ $project['stack'] }}. {{ $project['description'] }}</li>
                        @endforeach
                    </ol>
                </section>

                <noscript>
                    <ol class="mx-auto flex max-w-lg flex-col gap-gutter-md px-gutter-lg pt-32">
                        @foreach ($projects as $project)
                            <li class="border-b border-light-outline-variant pb-gutter-md">
                                <span class="font-label text-label-md text-light-primary">{{ $project['number'] }} / {{ $total }}</span>
                                <p class="font-headline text-headline-md">{{ $project['title'] }}</p>
                                <p class="font-label text-label-md text-light-secondary">{{ $project['stack'] }}</p>
                                <a href="{{ $project['url'] }}" class="mt-gutter-xs inline-flex min-h-11 items-center font-label text-label-md text-light-primary underline-offset-4 hover:underline">View Detail</a>
                            </li>
                        @endforeach
                    </ol>
                </noscript>
            @endif
        </main>

        <header class="pointer-events-none relative z-20 flex items-center justify-between gap-gutter-sm px-gutter-md pt-[max(16px,env(safe-area-inset-top))] sm:gap-gutter-md sm:px-gutter-xl sm:pt-gutter-lg">
            <h1 class="pointer-events-auto flex shrink-0 items-center gap-gutter-xs rounded border border-light-outline-variant/60 bg-light-surface/92 px-gutter-sm py-1 font-label text-[11px] leading-4 text-light-on-surface uppercase whitespace-nowrap sm:rounded-sm sm:border-transparent sm:bg-light-surface/90 sm:px-gutter-xs sm:py-0.5 sm:text-label-md">
                <span class="inline-block size-1.5 border border-light-on-surface-variant" aria-hidden="true"></span>
                <span aria-hidden="true">Haikal Alfonda</span>
                <span class="sr-only">{{ $owner['name'] }}, {{ $owner['role'] }}</span>
            </h1>

            <span class="hidden font-label text-label-md text-light-on-surface-variant sm:inline" aria-hidden="true">+</span>

            <div class="pointer-events-auto flex shrink-0 items-center gap-gutter-xs sm:gap-gutter-sm">
                <p class="flex shrink-0 items-center gap-gutter-xs rounded border border-light-outline-variant/60 bg-light-surface/92 px-gutter-sm py-1 text-right font-label text-[11px] leading-4 text-light-on-surface-variant uppercase whitespace-nowrap sm:rounded-sm sm:border-transparent sm:bg-light-surface/90 sm:px-gutter-xs sm:py-0.5 sm:text-label-md">
                    <span class="hidden sm:inline">{{ $owner['header_note'] }}</span>
                    <span class="sm:hidden">N° {{ $total }}</span>
                    <span class="inline-block size-1.5 shrink-0 border border-light-on-surface-variant" aria-hidden="true"></span>
                </p>

                <button id="btn-theme-toggle" type="button" data-theme-toggle aria-label="Ganti ke tema gelap" aria-pressed="false"
                    class="focus-ring inline-flex size-11 shrink-0 items-center justify-center rounded border border-light-outline-variant/65 bg-light-surface/95 text-light-on-surface-variant transition-colors duration-120 ease-state-change hover:border-light-outline hover:bg-light-surface-container hover:text-light-primary active:translate-y-px sm:border-light-outline-variant/50 sm:bg-light-surface/90">
                    <svg data-theme-icon="moon" class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M13.5 9.8A5.6 5.6 0 0 1 6.2 2.5a5.6 5.6 0 1 0 7.3 7.3Z" />
                    </svg>
                    <svg data-theme-icon="sun" class="hidden size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                        <circle cx="8" cy="8" r="3" />
                        <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
                    </svg>
                </button>
            </div>
        </header>

        <footer class="pointer-events-none relative z-20 flex items-center justify-between gap-gutter-sm px-gutter-md pb-[max(16px,env(safe-area-inset-bottom))] sm:gap-gutter-md sm:px-gutter-xl sm:pb-gutter-lg">
            <button id="btn-open-about" type="button" data-open-dialog="about-modal"
                class="focus-ring group pointer-events-auto inline-flex min-h-11 items-center gap-gutter-xs rounded border border-light-outline-variant/65 bg-light-surface/95 px-gutter-md text-light-on-surface-variant transition-colors duration-120 ease-state-change hover:text-light-primary active:translate-y-px sm:border-transparent sm:bg-light-surface/90 sm:px-gutter-sm">
                <span class="inline-block size-1.5 border border-current transition-colors duration-120 group-hover:bg-current" aria-hidden="true"></span>
                <span class="font-label text-label-md uppercase">Tentang</span>
            </button>

            @if ($projects->isNotEmpty())
                <div class="pointer-events-auto inline-flex items-center gap-gutter-xs" role="group" aria-label="Navigasi proyek">
                    <button id="btn-prev" type="button" aria-label="Proyek sebelumnya"
                        class="focus-ring hidden size-11 items-center justify-center rounded bg-light-surface/90 text-light-on-surface-variant transition-colors duration-120 ease-state-change hover:bg-light-surface-container hover:text-light-primary active:bg-light-surface-container-high sm:inline-flex">
                        <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M10 3L5 8l5 5" /></svg>
                    </button>

                    <button id="btn-inspect" type="button" aria-label="Buka detail proyek {{ $projects[0]['number'] ?? '01' }} dari {{ $total }}: {{ $projects[0]['title'] ?? '' }}"
                        class="focus-ring hidden min-h-11 items-center rounded border border-transparent bg-light-surface/90 px-gutter-md text-light-on-surface backdrop-blur-sm transition-colors duration-120 ease-state-change hover:border-light-outline-variant hover:text-light-primary active:bg-light-surface-container sm:inline-flex">
                        <span class="font-label text-label-md tabular-nums">
                            <span id="spiral-counter">{{ $projects[0]['number'] ?? '00' }} / {{ $total }}</span> Proyek
                        </span>
                    </button>

                    <button id="btn-next" type="button" aria-label="Proyek berikutnya"
                        class="focus-ring hidden size-11 items-center justify-center rounded bg-light-surface/90 text-light-on-surface-variant transition-colors duration-120 ease-state-change hover:bg-light-surface-container hover:text-light-primary active:bg-light-surface-container-high sm:inline-flex">
                        <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M6 3l5 5-5 5" /></svg>
                    </button>

                    <button id="btn-toggle-motion" type="button" aria-label="Jeda putaran galeri"
                        class="focus-ring inline-flex size-11 items-center justify-center rounded border border-light-outline-variant/65 bg-light-surface/95 text-light-on-surface-variant transition-colors duration-120 ease-state-change hover:bg-light-surface-container hover:text-light-primary active:bg-light-surface-container-high sm:border-transparent sm:bg-light-surface/90">
                        <svg data-icon="pause" class="size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4" y="3" width="2.5" height="10" /><rect x="9.5" y="3" width="2.5" height="10" /></svg>
                        <svg data-icon="play" class="hidden size-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3l8 5-8 5z" /></svg>
                    </button>
                </div>
            @endif

            <button id="btn-open-contact" type="button" data-open-dialog="contact-modal"
                class="focus-ring group pointer-events-auto inline-flex min-h-11 items-center gap-gutter-xs rounded border border-light-outline-variant/65 bg-light-surface/95 px-gutter-md text-light-on-surface-variant transition-colors duration-120 ease-state-change hover:text-light-primary active:translate-y-px sm:border-transparent sm:bg-light-surface/90 sm:px-gutter-sm">
                <span class="font-label text-label-md uppercase">Kontak</span>
                <span class="inline-block size-1.5 border border-current transition-colors duration-120 group-hover:bg-current" aria-hidden="true"></span>
            </button>
        </footer>

        <p id="spiral-status" class="sr-only" aria-live="polite"></p>
    </div>

    {{-- Project detail --}}
    <x-dialog id="project-modal" labelledby="modal-title" width="max-w-lg">
        <div class="flex items-center justify-between border-b border-light-outline-variant py-gutter-sm pr-gutter-sm pl-gutter-lg">
            <span id="modal-index" class="font-label text-label-md text-light-primary tabular-nums">01 / {{ $total }}</span>
            <x-close-button />
        </div>

        <figure class="relative aspect-video border-b border-light-outline-variant bg-light-surface-container sm:aspect-auto sm:h-56">
            <img id="modal-img" alt="" width="1024" height="576" decoding="async" class="hidden h-full w-full object-cover">
            <div id="modal-placeholder" class="flex h-full flex-col justify-between p-gutter-lg">
                <span id="modal-placeholder-number" class="font-headline text-headline-md text-light-primary tabular-nums">01</span>
                <span id="modal-placeholder-note" class="font-label text-label-md text-light-on-surface-variant">Tangkapan layar belum tersedia</span>
            </div>
        </figure>

        <div class="flex flex-col gap-gutter-xs p-gutter-lg">
            <div class="flex items-baseline justify-between gap-gutter-md">
                <h2 id="modal-title" class="font-headline text-headline-md text-pretty text-light-on-surface"></h2>
                <span id="modal-year" class="shrink-0 font-label text-label-md text-light-on-surface-variant tabular-nums"></span>
            </div>
            <p id="modal-stack" class="font-label text-label-md text-light-secondary"></p>
            <p id="modal-desc" class="pt-gutter-xs font-body text-body-md text-pretty text-light-on-surface-variant"></p>
            <div class="pt-gutter-sm">
                <a id="modal-view-detail" href="{{ $projects[0]['url'] ?? '#' }}"
                    class="focus-ring inline-flex min-h-11 w-full items-center justify-center rounded bg-light-primary px-gutter-md font-body text-label-lg text-light-on-primary transition-colors duration-120 ease-state-change hover:bg-light-primary-container active:translate-y-px">
                    View Detail
                </a>
            </div>
        </div>
    </x-dialog>

    {{-- About --}}
    <x-dialog id="about-modal" labelledby="about-title" width="max-w-md">
        <div class="flex flex-col gap-gutter-md p-gutter-lg">
            <div class="flex items-center justify-between">
                <span class="font-label text-label-md text-light-primary uppercase">Tentang</span>
                <x-close-button />
            </div>
            <h2 id="about-title" class="font-headline text-title-lg text-light-on-surface">{{ $owner['name'] }}</h2>
            <p class="font-body text-body-md text-pretty text-light-on-surface-variant">{{ $owner['bio'] }}</p>
            <ul class="flex flex-wrap gap-gutter-xs" aria-label="Keahlian">
                @foreach ($owner['skills'] as $skill)
                    <li class="rounded-full border border-light-outline-variant bg-light-surface-container-low px-gutter-md py-gutter-xs font-label text-label-md">{{ $skill }}</li>
                @endforeach
            </ul>
        </div>
    </x-dialog>

    {{-- Contact --}}
    <x-dialog id="contact-modal" labelledby="contact-title" width="max-w-sm">
        <div class="flex flex-col gap-gutter-md p-gutter-lg">
            <div class="flex items-center justify-between">
                <h2 id="contact-title" class="font-label text-label-md text-light-primary uppercase">Kontak</h2>
                <x-close-button />
            </div>
            <ul class="flex flex-col">
                <li>
                    <a href="mailto:{{ $contact['email'] }}" class="focus-ring inline-flex min-h-11 items-center rounded font-body text-body-md text-light-on-surface underline-offset-4 hover:text-light-primary hover:underline">{{ $contact['email'] }}</a>
                </li>
                @foreach ($contact['links'] as $link)
                    <li>
                        <a href="{{ $link['url'] }}" target="_blank" rel="noopener noreferrer" class="focus-ring inline-flex min-h-11 items-center rounded font-label text-label-md text-light-secondary underline-offset-4 hover:underline">{{ $link['label'] }}</a>
                    </li>
                @endforeach
            </ul>
            <button id="btn-copy-email" type="button" data-email="{{ $contact['email'] }}"
                class="focus-ring inline-flex min-h-11 items-center justify-center rounded bg-light-primary px-gutter-md font-body text-label-lg text-light-on-primary transition-colors duration-120 ease-state-change hover:bg-light-primary-container active:translate-y-px">
                <span id="copy-email-label">Salin Email</span>
            </button>
            <p id="copy-email-status" class="sr-only" aria-live="polite"></p>
        </div>
    </x-dialog>

    <script type="application/json" id="projects-data">@json($projects)</script>
</body>
</html>
