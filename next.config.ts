import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Stops `next dev` from writing an AGENTS.md file into the repository.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // pdfkit and fontkit load data files relative to their own package folder.
  serverExternalPackages: ["pdfkit", "fontkit"],
  // Fonts are read from disk when a PDF is generated, so deployments must ship them.
  outputFileTracingIncludes: {
    "/api/resumes/*/pdf": ["./assets/fonts/*.ttf"],
    "/api/cover-letters/*/pdf": ["./assets/fonts/*.ttf"],
  },
  // Only used by `next dev`, for example behind a tunnel or cloud workspace.
  allowedDevOrigins: process.env.DEV_ALLOWED_ORIGINS?.split(",").map((o) => o.trim()),
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
        ],
      },
      {
        source: "/fonts/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
