// Standpunten van de close-ups per model
export const NEAR = {
  zenon: () => [{ at: [58, 6, -2], yaw: .42, pitch: .12, w: 62 }, { at: [72, 12, -28], yaw: 1.18, pitch: .1, w: 78 }, { at: [70, -1, -134], yaw: 1.3, pitch: .12, w: 74 }],
  zephyr: c => [{ at: [50, -10, -17], yaw: .5, pitch: .05, w: 58 }, { at: [0, 2, -2], yaw: -.42, pitch: .12, w: 74 }, { at: c.id === 'prisma' ? [77, 6, -75] : [79, 5, -108], yaw: 1.42, pitch: .08, w: 62 }],
};
