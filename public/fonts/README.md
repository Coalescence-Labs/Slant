# Font Files Directory

Place your Satoshi font files here.

## Required Files

Copy the following Satoshi font files to this directory (`public/fonts/`):

- `Satoshi-Regular.woff2` (or `.woff`, `.ttf`, `.otf`)
- `Satoshi-Medium.woff2`
- `Satoshi-Bold.woff2`

## Optional Files

If you have additional weights, you can add:

- `Satoshi-Light.woff2` (weight: 300)
- `Satoshi-Black.woff2` (weight: 900)
- `Satoshi-Italic.woff2` (if you have italic variants)

## File Format Support

The font loader supports:

- `.woff2` (recommended - best compression)
- `.woff`
- `.ttf`
- `.otf`

## After Adding Fonts

1. Place your font files in this directory
2. If your files have different names, update `lib/fonts.ts` to match your file names
3. The fonts will be automatically loaded and optimized by Next.js

## Example Structure

```
public/
  fonts/
    Satoshi-Regular.woff2
    Satoshi-Medium.woff2
    Satoshi-Bold.woff2
```
