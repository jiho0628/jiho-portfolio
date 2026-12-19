export type Rgb = [number, number, number];

export type Planet = {
    sea: Rgb;
    land: Rgb;
    high: Rgb;
    atmo: Rgb;
    cloud: number;
    band: number;
    seed: number;
};

// 並びは messages の Stage.slides と同じ
export const planets: Record<string, Planet> = {
    home: {
        sea: [0.02, 0.13, 0.4],
        land: [0.13, 0.33, 0.24],
        high: [0.62, 0.58, 0.44],
        atmo: [0.3, 0.6, 1.0],
        cloud: 0.75,
        band: 0,
        seed: 1.7,
    },
    archaive: {
        sea: [0.1, 0.3, 0.46],
        land: [0.62, 0.8, 0.9],
        high: [0.96, 0.98, 1.0],
        atmo: [0.55, 0.86, 1.0],
        cloud: 0.25,
        band: 0,
        seed: 8.3,
    },
    'drawing-to-3d': {
        sea: [0.42, 0.15, 0.08],
        land: [0.74, 0.36, 0.18],
        high: [0.93, 0.7, 0.5],
        atmo: [1.0, 0.56, 0.32],
        cloud: 0.08,
        band: 0,
        seed: 21.9,
    },
    agents: {
        sea: [0.3, 0.21, 0.12],
        land: [0.62, 0.5, 0.33],
        high: [0.8, 0.72, 0.56],
        atmo: [0.95, 0.72, 0.42],
        cloud: 0.0,
        band: 1,
        seed: 4.1,
    },
    derby: {
        sea: [0.03, 0.26, 0.26],
        land: [0.4, 0.62, 0.26],
        high: [0.88, 0.84, 0.46],
        atmo: [0.45, 0.95, 0.78],
        cloud: 0.45,
        band: 0,
        seed: 13.2,
    },
};

const css = (c: Rgb, k = 1) =>
    `rgb(${c.map((v) => Math.round(Math.min(1, v * k) * 255)).join(' ')})`;

/** 作品一覧に置く小さな球（CSS だけで描く） */
export function sphereBackground(id: string): string {
    const p = planets[id] ?? planets.home;
    return [
        `radial-gradient(circle at 34% 26%, ${css(p.high, 1.05)} 0%, transparent 34%)`,
        `radial-gradient(circle at 62% 58%, ${css(p.land)} 0%, transparent 46%)`,
        `radial-gradient(circle at 38% 34%, ${css(p.sea, 1.5)} 0%, ${css(p.sea, 0.55)} 62%, ${css(p.sea, 0.12)} 100%)`,
    ].join(', ');
}

export function atmoColor(id: string): string {
    return css((planets[id] ?? planets.home).atmo);
}
