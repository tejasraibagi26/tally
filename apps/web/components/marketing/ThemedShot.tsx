import Image, { type StaticImageData } from "next/image";

/**
 * A screenshot of the app that exists once per theme. CSS picks the one to
 * show (.theme-light / .theme-dark in globals.css), as the server can't know
 * the visitor's theme; lazy loading keeps the hidden one from downloading.
 */
export function ThemedShot({ light, dark, alt, sizes, priority }: { light: StaticImageData; dark: StaticImageData; alt: string; sizes: string; priority?: boolean }) {
  const fetchPriority = priority ? "high" : undefined;
  return (
    <>
      <Image src={light} alt={alt} sizes={sizes} fetchPriority={fetchPriority} className="theme-light w-full h-auto" />
      <Image src={dark} alt={alt} sizes={sizes} fetchPriority={fetchPriority} className="theme-dark w-full h-auto" />
    </>
  );
}
