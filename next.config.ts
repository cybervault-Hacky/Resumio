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
    // In production the site is only served over HTTPS, and scripts may come from
    // Razorpay's payment window. Development keeps the rest of the policy off, because
    // the dev overlay and hot reload would otherwise be blocked.
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "object-src 'none'",
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          // The legacy auditor had flaws of its own; browsers do not need it.
          { key: "X-XSS-Protection", value: "0" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          ...(process.env.NODE_ENV === "production"
            ? [
                { key: "Content-Security-Policy", value: csp },
                { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
              ]
            : [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }]),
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
