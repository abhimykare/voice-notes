import Image from "next/image";

interface MemoryIllustrationProps {
  alt?: string;
  className?: string;
  priority?: boolean;
  variant?: "hero" | "keepsakes";
}

const illustrationByVariant = {
  hero: {
    alt: "A person comfortably recording a voice memory beside an open journal",
    height: 992,
    src: "/images/voice-journal-hero.jpg",
    width: 1586,
  },
  keepsakes: {
    alt: "A journal, phone, leaves, and small keepsakes arranged on a calm desk",
    height: 1402,
    src: "/images/journal-keepsakes.jpg",
    width: 1122,
  },
} as const;

export function MemoryIllustration({
  alt,
  className,
  priority = false,
  variant = "hero",
}: MemoryIllustrationProps) {
  const illustration = illustrationByVariant[variant];

  return (
    <Image
      alt={alt ?? illustration.alt}
      className={className}
      height={illustration.height}
      priority={priority}
      sizes={
        variant === "hero"
          ? "(max-width: 767px) 100vw, (max-width: 1279px) 54vw, 720px"
          : "(max-width: 767px) 100vw, 430px"
      }
      src={illustration.src}
      width={illustration.width}
    />
  );
}
