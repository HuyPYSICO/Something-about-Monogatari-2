/// <reference types="vite/client" />

declare module '*.wasm?url' {
  const src: string;
  export default src;
}

declare module '*.woff2?url' {
  const src: string;
  export default src;
}

declare module '*.js?url' {
  const src: string;
  export default src;
}

declare module '*.js?worker&url' {
  const src: string;
  export default src;
}
