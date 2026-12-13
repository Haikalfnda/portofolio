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
        // 05 Smoked obsidian liquid glass
        bg: '#141822',
        border: '#2B3548',
        ink: '#F1F5F9',
        muted: '#94A3B8',
        accent: '#7DD3FC',
        badgeInk: '#09111E',
        stack: '#BAE6FD',
        rule: '#273144',
        thumbMat: '#F4F6FA',
        motif: 'badge',
    },
    {
        // 06 Frosted silver-blue liquid glass
        bg: '#E8EEF6',
        border: '#C4D2E4',
        ink: '#0F172A',
        muted: '#475569',
        accent: '#1D4ED8',
        stack: '#334155',
        rule: '#CBD7E8',
        thumbMat: '#FFFFFF',
        motif: 'wave',
    },
];
