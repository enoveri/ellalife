import type { NextConfig } from "next";
const config: NextConfig = {
  // Link previews may use a browser user agent and never execute streamed metadata.
  htmlLimitedBots: /.*/,
  outputFileTracingIncludes: {
    "/api/course-art/*": ["./public/course-art/**/*"],
  },
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "ella-growth-demo.vercel.app",
        pathname: "/products/**",
      },
      {
        protocol: "https",
        hostname: "images.pexels.com",
        pathname: "/photos/**",
      },
    ],
  },
  poweredByHeader: false,
};
export default config;
