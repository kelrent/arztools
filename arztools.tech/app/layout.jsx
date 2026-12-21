import "./globals.css";

export const metadata = {
  title: "Arizona Tools — Помощник администратора для Arizona Online",
  description:
    "Arizona Tools — Передовое и бесплатное программное обеспечение для администрации на проектах Arizona Online, Rodina Online и Arizona V, созданное при поддержке разработчиков Arizona Games",
  keywords: [
    "Arizona RP",
    "Rodina RP",
    "Arizona V",
    "Arizona Games",
    "Arizona Online",
    "Rodina Online",
    "Role Play",
    "админка",
    "администрирование",
    "samp",
    "самп",
    "gta",
    "arizona tools",
    "аризона тулс",
    "моды samp",
    "скрипты samp",
    "скачать"
  ],
  openGraph: {
    type: "website",
    locale: "ru_RU",
    url: "https://arztools.tech",
    title: "Arizona Tools — Помощник администратора для Arizona Online",
    description:
      "Arizona Tools — Передовое и бесплатное программное обеспечение для администрации на проектах Arizona Online, Rodina Online и Arizona V, созданное при поддержке разработчиков Arizona Games",
    images: [
      {
        url: "https://arztools.tech/preview.png",
        width: 1200,
        height: 630,
        alt: "Arizona Tools",
        type: "image/png"
      }
    ],
    siteName: "Arizona Tools"
  },
  twitter: {
    card: "summary_large_image",
    title: "Arizona Tools — Помощник администратора для Arizona Online",
    description:
      "Arizona Tools — Передовое и бесплатное программное обеспечение для администрации на проектах Arizona Online, Rodina Online и Arizona V, созданное при поддержке разработчиков Arizona Games",
    images: ["https://arztools.tech/preview.png"]
  },
  icons: {
    icon: "/favicons/favicon-96x96.png",
    shortcut: "/favicons/favicon.ico",
    apple: "/favicons/apple-touch-icon.png"
  },
  manifest: "/favicons/site.webmanifest",
  robots: "index, follow",
  appleWebApp: {
    title: "Arizona Tools"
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
              "name": "Arizona Tools",
              "url": "https://arztools.tech",
              "description":
                "Передовое и бесплатное программное обеспечение для администрации на проектах Arizona Online, Rodina Online и Arizona V, созданное при поддержке разработчиков Arizona Games",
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
