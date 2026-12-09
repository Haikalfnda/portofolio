@props(['label' => 'Tutup'])

<button
    type="button"
    data-close-dialog
    aria-label="{{ $label }}"
    class="focus-ring inline-flex size-11 shrink-0 items-center justify-center rounded border border-light-outline-variant text-light-on-surface transition-colors duration-120 ease-state-change hover:border-light-outline hover:bg-light-surface-container-low active:bg-light-surface-container-high"
>
    <svg class="size-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <path d="M3 3l10 10M13 3L3 13" />
    </svg>
</button>
