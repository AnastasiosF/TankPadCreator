import wasm from "manifold-3d/manifold.wasm?url";

const factory = (await import("manifold-3d")).default;
export const library = await factory({ locateFile: () => wasm });
library.setup();
