import Image, { getImageProps, type ImageProps } from 'next/image';

/** The sizes of the originals in assets/photos/. */
const originals = {
  gory: { width: 1935, height: 812 },
  'gory-pion': { width: 941, height: 1672 },
  latarnia: { width: 860, height: 1075 },
  'natalia-pisarek': { width: 529, height: 530 },
} as const;

type PhotoProps = Omit<ImageProps, 'src' | 'width' | 'height' | 'sizes'> & {
  name: keyof typeof originals;
  /** The width at which the picture is drawn, cropped parts included. */
  sizes: string;
};

/** A lazy photo. The loader picks one of the files made by scripts/images.mjs. */
export function Photo({ name, alt, ...rest }: PhotoProps) {
  return <Image src={`/img/foto/${name}`} {...originals[name]} alt={alt} {...rest} />;
}

/** The same as attributes for `img` or `source`, for a `picture` with two photos. */
export function photoProps({ name, ...rest }: PhotoProps) {
  return getImageProps({ src: `/img/foto/${name}`, ...originals[name], ...rest }).props;
}
