import Image from "next/image";

interface MemoryIllustrationProps {
  alt?: string;
  className?: string;
  priority?: boolean;
  variant?: "hero" | "keepsakes" | "microphone" | "voiceApp";
}

const illustrationByVariant = {
  /** ==> the purple studio microphone, used where recording is the subject */
  microphone: {
    alt: "A studio microphone on a soft purple background",
    height: 3060,
    src: "/images/voice-microphone.jpg",
    width: 4500,
  },
  /** ==> a hand holding a phone playing back a voice note */
  voiceApp: {
    alt: "A hand holding a phone that is playing back a voice note",
    height: 4000,
    src: "/images/voice-app-illustration.jpg",
    width: 6000,
  },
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

const sizesByVariant: Record<
  keyof typeof illustrationByVariant,
  string
> = {
  hero: "(max-width: 767px) 100vw, (max-width: 1279px) 54vw, 720px",
  keepsakes: "(max-width: 767px) 100vw, 430px",
  microphone: "(max-width: 767px) 100vw, 520px",
  voiceApp: "(max-width: 767px) 80vw, 420px",
};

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
      sizes={sizesByVariant[variant]}
      src={illustration.src}
      width={illustration.width}
    />
  );
}
