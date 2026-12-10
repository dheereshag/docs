import type { Metadata } from "next";
import localFont from "next/font/local";

const inter = localFont({
  src: [
    {
      path: "../../public/taxhoa/fonts/Inter-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/taxhoa/fonts/Inter-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/taxhoa/fonts/Inter-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/taxhoa/fonts/Inter-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/taxhoa/fonts/Inter-Italic.ttf",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-taxhoa-sans",
  display: "swap",
});

const ebGaramond = localFont({
  src: [
    {
      path: "../../public/taxhoa/fonts/EBGaramond-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/taxhoa/fonts/EBGaramond-Medium.ttf",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/taxhoa/fonts/EBGaramond-SemiBold.ttf",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/taxhoa/fonts/EBGaramond-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../../public/taxhoa/fonts/EBGaramond-Italic.ttf",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-taxhoa-serif",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TaxHoa HR Letters | Document Studio",
  description:
    "Offer, Experience, and Relieving letter studio with EB Garamond and Inter typography.",
};

export default function TaxhoaLayout({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return <div className={`${inter.variable} ${ebGaramond.variable} taxhoa-studio`}>{children}</div>;
}
