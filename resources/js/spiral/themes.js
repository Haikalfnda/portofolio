/*
| One color theme per project card, in project order. The surface color follows
| each project's screenshot, and `thumbMat` is the light frame around the screenshot
| so dark images stay separated from the card.
|
| motif: the drawing shown when a project has no screenshot (or it is still loading).
*/
export const CARD_THEMES = [
    {
        // 01 Bioskop Y2K: lavender surface, magenta and violet accents
        bg: '#F5ECF3',
        border: '#DEC7D8',
        ink: '#1E1324',
        muted: '#533B5C',
        accent: '#C21F5B',
        stack: '#4B2E83',
        rule: '#E3CFE0',
        thumbMat: '#FFFFFF',
        motif: 'grid',
    },
    {
        // 02 RuteX: midnight navy, like the app's dark UI
        bg: '#1B254B',
        border: '#313F75',
        ink: '#FFFFFF',
        muted: '#C3D0F5',
        accent: '#7DD3FC',
        stack: '#C7D2FE',
        rule: 'rgba(199, 210, 254, 0.24)',
        thumbMat: '#F4F7FF',
        motif: 'bars',
    },
    {
        // 03 CinemaVerse: cinema red
        bg: '#B41B22',
        border: '#D1383F',
        ink: '#FFFFFF',
        muted: '#FFE1E3',
        accent: '#FFE4E6',
        stack: '#FFD8DB',
        rule: 'rgba(255, 228, 230, 0.28)',
        thumbMat: '#FFF8F8',
        motif: 'frame',
    },
    {
        // 04 FitTrack: light cyan, like the app's aqua UI
        bg: '#E3F4F8',
        border: '#A7D3DF',
        ink: '#0E2233',
        muted: '#335366',
        accent: '#0A6C82',
        stack: '#0E5A8A',
        rule: '#C1E2EB',
        thumbMat: '#FFFFFF',
        motif: 'crosshair',
    },
    {
        // 05 Charcoal (portfolio ink)
        bg: '#181D17',
        border: '#2E382E',
        ink: '#F6FBF2',
        muted: '#B8C7B7',
        accent: '#86EFAC',
        badgeInk: '#181D17',
        stack: '#B9E2FF',
        rule: '#2D372D',
        thumbMat: '#F6FBF2',
        motif: 'badge',
    },
    {
        // 06 Forest green (portfolio primary)
        bg: '#00652C',
        border: '#197D44',
        ink: '#FFFFFF',
        muted: '#D3FFD5',
        accent: '#D3FFD5',
        stack: '#E2FBE4',
        rule: 'rgba(211, 255, 213, 0.28)',
        thumbMat: '#F6FBF2',
        motif: 'wave',
    },
];
