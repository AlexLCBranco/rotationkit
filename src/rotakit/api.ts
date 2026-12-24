// RK-48: what the whiteboard and the kit agree on. A change the whiteboard's code must follow raises ROTAKIT_API.

/** The number in rotakit/manifest.json and exported by the kit: the whiteboard draws only a kit whose number it knows. */
export const ROTAKIT_API = 1;
/** Where the whiteboard puts its React for the kit: globalThis.__rotakitHost = { react, reactDom, jsxRuntime, api }. */
export const ROTAKIT_HOST = '__rotakitHost';
/** The only other site that may read the kit and the data (vercel.json's headers). */
export const WHITEBOARD_ORIGIN = 'https://gauntlet-home.vercel.app';
