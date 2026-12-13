@props(['label' => 'Tutup'])

<button
    type="button"
    data-close-dialog
    aria-label="{{ $label }}"
    class="liquid-glass focus-ring inline-flex size-11 shrink-0 items-center justify-center rounded-full text-light-on-surface active:translate-y-px"
>
    <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M3 3l10 10M13 3L3 13" />
    </svg>
</button>
