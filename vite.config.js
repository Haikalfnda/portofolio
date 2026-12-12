import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import { google } from 'laravel-vite-plugin/fonts';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.js', 'resources/js/ring-carousel.js'],
            refresh: true,
            // Self-hosted at build time, so visitors never wait on a third-party font request.
            fonts: [
                google('IBM Plex Mono', {
                    weights: [400, 500],
                    preload: [{ weight: 500 }],
                    optimizedFallbacks: false,
                }),
                google('Space Grotesk', {
                    weights: [500, 600],
                    preload: false,
                    optimizedFallbacks: false,
                }),
                google('Inter', {
                    weights: [400, 500, 600],
                    preload: false,
                    optimizedFallbacks: false,
                }),
            ],
        }),
        tailwindcss(),
    ],
    server: {
        watch: {
            ignored: ['**/storage/framework/views/**'],
        },
    },
});
