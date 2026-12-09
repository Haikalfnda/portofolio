@props(['id', 'labelledby', 'width' => 'max-w-lg'])

<dialog
    id="{{ $id }}"
    aria-labelledby="{{ $labelledby }}"
    {{ $attributes->class([
        'm-auto w-[calc(100%-32px)] p-0 sm:w-[calc(100%-48px)]',
        $width,
        'rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface',
    ]) }}
>
    {{ $slot }}
</dialog>
