const origin = new URL(process.env.RENDER_API_ORIGIN ?? "");
if (origin.protocol !== "https:" || origin.href !== origin.origin + "/") {
  throw new Error("Set RENDER_API_ORIGIN to the HTTPS Render service origin without /api/v1");
}

export const config = {
  framework: "vite",
  outputDirectory: "dist",
  rewrites: [
    { source: "/api/:path*", destination: origin.origin + "/api/:path*" },
    { source: "/(.*)", destination: "/index.html" },
  ],
};
