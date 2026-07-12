/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow the ort-wasm workers to be served
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
        ],
      },
    ];
  },
  webpack: (config) => {
    // Prevent webpack from bundling onnxruntime-web — it must load at runtime
    config.externals = config.externals || {};
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
    };
    return config;
  },
};

module.exports = nextConfig;
