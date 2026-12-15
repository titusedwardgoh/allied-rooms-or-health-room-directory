/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: "40mb",
    },
  },
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.alliedrooms.com.au" }],
        destination: "https://alliedrooms.com.au/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
