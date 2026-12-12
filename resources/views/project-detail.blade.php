<!DOCTYPE html>
<html lang="id" data-theme="dark">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $project['title'] }} · Haikalfnda</title>
    <meta name="description" content="{{ $project['description'] }}">
    <script>
        try {
            const savedTheme = localStorage.getItem('portfolio-theme');
            if (savedTheme === 'dark' || savedTheme === 'light') {
                document.documentElement.dataset.theme = savedTheme;
            }
        } catch {}
    </script>
    @fonts
    @vite(['resources/css/app.css', 'resources/js/ring-carousel.js'])
</head>
<body class="ring-page antialiased" id="ring-page" data-initial-index="{{ $activeIndex }}">
    <div class="relative flex h-dvh flex-col justify-between overflow-hidden">

        <main class="absolute inset-0 z-10">
            <h1 class="sr-only">{{ $project['title'] }}</h1>

            <div id="ring-stage" class="ring-stage" tabindex="0" role="region" aria-label="Galeri proyek cincin silinder 3D">
                <div id="ring-world" class="ring-world"></div>
            </div>

            <noscript>
                <div class="mx-auto flex max-w-2xl flex-col gap-gutter-lg overflow-y-auto px-gutter-lg pt-24 pb-24">
                    @foreach ($projects as $item)
                        <article class="flex flex-col gap-gutter-sm border-b pb-gutter-lg" style="border-color: var(--stage-border)">
                            @if ($item['image'])
                                <img src="{{ $item['image'] }}" alt="Pratinjau {{ $item['title'] }}" width="1280" height="800" class="aspect-video w-full object-cover">
                            @endif
                            <p class="font-label text-label-md">{{ $item['number'] }} / {{ $total }} · {{ $item['year'] }}</p>
                            <h2 class="font-headline text-headline-md">{{ $item['title'] }}</h2>
                            <p class="font-label text-label-md" style="color: var(--stage-muted)">{{ $item['stack'] }}</p>
                            <p class="font-body text-body-md">{{ $item['description'] }}</p>
                        </article>
                    @endforeach
                </div>
            </noscript>
        </main>

        {{-- Minimal top bar: Back link on left, Theme toggle only on right --}}
        <header class="pointer-events-none relative z-30 flex select-none items-center justify-between gap-gutter-sm px-gutter-md pt-[max(14px,env(safe-area-inset-top))] sm:px-gutter-xl sm:pt-gutter-lg">
            <a href="{{ route('portfolio') }}"
                class="ring-chrome-btn pointer-events-auto inline-flex min-h-11 shrink-0 items-center gap-gutter-xs rounded px-3.5 font-label text-[11px] uppercase backdrop-blur-sm sm:gap-gutter-sm sm:px-gutter-md sm:text-label-md">
                <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
                    <path d="M10 3L5 8l5 5" />
                </svg>
                <span>Kembali</span>
            </a>

            <button id="btn-theme-toggle" type="button" data-theme-toggle aria-label="Ganti ke tema terang" aria-pressed="true"
                class="ring-chrome-btn pointer-events-auto inline-flex size-11 shrink-0 items-center justify-center rounded backdrop-blur-sm">
                <svg data-theme-icon="moon" class="hidden size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M13.5 9.8A5.6 5.6 0 0 1 6.2 2.5a5.6 5.6 0 1 0 7.3 7.3Z" />
                </svg>
                <svg data-theme-icon="sun" class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                    <circle cx="8" cy="8" r="3" />
                    <path d="M8 1.5v1.6M8 12.9v1.6M1.5 8h1.6M12.9 8h1.6M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
                </svg>
            </button>
        </header>

        {{-- Bottom editorial chrome: stacked counter/title on mobile, inline on desktop, arrows on right --}}
        <footer id="ring-bottom-chrome" class="pointer-events-none relative z-30 flex select-none items-end justify-between gap-gutter-sm px-gutter-md pb-[max(16px,env(safe-area-inset-bottom))] sm:items-center sm:gap-gutter-md sm:px-gutter-xl sm:pb-gutter-lg">
            <div class="pointer-events-auto flex min-w-0 flex-col gap-0.5 font-label text-[11px] leading-4 sm:flex-row sm:items-baseline sm:gap-gutter-sm sm:text-label-md">
                <span id="ring-counter" class="shrink-0 font-medium tabular-nums">{{ $project['number'] }} / {{ $total }}</span>
                <span id="ring-caption-title" class="truncate uppercase" style="color: var(--stage-muted)">({{ mb_strtoupper($project['title']) }})</span>
            </div>

            <div class="pointer-events-auto flex shrink-0 items-center gap-gutter-xs" role="group" aria-label="Navigasi panel cincin">
                <button id="btn-ring-prev" type="button" aria-label="Panel sebelumnya"
                    class="ring-chrome-ghost inline-flex size-11 items-center justify-center rounded border border-[var(--stage-border)] bg-[var(--stage-surface)] backdrop-blur-sm sm:border-transparent sm:bg-transparent sm:backdrop-blur-none">
                    <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M12.5 8h-9M7 4.5 3.5 8 7 11.5" />
                    </svg>
                </button>
                <button id="btn-ring-next" type="button" aria-label="Panel berikutnya"
                    class="ring-chrome-ghost inline-flex size-11 items-center justify-center rounded border border-[var(--stage-border)] bg-[var(--stage-surface)] backdrop-blur-sm sm:border-transparent sm:bg-transparent sm:backdrop-blur-none">
                    <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
                    </svg>
                </button>
            </div>
        </footer>

        <p id="ring-status" class="sr-only" aria-live="polite"></p>
    </div>

    <script type="application/json" id="ring-projects-data">@json($projects)</script>
</body>
</html>
