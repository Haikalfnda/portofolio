/*
| Every number that shapes the spiral lives here.
| Angles are in radians. Lengths are in world units, where the cylinder radius is about 2.5.
*/

// Helix layout
export const CARD_STEP = 0.85; // angle between two neighbouring cards
export const CARDS_EACH_SIDE = 7; // cards drawn before and after the front card
export const RADIUS = 2.55; // cylinder radius
export const PITCH = 0.72; // vertical rise per radian, sets the gap between rows
export const CARD_TILT = 0.16; // how much a card leans with the helix slope

// Card shape
export const CARD_ARC = 0.77; // angle one card covers on the cylinder
export const CARD_ASPECT = 1.82; // width / height
export const CARD_HEIGHT = (RADIUS * CARD_ARC) / CARD_ASPECT;

// Camera
export const FOV = (26 * Math.PI) / 180;
export const MIN_CAMERA_DISTANCE = 13.8;

// Portrait / mobile layout: tighter cylinder and wider card arc keep cards readable on phones
export const MOBILE_LAYOUT = {
    cardStep: 1.32,
    radius: 1.85,
    cardArc: 1.24,
    pitch: 0.62,
    tilt: 0.14,
    fov: (30 * Math.PI) / 180,
};

// Card mesh: grid resolution, plus extra margin around the card for the glass rim
export const MESH_COLUMNS = 56;
export const MESH_ROWS = 8;
export const GLASS_MARGIN_X = 0.022;
export const GLASS_MARGIN_Y = 0.062;

// Page background colours normalized for subtle far-side card depth fade (Liquid Glass light & dark)
export const PAGE_BG_RGB = [244 / 255, 246 / 255, 250 / 255];
export const PAGE_BG_DARK_RGB = [9 / 255, 11 / 255, 16 / 255];

// Motion and input
export const AUTO_SPEED = 0.0036; // radians per frame while auto rotating
export const EASING = 0.085; // how fast the spiral catches up with its target angle
export const DRAG_SPEED_X = 0.0055;
export const DRAG_SPEED_Y = 0.0052;
export const WHEEL_SPEED = 0.0026;
export const CLICK_MAX_DISTANCE = 6; // pointer travel in px that still counts as a click
