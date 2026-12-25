/** @type {import('next').NextConfig} */

// Adresse du moteur, vue depuis ce serveur. Le navigateur, lui, ne connaît que l'adresse du site.
const moteur = (process.env.BC_API_URL || "http://127.0.0.1:8081").replace(/\/+$/, "");

const nextConfig = {
  reactStrictMode: true,
  // Sortie autonome (serveur Node minimal), requise pour l'image Docker multi-stage.
  output: "standalone",
  // La console est une partie de BusinessBook, qui la sert sous cette adresse : même site, même session.
  basePath: "/developpeur",
  async rewrites() {
    return [{ source: "/moteur/v1/:path*", destination: `${moteur}/v1/:path*` }];
  },
  async redirects() {
    // Il n'y a plus qu'une page de connexion, celle de BusinessBook.
    return [
      {
        source: "/developpeur/login",
        destination: "/login?redirect=/developpeur/console",
        basePath: false,
        permanent: false,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
