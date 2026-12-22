import type { Metadata } from 'next'
import { Cairo, Outfit } from 'next/font/google'
import '@/styles/design-tokens.css'
import '../globals.css'
import PixelScripts from '@/components/PixelScripts'
import { getStoreConfig } from '@/lib/googleSheets'

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const cairo = Cairo({ subsets: ['arabic', 'latin'], weight: ['300', '400', '500', '700'], variable: '--font-cairo' })
const outfit = Outfit({ subsets: ['latin'], weight: ['300', '400', '500', '700'], variable: '--font-outfit' })

export const metadata: Metadata = {
  title: 'Mitsh | طقم كتان بريميوم',
  description: 'اكتشف مجموعتنا الحصرية من ميتش. طقم كتان بريميوم بأفضل خامة وألوان جذابة.',
  keywords: 'طقم كتان, ملابس صيفية, ميتش, Mitsh, ملابس رجالي, ملابس حريمي, أطقم كاجوال',
  openGraph: {
    title: 'Mitsh | طقم كتان بريميوم',
    description: 'طقم كتان بريميوم بخامة ممتازة وألوان جذابة. اطلب الآن من ميتش!',
    url: 'https://mitsh.vercel.app',
    siteName: 'Mitsh',
    images: [
      {
        url: 'https://mitsh.vercel.app/images/hero-main.jpg',
        width: 1200,
        height: 630,
        alt: 'Mitsh Summer Collection',
      }
    ],
    locale: 'ar_EG',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mitsh | ميتش',
    description: 'طقم كتان بريميوم بخامة ممتازة وألوان جذابة.',
    images: ['https://mitsh.vercel.app/images/hero-main.jpg'],
  },
  icons: {
    icon: 'https://raw.githubusercontent.com/mostafa3sliaa/linen-brand-production-ready/master/public/icon.jpg',
    apple: 'https://raw.githubusercontent.com/mostafa3sliaa/linen-brand-production-ready/master/public/icon.jpg',
  }
}

export const viewport = {
  themeColor: '#000000',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
}
export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const isRtl = lang === 'ar';

  let fbPixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID || '1726555298615011';
  let tiktokPixelId = process.env.NEXT_PUBLIC_TIKTOK_PIXEL_ID || 'D9INTRJC77U820ARL2J0';
  let snapPixelId = '';

  try {
    const config = await getStoreConfig();
    if (config?.settings) {
      if (config.settings.fbPixelId) {
        fbPixelId = String(config.settings.fbPixelId).replace(/[^a-zA-Z0-9_-]/g, '');
      }
      if (config.settings.tiktokPixelId) {
        tiktokPixelId = String(config.settings.tiktokPixelId).replace(/[^a-zA-Z0-9_-]/g, '');
      }
      if (config.settings.snapPixelId) {
        snapPixelId = String(config.settings.snapPixelId).replace(/[^a-zA-Z0-9_-]/g, '');
      }
    }
  } catch (err) {
    console.error('Error loading pixel settings in RootLayout:', err);
  }
  
  return (
    <html lang={lang} dir={isRtl ? 'rtl' : 'ltr'}>
      <head>
        <link rel="preconnect" href="https://iili.io" />
        <link rel="preconnect" href="https://files.catbox.moe" />
        <link rel="preconnect" href="https://connect.facebook.net" />
        <link rel="preconnect" href="https://analytics.tiktok.com" />
        {/* Facebook / Meta Pixel Base Code */}
        {fbPixelId && (
          <script
            id="fb-pixel-base"
            dangerouslySetInnerHTML={{
              __html: `
                !function(f,b,e,v,n,t,s)
                {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
                n.callMethod.apply(n,arguments):n.queue.push(arguments)};
                if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
                n.queue=[];t=b.createElement(e);t.async=!0;
                t.src=v;s=b.getElementsByTagName(e)[0];
                s.parentNode.insertBefore(t,s)}(window, document,'script',
                'https://connect.facebook.net/en_US/fbevents.js');
                fbq('init', '${fbPixelId}');
                fbq('track', 'PageView');
              `,
            }}
          />
        )}

        {/* TikTok Pixel Base Code */}
        {tiktokPixelId && (
          <script
            id="tiktok-pixel-base"
            dangerouslySetInnerHTML={{
              __html: `
                !function (w, d, t) {
                  w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script");n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};
                  ttq.load('${tiktokPixelId}');
                  ttq.page();
                }(window, document, 'ttq');
              `,
            }}
          />
        )}

        {/* Snapchat Pixel Base Code */}
        {snapPixelId && (
          <script
            id="snap-pixel-base"
            dangerouslySetInnerHTML={{
              __html: `
                (function(e,t,n){if(e.snaptr)return;var a=e.snaptr=function()
                {a.handleRequest?a.handleRequest.apply(a,arguments):a.queue.push(arguments)};
                a.queue=[];var s='script';r=t.createElement(s);r.async=!0;
                r.src=n;var u=t.getElementsByTagName(s)[0];
                u.parentNode.insertBefore(r,u);})(window,document,
                'https://sc-static.net/scevent.min.js');
                snaptr('init', '${snapPixelId}');
                snaptr('track', 'PAGE_VIEW');
              `,
            }}
          />
        )}
      </head>
      <body className={`${cairo.variable} ${outfit.variable} ${isRtl ? cairo.className : outfit.className}`}>
        {fbPixelId && (
          <noscript>
            <img
              height="1"
              width="1"
              style={{ display: 'none' }}
              src={`https://www.facebook.com/tr?id=${fbPixelId}&ev=PageView&noscript=1`}
              alt=""
            />
          </noscript>
        )}
        {children}
        <PixelScripts />
      </body>
    </html>
  )
}
