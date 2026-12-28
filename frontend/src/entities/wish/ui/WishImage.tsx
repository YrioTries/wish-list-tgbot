import { useState } from 'react'
import { ImageOff } from 'lucide-react'
import styles from './WishImage.module.css'

interface WishImageProps {
    image: string
    customImageUrl?: string
    className?: string
}

function Picture({ image, customImageUrl }: WishImageProps) {
    const [failed, setFailed] = useState<string[]>([])
    const src = [customImageUrl, image].find((item) => item && !failed.includes(item))

    return src ? (
        <img
            className={styles.image}
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onError={() => setFailed((previous) => [...previous, src])}
        />
    ) : (
        <div className={styles.placeholder} aria-label="Нет изображения" role="img">
            <ImageOff size={30} strokeWidth={1.4} aria-hidden="true" />
        </div>
    )
}

export function WishImage({ image, customImageUrl, className }: WishImageProps) {
    return (
        <div className={[styles.frame, className].filter(Boolean).join(' ')}>
            <Picture
                key={JSON.stringify([image, customImageUrl])}
                image={image}
                customImageUrl={customImageUrl}
            />
        </div>
    )
}
