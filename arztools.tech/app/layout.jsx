import "./globals.css";

export const metadata = {
  title: "Zeno Tools — Помощник администратора для Arizona Swag",
  description:
    "Zeno Tools — Локальный помощник администрации Arizona Swag",
  keywords: [
    "Arizona RP",
    "Arizona Games",
    "Arizona Swag",
    "Role Play",
    "админка",
    "администрирование",
    "samp",
    "самп",
    "gta",
    "Zeno Tools",
    "Zeno Tools",
    "моды samp",
    "скрипты samp",
    "скачать"
  ],
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "http://127.0.0.1:3000",
    title: "Zeno Tools — Помощник администратора для Arizona Swag",
    description:
      "Zeno Tools — Локальный помощник администрации Arizona Swag",
    images: [
      {
        url: "http://127.0.0.1:3000/preview.png",
        width: 1200,
        height: 630,
        alt: "Zeno Tools",
        type: "image/png"
      }
    ],
    siteName: "Zeno Tools"
  },
  twitter: {
    card: "summary_large_image",
    title: "Zeno Tools — Помощник администратора для Arizona Swag",
    description:
      "Zeno Tools — Локальный помощник администрации Arizona Swag",
    images: ["http://127.0.0.1:3000/preview.png"]
  },
  icons: {
    icon: "/favicons/favicon-96x96.png",
    shortcut: "/favicons/favicon.ico",
    apple: "/favicons/apple-touch-icon.png"
  },
  manifest: "/favicons/site.webmanifest",
  robots: "index, follow",
  appleWebApp: {
    title: "Zeno Tools"
  }
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "SoftwareApplication",
              "name": "Zeno Tools",
              "url": "http://127.0.0.1:3000",
              "description":
                "Локальный помощник администрации Arizona Swag",
              "applicationCategory": "DeveloperApplication",
              "operatingSystem": "All",
              "author": {
                "@type": "Organization",
                "name": "Arizona Games"
              }
            })
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
